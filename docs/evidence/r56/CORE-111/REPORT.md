# QA — CORE-111 (PR #727) จำนวนบน PDP คงค่าหลัง login

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 172, AC-243
- production build (backend `NODE_ENV=production`, `next build` + `next start`) ที่ `c7fa0760`, DB/Redis แยกของ qa
- e2e 21/21: `core-104-add-to-cart-return` (3), `core-24-pdp-quantity` (3), `sfui-16-select` (7), `fs-33-pdp-regular-price` (8 — เช็กไม่ชน FS-33); test สำรวจของ qa 11/11 (ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-243 | 172a: ไม่ login เลือก variant L + จำนวน 3 → เพิ่ม → login → กลับ PDP เดิม (URL ตรงตัว) จำนวน 3, `v_id` ตรง, `cart-added-notice` แสดง, ตะกร้า 3 ชิ้น (1280) | pass | e1-1280-back-on-pdp.png |
| AC-243 | 172a: แบบเดียวกันที่ 375 | pass | e1-375-back-on-pdp.png |
| AC-243 | 172a: สมัครสมาชิกแทน login → จำนวน 3 + notice + ตะกร้า 3 | pass | e4-register-qty3.png |
| AC-243 | 172b: reload → 1; เปิดสินค้าอื่นแล้วกลับ → 1; เกิน 30 นาที (`at` −31 นาที) → 1 แต่ notice + ตะกร้า 3 คงเดิม; 29 นาที → 3 | pass | e3-expired-qty1.png |
| AC-243 | e2e core-104 (ก) `data-value` "2" → reload "1", core-24, sfui-16 (รวม no-JS = 1) | pass | Playwright 21/21 |

## Edge case (นอก spec)
| กรณี | ผล |
|------|----|
| sessionStorage มีแค่ `pdp_quantity_memo` = {productId, variantId, quantity, at} ไม่มีอีเมล ไม่มี cookie ใหม่ memo ถูกลบหลังอ่าน | pass |
| ไปหน้า login แล้วเปิดสินค้าอื่นก่อน login → memo ถูกลบ กลับ PDP เดิม = 1 | pass |
| ปิด storage (getter `window.sessionStorage` throw) → เพิ่ม/login/กลับได้ ไม่มี pageerror จำนวน 1 ตะกร้า 3 | pass |
| `setItem` throw (quota/private) → ไม่พัง จำนวน 1 | pass |
| ค่าแปลก: 0, 99, 11, -1, 2.5, "3", null, `at` อนาคต/ไม่มี/string, JSON เสีย, array, สินค้าอื่น, variant อื่น → 1 และ memo ถูกลบ; control 4/10 → ใช้ค่านั้น | pass |
| login อยู่แล้วดับเบิลคลิกเพิ่ม (จำนวน 2) → ตะกร้า 2 ไม่เพิ่มซ้ำ memo ถูกลบ จำนวนคง 2 | pass |
| flash PDP (สิทธิ์ 1 ชิ้น/คน) ไม่ login เลือก 3 → login → จำนวน 3 ปุ่มกดได้ แสดง `flash-customer-limit-reached` + ราคาปกติ (FS-33 กฎ 38b) ไม่มี pageerror | pass (e8-flash-qty3.png) |

## หมายเหตุ
- ไม่ได้ทดสอบมือกรณี "JWT ใช้ไม่ได้" ของ 172a (redirect ไปหน้า login แบบเดียวกับ guest — CORE-102 ครอบแล้ว)
- ภาพ 375 เป็น full-page จึงเห็นแถบล่างของมือถือ (sticky) ซ้อนกลางภาพ — ผลของการถ่ายแบบ full-page

## Defects
ไม่พบ

## Screenshot
`e1-1280-back-on-pdp.png`, `e1-375-back-on-pdp.png`, `e3-expired-qty1.png`, `e4-register-qty3.png`, `e8-flash-qty3.png` — ไม่มีอีเมล/ข้อมูลลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #727
