# QA — CORE-115 (PR #764) ข้อความ error ลบสินค้าดันคอลัมน์ราคาใน `/cart`

Spec: `docs/spec/01-core-medusa.md` กฎ 176 / AC-293 · prod build commit `132b97ee` (backend `NODE_ENV=production` + `medusa start`, storefront `next build` + `next start`)
Playwright 1.64.1 + chrome-headless-shell 1243 (executablePath ชั่วคราว — เครื่องไม่มี build 1248; CI ใช้รุ่นที่ pin) · หา element ด้วย `data-testid`

**ผล: AC-293 ผ่าน ไม่พบ defect**

| AC | ผล | หลักฐาน |
|----|--------|----------|
| AC-293 | ผ่าน | `e2e/core-115-remove-error-width.spec.ts` 3/3 (1280, 1024, 375); 01–03 (builder), 04–05 (qa) |

วิธี: ลูกค้าที่ login มีสินค้า 2 รายการ ให้ POST ที่มี `next-action` ตอบ 500 ครั้งเดียว แล้วกด `product-delete-button`

| ขนาดจอ | ไม่มี error: กล่อง | error จริง | `CART_EDIT_PAID_MESSAGE` | ตารางล้น / scroll แนวนอน | ทับปุ่มลบ / Select / ราคา |
|---|---|---|---|---|---|
| 1280×720 | 112px | 1 บรรทัด, 256px | 2 บรรทัด, 256px | ไม่ (832 ≤ 832) / ไม่ | ไม่ |
| 1024×768 | 112px | 1 บรรทัด, 256px | 2 บรรทัด, 256px | ไม่ (576 ≤ 576) / ไม่ | ไม่ |
| 1023×768 (การ์ด) | 112px | 1 บรรทัด | 1 บรรทัด, 560px | ไม่ / ไม่ | ไม่ |
| 375×812 | 112px | 1 บรรทัด | 3 บรรทัด | ไม่ / ไม่ | ไม่ |
| 320×640 | 112px | 2 บรรทัด | 3 บรรทัด | ไม่ / ไม่ | ไม่ |

ทุกขนาด `right` ของ `product-unit-price` = `right` ของ `[data-slot=table-container]`; ข้อความ error จริงไม่เกิน 2 บรรทัด (AC-100) เป็นภาษาไทย

edge (ผ่าน): error สองแถวพร้อมกัน + ชื่อไทยยาว ที่ 1280/1024/375/320 (04, 05) · ลบล้มแล้ว double-click ลบ → เหลือ 1 แถว backend เหลือ 1 line

regression บน prod build: `core-19c-delete-button-error` (5), `core-42-cart-voucher-layout` (2), `core-47-cart-375-long-title`, `core-105-cart-row-long-title` (2), `sfui-21d-alert` (5), `sfui-24c-line-rows` AC-202/203 ผ่าน ·
`sfui-24c-line-rows` AC-202 (e) จ่ายผ่าน Stripe จริงรอ webhook — ไม่ได้รัน `stripe listen` ในเครื่อง → CI ผ่าน (run 47719627791)

## ข้อสังเกต (นอก scope — มีมาก่อน PR)
- ชื่อสินค้าคำเดียวยาวไม่มีจุดตัดใน `/cart` แบบ full ที่ 1280: ตารางเลื่อนภายใน (`scrollWidth` 1028 > 832) — เซลล์ชื่อ ≥ small ไม่มี `[overflow-wrap:anywhere]` แบบ CORE-105 → backlog
