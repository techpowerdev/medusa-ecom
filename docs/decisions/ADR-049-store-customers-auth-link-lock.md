# ADR-049 ถือ lock `auth-link:<identity>` รอบ `POST /store/customers` ของ Medusa ด้วย middleware

Status: accepted (owner 2026-12-14, รอบ 61 — Q-R61-4 = ก ตัวเลือก 1) — spec `docs/spec/11-line-login.md` หัวข้อ "Follow-up รอบ 61" กฎ 22, task LINE-N5

## Context
- LINE user หนึ่งคน = auth identity เดียวที่ผูกได้ทั้ง `customer_id` และ `affiliate_id` (ADR-048 D3, Q-R60-5) — ทุกทางที่เขียน `auth_identity.app_metadata` ต้องไม่ทับกัน
- ทางที่เขียน `app_metadata` ของ identity เดียวกัน (develop `969c53b8`):
  - `link-auth-identity` / `unlink-line-identity` — ถือ `auth-link:<auth_identity_id>` แล้ว (LINE-N1)
  - `create-affiliate-account` — ไม่ถือ lock ใช้ `setAuthAppMetadataStep` ของ Medusa (แก้ใน LINE-N4 — ถือ lock ใน workflow ของเราเองได้ตรงๆ ไม่ต้องมี ADR)
  - `POST /store/customers` (route ของ Medusa) → `createCustomerAccountWorkflow` → `setAuthAppMetadataStep` — **ไม่ถือ lock และเป็นโค้ดของ Medusa**
- `setAuthAppMetadataStep` 2.23.1 (`core-flows/dist/auth/steps/set-auth-app-metadata.js:39-59`) อ่าน identity → ตรวจ key → `updateAuthIdentities` ทั้งก้อน; repository ของ Medusa merge JSON
  กับ entity ที่โหลดใน transaction ของมันเอง (ข้อเท็จจริงรอบ 60 — CLAUDE.md) → สองคำขอที่โหลดก่อนอีกฝั่ง commit ยังทับกันได้ (review #816/#810 — ทดสอบแล้วยังไม่เกิด แต่ไม่มีอะไรกัน)
- `createCustomerAccountWorkflow` 2.23.1 มี hook เดียวคือ `validate` (ก่อนสร้าง customer — `customer/workflows/create-customer-account.js:40`) ไม่มี hook หลัง `setAuthAppMetadataStep`
- Locking module 2.23.1: `execute(keys, job, { timeout, expire })` รอ lock ได้ถึง `timeout` แล้วรัน `job` และต่ออายุ lock ระหว่าง job ทำงาน (`locking-redis/dist/services/redis-lock.js:121-163`); `acquire` ไม่มี `timeout` (ชนแล้ว throw ทันที)
  — provider `line` ใช้ `execute` แบบเดียวกันอยู่แล้ว (spec 11 Non-functional)

## Options
1. **middleware ของเราบน `POST /store/customers` ถือ lock ตลอดช่วงที่ route ของ Medusa ทำงาน** — ต่อท้าย `guardLineSignupEmail` ใน `line-signup-guard.ts`:
   `locking.execute("auth-link:<id>", job, { timeout: 5, expire: 30 })` โดย `job` เรียก `next()` แล้ว resolve เมื่อ response `finish` หรือ `close`;
   รอ lock ไม่ได้ → `next(error)` 400 `LINE_LINK_BUSY` ก่อนถึง route ของ Medusa
   - ข้อดี: route/validator/response ของ Medusa คงเดิมทั้งหมด; ไม่ copy โค้ด Medusa; key และ timeout เดียวกับทางอื่น; lock ต่ออายุเองระหว่างรอ response
   - ข้อเสีย: lock ผูกกับวงจร response ไม่ใช่ workflow — ต้องปล่อยทั้งตอน `finish` และ `close` (client ตัดการเชื่อมต่อ) และกันปล่อยซ้ำ; error หลัง `next()` ถูกเรียกแล้ว (renewal abort,
     ปล่อย lock ล้ม) ต้อง **catch ภายใน middleware เองทุกตัว** (log อย่างเดียว) — middleware ของ Medusa ถูกห่อด้วย `wrapHandler` (`@medusajs/framework/dist/http/utils/wrap-handler.js`)
     ที่ await middleware แล้วเรียก `next(err)` เมื่อ promise reject → ถ้าปล่อยให้ reject ออกไปจะเกิด `next` ซ้ำหลัง response
   - รอ lock ไม่ได้มีสองรูป: timeout ของ `execute` (ข้อความ `LOCK_TIMED_OUT` "Timed-out acquiring lock.") และ Locking ล่ม/acquire ล้ม (`LOCK_FAILURE`) — map ทั้งสองเป็น 400 `LINE_LINK_BUSY`
2. **override route `POST /store/customers`** ด้วย route ของเราที่รัน workflow ห่อ (`acquireLockStep` → `createCustomerAccountWorkflow.runAsStep` → `releaseLockStep`)
   - ข้อดี: lock อยู่ใน workflow มี compensation ตามแบบ Medusa
   - ข้อเสีย: ต้องเขียน route ของ Medusa ซ้ำ (validator `StoreCreateCustomer`, `additional_data`, refetch + `fields`) — ขัด CLAUDE.md ข้อห้าม 1 และต้องตามทุกครั้งที่ bump Medusa
3. **acquire ใน hook `validate` แล้วปล่อยด้วยอายุ lock** (ไม่มี hook หลัง set ให้ปล่อย)
   - ข้อเสีย: identity ติด lock จนหมดอายุหลังสมัครทุกครั้ง → login LINE ครั้งแรกหลังสมัครรอจนได้ `LINE_AUTH_BUSY`; `createHook` มี handler ได้ตัวเดียว
4. **ไม่ทำ** (ยอมรับความเสี่ยงเดิม — โอกาสต่ำ, ผลคือ key หาย ผู้ใช้ล็อกอินแล้วได้ `actor_id = ""` ต้องติดต่อร้าน)

## Decision (owner 2026-12-14 — Q-R61-4 = ก)
ตัวเลือก 1 โดย:
- lock เฉพาะเมื่อ identity (อ่านจาก DB ใน guard เดิม — ไม่อ่านซ้ำ) มี provider `line` — identity emailpass อย่างเดียวคงพฤติกรรมเดิม (ไม่เพิ่มทางล้มให้การสมัครหลัก; ความเสี่ยงเดียวกันของ
  emailpass ที่เป็นทั้ง customer และ affiliate มีมาก่อนและไม่อยู่ในขอบเขต)
- guard 7d (`LINE_EMAIL_NOT_VERIFIED`) ตอบก่อนถือ lock (ไม่รอ lock)
- ฝั่ง affiliate ถือ key เดียวกันใน `create-affiliate-account` (LINE-N4) — ลำดับ lock ทั้งระบบไม่เปลี่ยน (ทางสมัครถือ key เดียว `auth-link:<identity>`)
- ไม่มี abstraction ใหม่: ฟังก์ชัน middleware อยู่ใน `line-signup-guard.ts` (ผู้ใช้ที่เดียว)

## Consequences
- สมัคร customer + affiliate พร้อมกันบน identity LINE เดียว ถูก serialize — `app_metadata` มีครบสอง key (AC-360)
- login LINE ของ identity นั้นที่ยิงระหว่างสมัครรอได้ ≤ 5 วิ (provider ถือ key เดียวกัน — กฎ 4a) เกินนั้นได้ `LINE_AUTH_BUSY` (ลองใหม่ได้)
- Locking ล่ม → สมัคร customer ด้วย LINE ได้ 400 `LINE_LINK_BUSY` (เดิมสมัครได้) — สอดคล้องกับทาง link/OTP ที่ล้มแบบเดียวกันอยู่แล้ว
- ตอน bump Medusa: ถ้า `createCustomerAccountWorkflow` เริ่มถือ lock ของตัวเองหรือมี hook หลัง set ให้ทบทวน ADR นี้ (เพิ่มในเช็กลิสต์ bump ของ spec 07 ตอนปิดรอบ 61)
- ตัวเลือก 2–4 ไม่ใช้ (owner 2026-12-14)
