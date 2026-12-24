# QA CORE-N19 (PR #1070) — `/checkout` ไม่มี JWT → หน้า login พร้อม `return_to` (spec 01 กฎข้อ 199, AC-568)

ทดสอบบน prod build (backend `medusa start`, storefront `next build && next start`) ของ head `0c863ee6` ตามมุมของผู้ใช้

| AC | Result | Evidence |
|----|--------|----------|
| AC-568 (ก) เปิด `/th/checkout?step=payment` ใน context ที่ไม่มี cookie → 307 ไป `/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dpayment` (ไม่ใช่ 404) และ `/th/checkout` → `return_to=%2Fth%2Fcheckout` | pass | ac568-01-no-session-login.png + e2e `core-n19-checkout-no-session.spec.ts` (2/2 ผ่าน) |
| AC-568 (ข) login ด้วยลูกค้าที่มี cart 1 ชิ้น → กลับ `/th/checkout?step=payment` (query ยังอยู่) เห็น `addresses-heading` + `checkout-summary-heading` | pass | ac568-02-after-login-checkout-payment.png |
| AC-568 (ค) มี JWT ที่ใช้ได้แต่ไม่มี cart → 404 เดิม URL ยังเป็น `/th/checkout` | pass | ac568-03-jwt-no-cart-404.png |
| AC-568 (ง) e2e `core-102-*` / `core-103-*` ที่อ้าง `/checkout` ยังผ่าน | pass | core-102-stale-jwt-401 8/8, core-103-login-return-to 15/15 |
| กฎ 164f (คงเดิม) JWT หมดอายุ (backend 401) + cookie cart → `/api/session-expired` → login พร้อม `notice=session_expired` + `return_to=/th/checkout?step=payment` → login แล้วกลับ `/th/checkout?step=payment` | pass | r164f-04-stale-jwt-notice.png |

## Negative / edge case (นอก spec)

| กรณี | ผล |
|------|-----|
| `return_to` = `//evil.com`, `https://evil.com/th/checkout`, `/\evil.com`, `/%2F%2Fevil.com`, `/th/checkout//evil.com`, `javascript:alert(1)` แล้ว login | pass — ทุกกรณีอยู่ใน host เดิม แสดง dashboard `/th/account` (neg-05-evil-return-to-stays-on-host.png) |
| `/th/checkout?next=//evil.com` หรือ query ที่มี `%2F%2F` ตอนไม่มี JWT | pass — `return_to` ถอยไปเป็น `/th/checkout` |
| `/th/checkout?step=review&payment_intent_client_secret=…` ตอนไม่มี JWT | pass — `return_to=/th/checkout` ค่าความลับไม่ติดไปใน URL |
| `/th/checkout?step=payment&cart_id=cart_…` | pass — `cart_id` คงอยู่ใน `return_to` |
| `?a=%0d%0aSet-Cookie:…` | pass — ถูก encode ไว้ใน `return_to` ไม่มี header injection |
| กดปุ่มเข้าสู่ระบบสองครั้งติดกัน (dblclick) | pass — ไปถึง checkout ปกติ ไม่มี error |
| `//th/checkout`, `/th/checkout/` | 308 → `/th/checkout` (พฤติกรรมของ Next) แล้วเข้ากฎ 199 ตามปกติ |

ภาพทุกรูปปิดอีเมล ชื่อ ที่อยู่ และเบอร์ของลูกค้าทดสอบเป็น "[ซ่อน]" ก่อนถ่าย
