# QA — PAY-36 (PR #786) เพิ่มลงตะกร้าล้มเพราะระบบ → "ลองใหม่"

Spec: `docs/spec/06-payments-stripe.md` กฎข้อ 36 / AC-306–307 · prod build PR `3e580faf` เทียบ develop `dcd4ef6c` · backend จริง + fault proxy ระหว่าง storefront กับ backend (ไม่ mock response ของ server action)
QA spec 16 test (15 ผ่านทุกรอบ; E6 ล้มเฉพาะการเช็ก cookie — O-1 มีบน develop), regression 9 spec 36/36, unit ของ PR 159/159

**ผล: AC-306, AC-307 ผ่าน ไม่มี defect ของ PAY-36** · ทำซ้ำบั๊กเดิมบน develop ได้

| AC / เคส | ผล | หลักฐาน |
|---|---|---|
| AC-306 PDP line-items 500 @1280 → `ADD_TO_CART_RETRY`, กดซ้ำได้, cart ว่าง | ผ่าน | ac306-pdp-500-1280.png |
| AC-306 เดียวกัน @375 | ผ่าน | ac306-pdp-500-375.png |
| develop: 500 → "…สินค้าหมดแล้ว" | baseline | ac306-develop-500-shows-out-of-stock.png |
| AC-306 ยังไม่ login → จำนวน 2 → login → กลับ PDP จำนวน 2, cart = 2, ไม่มี error แวบ (กฎ 172) | ผ่าน | ac306-login-return-qty2.png |
| AC-307 no-JS backend ล่ม → 503 + RETRY | ผ่าน | ac307-nojs-backend-down-503.png |
| AC-307 no-JS: retrieve 500 → 503 · 404 → 404 "ไม่พบสินค้า" · `/store/*`+`/auth/*` ล่ม → 503 | ผ่าน | ผล test |
| เกินสต็อก → `ADD_TO_CART_FAILED` เดิม (sfui-21e, flash PDP) | ผ่าน | ผล test |
| network error → RETRY · อ่าน cart 500 → RETRY cookie ไม่เปลี่ยน · 400 → FAILED ไทย · 403 → "กรุณาเข้าสู่ระบบอีกครั้ง" | ผ่าน | ผล test |
| `addPendingToCart` ล้มหลัง login → `add-variant-error` ไทย | ผ่าน | ผล test |
| dblclick → action 1 ครั้ง · ล้มแล้วกดใหม่สำเร็จ error หาย | ผ่าน | ผล test |
| 401 → login `notice=session_expired` ไม่มี error แวบ จำนวนคงอยู่ (develop: "สินค้าหมด" แวบ 6/6) | ผ่าน (ดู O-1) | ผล test |

ข้อความทุกตัวเป็นไทย · group buy ใช้ `ProductActions` ตัวเดียวกับ PDP

## ข้อสังเกต
- **O-1 (มีบน develop 6/6 — ไม่ใช่ PAY-36)** มี session แล้ว line-items ได้ 401 → login ใหม่ → `cart-added-notice` ขึ้น DB มี qty 3 แต่ browser ไม่มี cookie `_medusa_cart_id` → nav/`/cart` แสดง 0 (น่าจะเรื่องเดียวกับ qa #770 O-2, เส้นทาง CORE-102 `expireSession`)
- O-2 cart ถูก complete ระหว่างอ่านกับเพิ่ม (race PAY-32) → 400 → "สินค้าหมด" ตาม spec 36a แต่สื่อความผิด เกิดยาก
- O-3 no-JS server ไม่มี region cache + backend ล่ม → `getRegion` throw → 500 ไม่ใช่ 503 (นอกกฎ 36e)
- O-4 `mobile-add-to-cart-error` ยังไม่ได้ทดสอบ
