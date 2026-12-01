# QA — CORE-105 (PR #725) ชื่อสินค้ายาวใน checkout + Select จำนวน disabled ระหว่างอัปเดต

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 166, AC-235/236
- production build ที่ `5db22514` (เทียบ baseline develop `c6fd510f`), DB/Redis แยกของ qa
- e2e: `core-105-cart-row-long-title`, `sfui-16-select`, `core-72-cart-count-no-flash` 12/12; regression `core-47`, `core-66`, `core-48` ×2, `core-44` 5/5

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-235 | ชื่อคำเดียว ≥ 60 ตัวใน items-table ทุกขั้น (address/delivery/payment/review) × 375/390/768/1280 ราคาอยู่ในจอและในตาราง ไม่มี scroll แนวนอน | pass | ac235-checkout-review-375.png, ac235-checkout-review-1280-items.png |
| AC-235 | `/cart` (full) และหน้า order ไม่เปลี่ยน | pass | core-47/core-66; td ของ /cart ยังเป็น `break-word` (< small) / `normal` (≥ small) |
| AC-236 | Select disabled + `data-disabled` + spinner ระหว่างรอ แล้วกลับมาใช้ได้ (375/1280) | pass | ac236-cart-375-disabled-updating.png |
| AC-236 | เลือกรัว 4 ครั้ง ค่าสุดท้ายถูก ไม่เด้ง (1→2→3→5→4, backend = 4, nav "ตะกร้า (4)") | pass | log |
| AC-236 | ล้มแล้ว Select กลับมาใช้ได้ + ข้อความไทย (ตัดสาย action / stock ไม่พอ) | pass | ac236-cart-375-action-failed-enabled.png, ac236-cart-375-insufficient-stock-enabled.png |
| AC-236 | ใช้ Select ด้วยคีย์บอร์ด — focus กลับมาที่ trigger หลังอัปเดต | ดู D-1 (แก้ใน PR นี้แล้ว) | unit ของ builder |

ยืนยันบน develop: ราคาอยู่ที่ right = 747 ทั้ง 375/390/768 และ 1587 ที่ 1280 (หลุดจอทุกความกว้าง); ไม่มี disabled ระหว่างอัปเดต

## Edge case
- force-click / Enter / Space ตอน disabled → เมนูไม่เปิด (`aria-expanded=false`)
- ระหว่างรอ trigger แสดงค่าเดิม (controlled ด้วย `item.quantity` ตามกฎ 40b)
- dropdown ตะกร้าใน nav ไม่มี Select จำนวน — ไม่เข้าข่าย AC-236; ตัวเลขใน nav อัปเดตถูก
- ชื่ออังกฤษมีช่องว่างที่ 375: "Ultracomfortable" ตัดกลางคำ เพราะคอลัมน์ชื่อ ~90px แคบกว่าคำ (ไม่ตัด = ราคาหลุดจอแบบ develop) ที่ ≥ 390 ไม่ตัด — คาดไว้
- ชื่อไทยที่ 1280 "ออร์แก|นิก" — ตัวตัดคำของ browser ไม่ใช่ผลของ PR

## Defects
- **D-1 (ปานกลาง, a11y — regression จาก develop) → แก้ใน PR นี้**: เลือกจำนวนด้วยคีย์บอร์ดที่ `/th/cart` (focus `product-select-button` → Enter → ArrowDown → Enter) หลังอัปเดตเสร็จ `document.activeElement` เป็น `BODY` (develop: focus กลับ trigger) — Radix คืน focus ให้ trigger ตอนเมนูปิดแต่ trigger ถูก `disabled` อยู่

## Screenshot
`ac235-checkout-review-375.png`, `ac235-checkout-review-1280-items.png`, `ac236-cart-375-disabled-updating.png`, `ac236-cart-375-action-failed-enabled.png`, `ac236-cart-375-insufficient-stock-enabled.png` — ไม่มีอีเมล/ที่อยู่ลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #725
