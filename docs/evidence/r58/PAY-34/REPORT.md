# QA — PAY-34 (PR #770) route no-JS `cart/add` ไม่สร้าง cart ใหม่ทับ cookie

Spec: `docs/spec/06-payments-stripe.md` กฎ 35 / AC-297 · ADR-045 ภาคผนวก ข · prod build commit `33286ec0` (backend `.medusa/server` :9941 + fault proxy :9940, `next start`)
ปิด JS, login แล้ว, cart เดิม 1 แถวที่ cookie `_medusa_cart_id` ชี้ · Playwright 1.64.1 + chromium 1248 · ข้อความ error ตรวจด้วย regex อักษรไทย

**ผล: ผ่าน ไม่พบ defect ของ PR**

| AC / เคส | ผล | หลักฐาน |
|----|--------|----------|
| AC-297 (ก) 5xx ที่ `POST /store/carts/<id>/line-items` → 503 ข้อความไทย ไม่ redirect, cookie เท่าเดิม, backend กลับมาแล้ว `/th/cart` เห็นแถวเดิม, DB มี cart ใบเดียว | ผ่าน | ac297-1-line-items-500-503.png |
| AC-297 (ข) network error ที่ line-items (ตัด socket) | ผ่าน | C2a — ผลเหมือน (ก) |
| AC-297 (จ) 5xx ที่ `GET /store/carts/<id>` → 503, cookie เท่าเดิม, log proxy ไม่มี `POST /store/carts` และ line-items (network error ก็เหมือนกัน) | ผ่าน | ac297-3-get-cart-500-503.png |
| AC-297 (ช) variant สต็อกหมด → 400 `ADD_FAILED`, cookie เท่าเดิม ไม่มี cart ใหม่ | ผ่าน | ac297-4-out-of-stock-400.png |
| AC-297 (ค) cart เดิม complete → 303 `/th/cart`, cookie ใหม่, 1 แถว (ไม่มี cookie ก็ผ่าน) | ผ่าน | ac297-5-completed-cart-new-cart.png |
| AC-297 (ฉ) JWT ใช้ไม่ได้ → 303 `/th/account?add_variant=…&notice=session_expired` ไม่มี cart ใหม่ | ผ่าน | ac297-6-session-expired.png |
| มี JS เพิ่มลงตะกร้า (regression) | ผ่าน | C7a — cart ใบเดียว 2 ชิ้น |
| cookie `aff` sync เข้า cart เมื่อไม่มี JS | ผ่าน | C7b — `metadata.affiliate_token` ตรง |
| 375px ตอน 503 | ผ่าน | C7c — ไม่ล้นแนวนอน |
| unit `cart-add-route` + `core-14d` | ผ่าน 16/16 | ผล test |
| e2e regression `core-102`, `core-14b`, `core-24`, `sfui-16`, `core-14d`, `affiliate-tracking` | ผ่าน 27/27 | ผล test |
| `quantity=9999` → clamp ตาม `MAX_LINE_ITEM_QUANTITY` แล้วสต็อกไม่พอ → 400 cookie เท่าเดิม | ผ่าน | E3 |

## ข้อสังเกต (โค้ดที่ PR ไม่ได้แตะ — ไม่ใช่ defect ของ PR)
- O-1 (backlog): หยุด backend ทั้งตัวแล้วกดเพิ่มจาก PDP (ฟอร์มส่ง options) → 404 "ไม่พบสินค้า" แทน 503 เพราะ `resolveVariantId` ล้มก่อนถึง `getOrSetCart` — cookie/cart เดิมไม่เสีย แต่ข้อความทำให้เข้าใจผิด (ส่ง `variant_id` ตรงได้ 503 ถูก)
- O-2: (ฉ) route ไม่แตะ cookie cart แต่หน้า `/th/account?notice=session_expired` ตั้ง `_medusa_cart_id` ใหม่ (cart เดิมใน DB ไม่หาย) — น่าจะพฤติกรรมเดิมของ CORE-102/CORE-29 ยังไม่ยืนยันบน develop
- O-3 (backlog): ยังไม่มี cart แล้วยิง POST สองครั้งพร้อมกัน → cart 2 ใบ ใบหนึ่งกำพร้า (race เดิมของการสร้าง cart ไม่มี lock); มี cart แล้วยิงพร้อมกันได้ใบเดียว +2 ถูกต้อง
