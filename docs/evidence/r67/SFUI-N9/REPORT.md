# QA SFUI-N9 — /search ค้นขนาน + feedback หลัง Enter (PR #1021)
Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎข้อ 123, AC-513, AC-514 · prod build (`medusa start` + `next start`, Stripe key ปลอม) · 375 และ 1280 · ตรวจรอบแรกที่ `5244d2cc` และตรวจซ้ำที่ head `e7b2ae0a` (หลังแก้ตาม review: test unhandled rejection + `key={query}`)

| AC | Result | Evidence |
|----|--------|----------|
| AC-513 | pass | unit `src/sfui-n9-search-page-parallel.test.ts` ผ่าน 7/7 / บน develop d8266e02 ล้ม 1 test ("getRegion ยังไม่ resolve → searchProductIds ถูกเรียกแล้ว") ตามที่ spec คาด |
| AC-514 | pass | `e2e/sfui-n9-search-pending.spec.ts` ที่ e7b2ae0a `--repeat-each=2` ผ่าน 12/12 (375, 1280, ปิด JS, static; รวม step ค้นคำเดิมซ้ำ, Back/Forward, drawer ค้นคำเดิม) / บน develop (1)(2) ล้มทั้ง 375 และ 1280 · `01-search-form-pending-375.png`, `qa-01-search-pending-1280.png`, `02-search-drawer-pending-375.png`, `qa-02-drawer-pending-1280.png`, `qa-05-nojs-results-375.png` |

## ตรวจจากมุมผู้ใช้ (request ไปหน้าค้นหาถูก route กั้นไว้จน test ปล่อย)
- หน้า /search: กด Enter, Space หรือคลิกปุ่ม ภายใน 500ms `search-submit` แสดง spinner เป็น disabled และมี `aria-busy="true"` ข้อความปุ่มเป็น "กำลังดำเนินการ..." เมื่อผลขึ้น `aria-busy` หายและปุ่มกดได้อีก
- drawer: หลัง Enter `search-drawer-pending` (role=status, "กำลังโหลด") แทนไอคอนแว่น drawer ยังเปิดอยู่ หน้าใหม่พร้อมแล้ว drawer ปิดและ focus กลับไปที่ `nav-search-button`
- ไม่มี JS: ส่ง GET ได้ `?q=shirt` พร้อมผล 2 รายการ (HTML เต็ม) คำไทยและคำว่างก็ได้ผลถูก · `qa-05-nojs-results-375.png`
- ความเร็วเทียบ develop: document `/th/search?q=shirt` 15 รอบ median 26.4ms (PR) / 27.8ms (develop); Enter → ผลขึ้น 85–97ms (PR) / 95–120ms (develop) — ไม่ช้าลง
- region ไม่มี: `/zz/search?q=shirt` → 307 ไป `/th/zz/search` → 404 เหมือน develop; `getRegion` = null ระดับ page ครอบด้วย AC-513
- computed style ตอนยังไม่กด (23 property + ตำแหน่ง/ขนาดของ input, ปุ่ม, form และ drawer ที่ 375/1280 บน `/th/search` และ `?q=shirt`) เท่ากับ develop d8266e02 ทั้งหมด ทั้งสองรอบ (ต่างเฉพาะ y ของ drawer 0.5–3px เพราะวัดขณะ animation) ปุ่ม 36px, 14px/500, padding 8/16, radius 8

## Edge case
- Enter ซ้ำเร็ว 3 ครั้ง: navigation เดียว spinner ไม่ค้าง; ใน drawer กด Enter ซ้ำระหว่าง pending ไม่ยิงซ้ำ
- ค้นคำเดิม (URL เดิม): busy แล้วหายเอง ไม่ค้าง ทั้งฟอร์มและ drawer
- คำว่าง/ช่องว่าง, คำไทย (`เสื้อ` ได้ 2 รายการ) และอักขระพิเศษ: `searchParams.get("q")` ตรงกับคำที่พิมพ์ทุกตัว ไม่ค้าง
- ESC ระหว่าง pending: drawer ปิด focus กลับ `nav-search-button` หน้ายังไปต่อจนได้ผล เปิด drawer ใหม่ไม่มี spinner ค้าง
- Back/Forward (ตรวจซ้ำที่ e7b2ae0a): Back แล้วช่องค้นเป็น "shirt" Forward เป็น "pants" ค้นต่อได้ มีฟอร์มชุดเดียว · build head เดิม 5244d2cc แล้ว step นี้ล้มทั้ง 375/1280 (ได้ "pants") ยืนยันว่า `key={query}` แก้จริง (log ของ qa; ไม่มีภาพแยก)
- accessibility snapshot ระหว่าง pending: `/search` = `button "กำลังดำเนินการ..." [disabled]` (spinner aria-hidden ไม่มี status ซ้อน); drawer = `status "กำลังโหลด"` + `searchbox "ค้นหาสินค้า"` ชื่อไม่ซ้ำ

## Defects
ไม่พบ

## ข้อสังเกต (ไม่ขัด spec — follow-up)
- ปุ่ม `search-submit` ขยายจาก 63.6px เป็น 155px ระหว่าง pending (ข้อความ "กำลังดำเนินการ..." ของ `Button isLoading` ตามกฎ 20/105 เดิม) ช่องค้นหดลงชั่วคราว (375: 255 → 164px)
- ค้นคำใหม่แล้ว focus ไปที่ `body` เพราะ input remount (`key`) — เท่ากับทาง no-JS ที่โหลดทั้งหน้า แต่ผู้ใช้คีย์บอร์ด/screen reader ต้อง Tab กลับเข้าช่องเอง; ค้นคำเดิม focus อยู่ที่ input
- `core-50-nav-narrow` 1280 ล้มในเครื่องทั้งบน PR และ develop (width `nav-menu-button` ต่าง 1.27px — font ของเครื่อง) ไม่เกี่ยวกับ PR; regression อีก 12 ไฟล์ที่อ้างหน้าค้นหาผ่าน

## Screenshot (ไม่มีข้อมูลส่วนตัว ไม่ได้ login)
- `01-search-form-pending-375.png`
- `02-search-drawer-pending-375.png`
- `qa-01-search-pending-1280.png`
- `qa-02-drawer-pending-1280.png`
- `qa-05-nojs-results-375.png`

CI artifact: `e2e-evidence-<i>` ของ run train (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
