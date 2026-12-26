# QA CORE-N34 — ลิงก์ใส่โค้ดอัตโนมัติ `/<cc>/promo/<CODE>?to=` (PR #1124)

spec: `docs/spec/01-core-medusa.md` กฎข้อ 216 + 219 · AC-651, 652, 654, 661 (AC-653 ถูกแทนด้วย AC-661)
สภาพแวดล้อม: prod build (`medusa start` + `next start`) head `e3f32e5e` (sync develop `6a49c782`), Stripe key ปลอม, DB/Redis แยกของ qa
เทียบ develop (build ของ `6a49c782` บน backend เดียวกัน): `/th/promo/<code>` ตอบ 404 และสรุปตะกร้าไม่มี notice

| AC | Result | Evidence |
|----|--------|----------|
| AC-651 | pass | e2e `core-n34-promo-link.spec.ts` › AC-651 — 302 ไป `/th/products/t-shirt`, `Location` ไม่มี code, `Set-Cookie` HttpOnly/SameSite=Lax/Max-Age=86400, `to` ภายนอก 3 แบบ → `/th` host เดิม, `SAVE%2010` ไม่ตั้ง cookie, `no-store` + `no-referrer` (API ล้วน ไม่มีภาพ) |
| AC-652 | pass | 01-cart-notice-signed-out-390.png (ไม่ login: notice + เข้าสู่ระบบ), 03-cart-notice-failed-390.png (`NOSUCHCODE` → `PROMOTION_FAILED`); e2e (2) ENDED → `PROMOTION_NOT_APPLICABLE`, (2b) cookie ผิดรูปถูกลบ, (3) ไม่ใช้โค้ดนี้, (4) logout ลบ cookie, ไม่มี POST `/store/carts` |
| AC-654 | pass | unit `src/core-n34-apply-pending-promotion.test.ts` + `core-n34-pending-promo-notice.test.tsx` — 26/26 |
| AC-661 | pass | 02-cart-notice-applied-1280.png (notice ในสรุปเหนือปุ่ม ใช้โค้ดแล้ว ฿600 → ฿541), 04-cart-flash-confirm-390.png (ตะกร้าแฟลช → หน้ายืนยันใน `discount-dialog`), 05-cart-flash-code-applied-390.png (ยืนยัน → โค้ดเข้า ราคาแฟลชหาย); ยกเลิก/ESC ปิดทั้งกล่อง focus กลับ `pending-promo-apply` ไม่มี request, `[role=alertdialog]` = 0 |

ผล e2e: `core-n34-promo-link.spec.ts` 5/5 passed (trace on ในเครื่อง); CI artifact `e2e-evidence-<i>` = HTML report ทุก test (trace เฉพาะที่ล้ม)

## Negative / edge case (นอก AC)
| กรณี | ผล |
|------|----|
| เปิดลิงก์ใน browser `to=//evil.com`, `https://evil.com`, `/\evil.com`, `javascript:alert(1)` | pass — อยู่ใน `localhost:<port>/th`; `/%2F%2Fevil.com` → `/th/%2F%2Fevil.com` (ยังอยู่ในร้าน) |
| ไม่มี `to` → หน้าแรก; `to=/products/t-shirt` → หน้าสินค้า | pass |
| cookie จาก `context.cookies()` | pass — httpOnly, Lax, Secure (prod), อายุ 86400 วินาที; `document.cookie` มองไม่เห็น |
| login ตะกร้าว่าง | pass — "โค้ด … จะถูกใช้เมื่อมีสินค้าในตะกร้า" ไม่มีปุ่มเข้าสู่ระบบ cookie คงอยู่ |
| logout แล้วเปิด /cart | pass — ไม่มี notice |
| checkout (`?to=/checkout`) | pass — notice ในสรุป checkout ใส่โค้ดอัตโนมัติ ยอด 600 → 541; reload ไม่มี notice |
| replay ลิงก์เดิมหลังใส่แล้ว | pass — "ใช้โค้ด … แล้ว" ไม่ใส่ซ้ำ ยอดคงเดิม `discount-row` 1 แถว |
| ลิงก์โค้ดเดิมแต่ตัวพิมพ์เล็ก | `PROMOTION_FAILED` (Medusa ตรวจตัวพิมพ์ใหญ่-เล็ก) cookie ถูกล้าง โค้ดเดิมยังอยู่ — ข้อสังเกต |
| แฟลช: ยกเลิกหน้ายืนยัน | pass — `cart-total` และยอดใน backend ไม่เปลี่ยน (ราคาแฟลชคง) |
| แฟลช: dblclick "ใช้โค้ด" ในหน้ายืนยัน | pass — server action ที่มี code ถูกส่ง 1 ครั้ง, `discount-row` 1 แถว |
| 320/390 ไม่ล้นแนวนอน (notice ไม่ login, notice แฟลช, dialog, checkout) | pass |
| แฟลช + ลิงก์โค้ด status draft → ยืนยัน | **D-1 (บั๊ก backend เดิม — CORE-N36 REPORT)**: ข้อความ `PROMOTION_NOT_APPLICABLE` ถูกต้อง แต่โปรแฟลชถูกตัด ยอด ฿810 → ฿1,010 ไม่มีโค้ดในตะกร้า; ลิงก์ทำให้เข้าถึงง่ายขึ้นเพราะพาโค้ดที่ไม่ใช่โค้ดสาธารณะมาได้ (กฎ 216d) |

## Defect
- ไม่มีของ PR นี้ · D-1 เป็นของเดิม (backend `POST /store/carts/:id/promotions` กับโค้ด inactive ตัดโปรแฟลช) — ไม่ได้เกิดจาก PR นี้
