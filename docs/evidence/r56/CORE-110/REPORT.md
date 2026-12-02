# QA — CORE-110 (PR #722) overview บัญชีเมื่อโหลดคำสั่งซื้อไม่ได้

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 171, AC-242
- production build (HEAD `e809368f4`): backend `medusa start` + reverse proxy ของ qa ที่ทำให้ `GET /store/orders` และ GB-8 (`/store/customers/me/group-buy/*`) ตอบ 500/503/ตัดสาย ฝั่ง server ของ Next (proxy log ยืนยัน), storefront `next start`
- e2e ของ qa 11/11 (ไม่ commit — ต้องใช้ proxy); regression 8 spec 14/14

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-242 | (ก) listOrders 500 + GB-8 = 0 → `overview-orders-error` "โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", ไม่มี `no-orders-message`/`orders-wrapper`/ลิงก์ | pass | ac242-a-orders-500-1280.png |
| AC-242 | (ก) listOrders 500 + GB-8 500 / listOrders ตัดสาย → ข้อความ (ก) | pass | e2e test 2, 3 |
| AC-242 | (ก) มี membership + listOrders 500 → ข้อความ (ก) + "ดูทั้งหมด" (กฎ 136b) | pass | ac242-a-membership-1280.png |
| AC-242 | (ข) ไม่มี order + GB-8 500/ตัดสาย → "โหลดคำสั่งซื้อแบบกลุ่มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" + `overview-orders-view-all`; กดแล้วเจอ `group-orders-error` ข้อความเดียวกัน สี computed เท่ากัน (`text-destructive`) | pass | ac242-b-gb8-500-1280.png |
| AC-242 | (ค) มี order + GB-8 500 → รายการ 1 แถว ไม่มี error มี "ดูทั้งหมด" | pass | ac242-c-order-gb8-500-1280.png |
| AC-242 | (ง) ไม่มี order และ membership (backend ปกติ) → `no-orders-message` เดิม | pass | ac242-d-empty-1280.png |
| AC-242 | ข้อความ error ทั้งสองแบบมีอักษรไทย | pass | e2e (ก)/(ข) |
| AC-195 (CORE-98) | regression หน้า overview ปกติ | pass | regression 14/14 |

Regression: `core-92-overview-pagination`, `thai-ui-account`, `core-98-search-pagination-focus`, `core-78-orders-page-cleanup`, `core-68-orders-pagination`, `core-23b-account-progress`, `sfui-9d-font`, `core-79-login-link-mobile` — 14 passed

## Edge case
| กรณี | ผล |
|------|----|
| ล้มแล้ว backend กลับมา → รีเฟรช → ปกติ ไม่มี error ค้าง | pass |
| listOrders ตอบ 503 → ข้อความ (ก) | pass |
| จอ 375: ส่วน overview เป็น `hidden small:block` ตั้งแต่ก่อน PR — มือถือเห็นแค่เมนูบัญชี | ไม่ใช่ regression |

## ข้อสังเกต (ไม่ใช่ defect)
- กรณี (ก) ที่ GB-8 = 0/ล้ม ไม่มีลิงก์ "ดูทั้งหมด" — ตรง spec (ลิงก์เฉพาะ (ข))

## Defects
ไม่พบ

## Screenshot
ภาพเฉพาะ `overview-page-wrapper`, mask `customer-email`: `ac242-a-orders-500-1280.png`, `ac242-a-membership-1280.png`, `ac242-b-gb8-500-1280.png`, `ac242-c-order-gb8-500-1280.png`, `ac242-d-empty-1280.png`

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #722
