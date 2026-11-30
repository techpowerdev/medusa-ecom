# ADR-039 อัปเดต Medusa 2.22.1 → 2.22.7 (ขั้น A) → 2.23.1 (ขั้น B)

Status: accepted (owner 2026-11-30 — Q-R53-1 = ก release ขั้น A เป็น v0.4.2 ก่อนขั้น B, Q-R53-2 = ก ถอด soft-delete ใน `ops-alert.ts`; Q-R53-3 ถามเมื่อเกิด)
วันที่: 2026-11-30 · spec: `docs/spec/07-scaling-ops.md` หัวข้อ "รอบ 53 — อัปเดต Medusa" (กฎข้อ 25–29, AC-60–AC-73, เช็กลิสต์ bump ข้อ 19–24, OPS-44..47)
ตรวจบน develop `eebc0497` · ขยาย ADR-001 ("การอัปเกรดเป็น task แยกที่มี PR ของตัวเอง โดยอิง upgrade notes ของ Medusa")

## Context
- ตอนนี้เรา pin `2.22.1` แบบ exact ไว้ใน `package.json` 3 ไฟล์
  - root: `@medusajs/eslint-plugin`
  - `apps/backend` 12 ตัว: admin-sdk, admin-shared, caching, cli, dashboard, draft-order, framework, icons, js-sdk, medusa, payment-stripe, test-utils
  - `apps/storefront` 3 ตัว: js-sdk, types, instantsearch-adapter
  - dependency ของ admin pin ให้ตรงกับ `@medusajs/dashboard` (`src/admin/__tests__/deps.unit.spec.ts`, spec 08 AC-1)
- release ที่อยู่หลัง 2.22.1 (เวลาของ GitHub release ทุกตัวอยู่ก่อนวันนี้ ≥ 4 วัน จึงพ้น `minimumReleaseAge` 1 วันของ pnpm 12 แล้ว แต่ transitive dependency ใหม่ยังต้องตรวจทีละตัว)

  | เวอร์ชัน | วันที่ | ประเด็นที่โดนเรา |
  |---|---|---|
  | 2.22.2 | 30 ต.ค. | `MathBN`/`BigNumber` throw เมื่อได้ input ผิด (เดิมคืน `NaN`) · ไม่แทน payment session เมื่อมี payment active · admin ใช้ Vite 7.3.7 |
  | 2.22.3 | 4 พ.ย. | Stripe SDK 23.1.0 ใน `payment-stripe` (subclass ของ ADR-035) · hook `validate` ใหม่ใน `createCustomerAccountWorkflow` |
  | 2.22.4 | 6 พ.ย. | `path-to-regexp` v9 ใน framework (matcher) · jest preset ของ test-utils |
  | 2.22.5 / 2.22.6 | 9 พ.ย. | ตรวจ query ของ `fields`/filter/`order` ที่มีจุดเข้มขึ้น (key ผิดตอบ 400 แทน 500) · 2.22.5 ถูก deprecate เพราะไฟล์ใน package ไม่ครบ |
  | 2.22.7 | 13 พ.ย. | Translation module เป็น stable และติดตั้งเป็นค่าเริ่มต้น · Notification retry แถว `failure` ด้วย id เดิม (#16951) · ไม่บันทึก refund transaction ที่ provider ปฏิเสธ (#17748) และคำนวณยอด refunded ใหม่ (#17489) · ใส่ security headers ใน response (#17763) · ข้ามการ log เฉพาะ `/health` ราก (#17046) · catch การต่อ Redis ที่ล้มใน loader (#17553) · เปลี่ยน `auth_context` ของ route `/auth` (2.23.0 ย้อนคืน) |
  | 2.23.0 | 20 พ.ย. | Express 5 · session store เป็น node-redis/`connect-redis` 11 · BullMQ 6 และ ioredis 6 (downgrade ไม่ได้) · OpenTelemetry SDK 3 · admin ใช้ React 19, Vite 8, Tailwind 4, TanStack Table v9, TanStack Query 5.107, react-i18next 18/i18next 27 · `registerUsage` ของ promotion ที่ไม่ active จะ throw · คำนวณภาษีใหม่แล้ว refresh payment collection ของ cart |
  | 2.23.1 | 26 พ.ย. | complete cart ต้องมี shipping method สำหรับ line ที่ variant ผูก shipping profile (#17936) · ข้าม session ที่ถูกลบซึ่งชี้ cart อื่น (#17946) · lint ยอมให้มี hook ใน `when().then()` (#17994) |

  (หน้า releases ไม่แสดงปี ปีเป็น 2026 ตามลำดับ release — 2.22.1 ออก 23 ต.ค.)
- release notes ของ 2.23.0 มีข้อความที่เขียนในรูปคำสั่งถึง AI ปนอยู่ เราใช้ข้อความนั้นเป็นข้อมูลเท่านั้น และเทียบรายการ breaking change กับ source ของ tag `v2.23.1` ใน GitHub
- docs ของ Medusa v2 ยังไม่มี upgrade guide และให้อ่าน release notes แทน
- ตรวจ source ของ `v2.23.1` แล้ว workaround ที่ยังต้องคงไว้ (รายละเอียดอยู่ใน spec 07 กฎข้อ 28)
  - `createAccountHolder` ยังใช้ `idempotency_key = customer.id` (ADR-035)
  - `refundPaymentsStep` ยังกลืน error (ADR-029) แต่ข้อความ log เปลี่ยนเป็น "…trying to refund payment…"
  - `FetchError` ของ js-sdk ยังทิ้ง `code`/`type` (ADR-028)
  - workaround ที่ถอดได้มีตัวเดียว คือ soft-delete แถว `failure` ใน `lib/ops-alert.ts` เพราะ Notification module retry ด้วย id เดิมได้แล้ว
- owner ยังไม่ go-live จึงยังไม่มี production ที่ต้อง migrate จริง สภาพแวดล้อมที่โดนคือ develop, CI และ server ทดสอบในเครื่องของ owner

## Options
| ตัวเลือก | ข้อดี | ข้อเสีย |
|---|---|---|
| A. คง 2.22.1 | ไม่มีงาน | ไม่ได้ bug fix ที่โดนเราโดยตรง (notification, refund, query 500) ไม่ได้ security headers และ CVE ของ `proxy-addr` และยิ่งรอ ช่องห่างก็ยิ่งกว้าง |
| B. ข้ามทีเดียวไป 2.23.1 | รอบ CI/qa รอบเดียว | ถ้า flow เงินพังจะแยกไม่ออกว่ามาจากพฤติกรรมของ patch (refund, notification, payment session) หรือจาก framework major (Express 5, BullMQ 6) และไม่มีจุดกลางให้ย้อนกลับ |
| **C. สองขั้น: 2.22.7 แล้วต่อ 2.23.1 (เลือก — owner 2026-11-30)** | ขั้น A เปลี่ยนแค่พฤติกรรมของ patch ซึ่งตรวจได้ด้วย test เดิม ขั้น B เปลี่ยนแค่ framework/dependency major ถ้าพังก็ชี้สาเหตุได้ และขั้น A เป็นจุดย้อนกลับที่ปลอดภัย (Redis/BullMQ ยังเป็นรุ่นเดิม) | CI ชุดเต็ม + qa สองรอบ |
| D. แตกขั้น B เป็นหลาย PR (server / admin / storefront) | diff ต่อ PR เล็ก | ทำไม่ได้ เพราะ `@medusajs/*` ต้องเป็นเวอร์ชันเดียวกันทุกตัว และ `@medusajs/medusa`/`@medusajs/ui`/`@medusajs/draft-order` 2.23 ประกาศ peer React `^19.3.1` ที่ "ไม่รองรับช่วงกว้าง" PR ที่ค้างเวอร์ชันผสมจะ build/typecheck ไม่ผ่าน |
| E. ขั้น A ไปแค่ 2.22.6 | — | ไม่มีเหตุผล เพราะ fix ที่โดนเรา (#16951, #17748, #17489) อยู่ใน 2.22.7 ส่วน 2.22.5 ถูก deprecate |

## Decision
1. **เวอร์ชันเป้าหมาย** (pin exact ทุกตัว ห้ามใช้ `^`/`~` กับ `@medusajs/*` — spec 07 กฎข้อ 25)
   - **ขั้น A** `@medusajs/*` ทุกตัวในข้อ Context เป็น `2.22.7` ส่วน dependency ร่วมของ admin ให้ตรงกับ `@medusajs/dashboard@2.22.7/package.json` (คาดว่า `@medusajs/ui` 4.2.9 และ `vite` ≥ 7.3.7)
   - **ขั้น B** เป็น `2.23.1` พร้อมชุดที่ต้องขยับด้วยกัน
     - `@medusajs/ui` 4.3.0
     - `react`/`react-dom` 19.3.1 และ `@types/react`/`@types/react-dom` 19.3.0 (devDependencies ของ backend)
     - `vite` 8.3.8
     - `@tanstack/react-query` 5.107.1, `react-i18next` 18.0.1, `i18next` 27.1.1 (devDependency), `react-router-dom` 7.18.5, `zod` 4.6.7
     - `react-hook-form`/`@hookform/resolvers` ตามที่ dashboard 2.23.1 ระบุ

     ตัวเลขข้างบนมาจาก release notes ถ้าไม่ตรงกับ `package.json` ของ dashboard/medusa 2.23.1 ที่ติดตั้งจริง ให้ยึด `package.json` แล้วบันทึกไว้ใน PR
   - storefront ใช้ React 19.0.5/Next 16 ต่อไป เพราะไม่ผูกกับ admin
   - เราไม่ติดตั้ง `@opentelemetry/*`, `express`, `@tanstack/react-table` เป็น dependency ตรง จึงไม่ต้อง bump
2. **ขั้นละ 1 PR สำหรับการ bump** (OPS-44, OPS-47) diff เกิน ~400 LOC ได้ เหตุผลคือ lockfile กับ `@medusajs/*` ต้องเปลี่ยนพร้อมกัน (ตัวเลือก D) PR bump มีแค่การแก้ที่จำเป็นต่อการผ่านบนเวอร์ชันใหม่ ส่วนการถอด workaround แยกเป็น PR ต่างหาก (OPS-45) และ runbook ก็แยก (OPS-46)
3. **ลำดับ**
   - v0.4.1 (hotfix รอบ 52) ต้อง release ก่อน
   - จากนั้น OPS-44 ∥ OPS-46
   - แล้วจึง OPS-45 ∥ OPS-47
   - ขั้น B เริ่มเมื่อ OPS-44 merge แล้ว และ release ขั้น A (v0.4.2) แยกก่อนตาม Q-R53-1 = ก (owner 2026-11-30)
4. **เกณฑ์ผ่านต่อขั้น** (AC-61–63, AC-72–73)
   - CI ทุก job เป็น `SUCCESS` บน PR ที่ sync กับ develop ล่าสุด: lint-typecheck, backend-tests ครบทุก suite, storefront-e2e ทุก shard, docker-worker-mode
   - `load-nightly` แบบ `workflow_dispatch` บน branch ผ่าน gate ความถูกต้อง (AC-2/AC-3)
   - เช็กลิสต์ bump ทุกข้อ ณ ตอน bump (รวมข้อที่ FS-31 เพิ่มตาม ADR-038) ติ๊กครบใน PR body พร้อมหลักฐาน
   - qa บน build แบบ production ทำ flow ต่อไปนี้: จ่ายด้วยบัตร, พร้อมเพย์, คืนเงิน (admin และคืนอัตโนมัติ), flash sale, ซื้อกลุ่ม (join → จ่าย → order), e-voucher (ซื้อ → ได้ code → ส่งซ้ำ), affiliate (ลิงก์ → order → commission → portal), และหน้า admin custom ทุกหน้า/widget ทั้งภาษา en และ th
   - ขั้น B ต้องผ่าน `tools/ops/smoke-redis-outage.sh` และ `smoke-worker-mode.sh` ด้วย
5. **การย้อนกลับ (rollback)**
   - **ขั้น A**: revert merge commit ใน develop เป็น PR แล้วรอ CI เขียว ฝั่ง DB ใช้ snapshot ที่ถ่ายก่อน migrate (spec 07 Deliverables 7) หรือ `db:migrate` บนฐานใหม่สำหรับ dev/CI เพราะ migration ของ Medusa ไม่มี down ที่รองรับ ส่วน Redis ไม่ต้องทำอะไร
   - **ขั้น B**: BullMQ 6 เขียน schedule/job id ที่รุ่นเก่าอ่านไม่ได้ และ downgrade ไม่ได้หลังรุ่นใหม่เริ่มทำงาน ดังนั้นต้องทำตามลำดับนี้
     1. หยุด server และ worker ทุก instance พร้อมกัน
     2. restore DB snapshot ที่ถ่ายก่อน migrate
     3. ล้าง Redis ทั้ง instance (queue, schedule, lock, cache และ session หายหมด ลูกค้าและ admin ต้อง login ใหม่)
     4. deploy image เดิม

     ห้าม rolling deploy ข้ามขั้น B (ต้อง deploy server และ worker พร้อมกัน) runbook อยู่ใน OPS-46 ส่วน server ทดสอบของ owner ให้ล้าง Redis และ restart ทั้ง backend/worker หลัง merge ขั้น B
6. **workaround** ใช้ตาราง spec 07 กฎข้อ 28 ถอดเฉพาะตัวที่ source ของเวอร์ชันใหม่พิสูจน์ได้และมี test ยืนยัน (OPS-45) ตัวอื่นคงไว้ และตรวจซ้ำผ่านเช็กลิสต์ bump ทุกครั้ง
7. **ไม่เพิ่ม infra หรือ dependency ใหม่** มีแต่การเปลี่ยนเวอร์ชันของที่มีอยู่ ใช้ image Postgres 16 / Redis 7 / Node `.nvmrc` เดิม (Redis 7 รองรับ RESP3 ซึ่งเป็นค่าเริ่มต้นของ ioredis 6)

## Consequences
- ด่าน merge ของ PR bump เข้มกว่า PR ปกติ: ต้องมี qa REPORT (`docs/evidence/medusa-upgrade/<TASK>/`) และ load-nightly dispatch
- ระหว่างทำ OPS-44/OPS-47 PR อื่นที่แก้ `package.json`/lockfile ต้อง sync หลังจากนั้น (lockfile ชน)
- admin บน 2.23 ต้องใช้ browser ขั้นต่ำ Chrome/Edge 111, Firefox 114, Safari 16.4 (target ของ Vite 8) ซึ่งกระทบเฉพาะเครื่องแอดมิน storefront ไม่เปลี่ยน
- ADR อื่นที่อ้าง "2.22.1" เป็นข้อเท็จจริง ณ วันที่ตรวจ จึงไม่ต้องแก้ ยกเว้น ADR-029 บริบทข้อ 1 ส่วน "`refundPaymentsWorkflow` เพิ่ม order transaction แม้ refund ล้ม" ซึ่ง #17748 แก้แล้ว ให้ builder OPS-44 ใส่ภาคผนวก 1 ย่อหน้าเมื่อ integration ยืนยัน (การตัดสินใจของ ADR-029 ไม่เปลี่ยน)
- **CLAUDE.md**: session หลักแก้เอง planner ไม่แตะ
  - หลัง OPS-45: บทเรียน "Notification module เมื่อเจอแถวเดิมของ `idempotency_key` ที่เป็น `failure`…" เปลี่ยนเป็นพฤติกรรมของ 2.22.7+ คือ retry ด้วย id เดิม
  - หลัง OPS-47: "Medusa 2.22.1: `refundPaymentsStep` กลืน error" (ข้อเท็จจริงยังเหมือนเดิม แต่ข้อความ log เปลี่ยน) และ "เรา pin 2.22.1" ในข้อห้ามข้อ 1
- เช็กลิสต์ bump ข้อ 1 ที่ยังอ้าง `apps/storefront/tailwind.config.js` (ui-preset) ไม่มีผลแล้วตั้งแต่ SFUI (ADR-030) ให้ติ๊กว่า "ไม่เกี่ยว"
- ถ้าขั้น B พบว่า `convertDraftOrderWorkflow` ของซื้อกลุ่มล้มเพราะ `registerUsage` ของ promotion `GB-<token>` ที่ campaign หมดเวลา (spec 07 กฎข้อ 27k) builder ต้องหยุดและรายงาน แล้วถาม owner ด้วย Q-R53-3 ก่อน merge ขั้น B เพราะเป็นกรณีที่ตัดเงินแล้วแต่ไม่ได้ order

## แหล่งอ้างอิง
- https://github.com/medusajs/medusa/releases (v2.22.2 … v2.23.1) รวมหน้า tag `v2.22.7`, `v2.23.0`, `v2.23.1`
- source ของ tag `v2.23.1`
  - `packages/modules/payment/src/services/payment-module.ts` (`createAccountHolder`, `refundPayment`)
  - `packages/core/core-flows/src/payment/steps/refund-payments.ts`
  - `packages/modules/notification/src/services/notification-module-service.ts`
  - `packages/modules/promotion/src/services/promotion-module.ts` (`registerUsage` → `listActivePromotions_`, `NOT_ALLOWED "Promotion <code> is not active."`)
  - `packages/core/js-sdk/src/client.ts` (`FetchError`)
- https://docs.medusajs.com/learn/update (ให้อ่าน release notes เพราะ v2 ยังไม่มี upgrade guide)
