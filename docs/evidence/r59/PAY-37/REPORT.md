# QA — PAY-37 (PR #793) cookie cart ไม่หายหลัง session หมดแล้ว login ใหม่

Spec: `docs/spec/06-payments-stripe.md` กฎข้อ 37 / AC-313–314 · prod build PR `983d730d` เทียบ develop `62974e5a` · fault proxy ตอบ 401 ที่ `POST /store/carts/:id/line-items` ครั้งเดียว (JWT จริงยังใช้ได้)

**ผล: ผ่าน AC-313/314 ไม่พบ defect** · ทำซ้ำบั๊กเดิมบน develop ได้

| AC / เคส | develop | PR | หลักฐาน |
|---|---|---|---|
| E6: login → PDP จำนวน 3 → line-items 401 → login ใหม่ | ล้ม 3/4 (หน้า login ยังมี cookie cart, หลัง login nav "(0)") | — | ผล playwright |
| AC-314 ไม่มี cart ก่อน @1280/@375 (`--repeat-each=5`) | — | ผ่าน 10/10: action ลบ cookie, หน้า login ไม่มี cookie cart/JWT, หลัง login nav (3), `/cart` 1 แถว จำนวน 3 | ac314-login-session-expired-1280.png |
| AC-314 มี cart ก่อน 1 ชิ้น @1280/@375 | — | ผ่าน 10/10: cookie กลับเป็น cart เดิม nav (4) `/cart` จำนวน 4 | ac314-after-login-pdp-nav4-1280.png, ac314-cart-qty4-375.png |
| e2e ของ builder `pay-37-session-expired-cart-cookie.spec.ts` | — | ผ่าน 3/3 | ผล e2e |
| AC-313 unit `pay-37-expire-session-cart.test.ts` | ล้ม 2/2 | ผ่าน | vitest |
| session หมดที่ขั้น review (`/complete` 401) → login กลับ review cookie = cart เดิม สั่งซื้อต่อได้ | ผ่าน | ผ่าน | — |
| session หมดที่ขั้น payment / แก้จำนวนในตะกร้า → ข้อความ "กรุณาเข้าสู่ระบบอีกครั้ง" cart ไม่หาย | — | ผ่าน | edge-x3-cart-qty-401.png |
| login คนละบัญชี (B) หลัง session A หมด → B ไม่ได้ cart A, จำนวนค้างไปลง cart ของ B, A login ได้ cart A คืน | ผ่าน | ผ่าน | edge-x4-other-account-cart.png |
| back สองครั้งหลัง login → ไม่เพิ่มซ้ำ | — | ผ่าน | — |
| สองแท็บ / แท็บ 2 login ก่อน → cart เดียวกัน | ผ่าน | ผ่าน | — |
| ไม่มี error แวบก่อน redirect | — | ผ่าน | MutationObserver |
| regression core-102/103/104/14c/14g/29 + affiliate-portal/tracking/last-click | — | 129/129 | ผล e2e |

## ข้อสังเกต (นอก scope)
- 401 จาก `initiatePaymentSession`/`updateLineItem` ไม่ redirect ไม่ล้าง JWT แสดง "กรุณาเข้าสู่ระบบอีกครั้ง" โดยไม่มีลิงก์ login — ไม่สอดคล้องกับทาง add-to-cart/placeOrder
- login เป็นบัญชีอื่นหลัง session หมด → จำนวนค้าง (`add_variant`) ไปลง cart ของบัญชีใหม่ (ไม่ข้ามบัญชี, ตาม CORE-104)
- กฎ 37d: กู้ cart จาก `active_cart_id` ล่าสุดข้ามอุปกรณ์
- screenshot ไม่มีอีเมล
