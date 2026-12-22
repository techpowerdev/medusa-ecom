# QA SFUI-N1 — PR #984 (spec 09 กฎ 115, AC-487–489)
ข้อมูลสังเคราะห์ · prod build (backend + storefront) · viewport 375 และ 1280 · รอบแรก head 1ae4e9d2 (พบ D1/D2) → รอบสอง head 1c9f1f47 (แก้แล้ว)

| AC | Result | Evidence |
|----|--------|----------|
| AC-487 | pass | ac487-add-loading-reduce-375.png — ariaSnapshot ของ add-product-button/save-button ระหว่างโหลด = `button "กำลังดำเนินการ..." [disabled]` ไม่มี status; spinner ในปุ่มลบ (/cart ไอคอน, dropdown, address-delete-button) aria-hidden — ชื่อปุ่มเดิมไม่มี "กำลังโหลด"; animation `spin` → `none` เมื่อ reduce motion; ขนาดปุ่มเท่าเดิม |
| AC-488 | pass | ac488-cart-delete-1280.png, ac488-dropdown-deleting-reduce-1280.png — /cart อ่าน `ลบ <ชื่อสินค้า> ออกจากตะกร้า` ทุกแถว (375/1280) ไม่ซ้ำกัน; dropdown (1280) อ่าน `ลบ <ชื่อสินค้า> ออกจากตะกร้า` โดยข้อความที่เห็น "ลบ" เป็นต้นวลี |
| AC-489 | pass | ac489-profile-billing-375.png — city = address-level2, postal = postal-code ในฟอร์มเพิ่ม/แก้ที่อยู่และโปรไฟล์; ไม่มี `locality` |

ผลที่รัน (--workers=1, head 1c9f1f47): e2e core-19c-delete-button-error + sfui-20-address 15 passed · static sfui-26-forms 22 passed · vitest button + delete-button-label 14 passed
CI artifact: e2e-evidence-<i> (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)

## Defect รอบแรก → สถานะ
- D1 (แก้แล้ว): ปุ่ม "ลบ" ใน cart dropdown อ่านแค่ "ลบ" ไม่มีชื่อสินค้า → ตอนนี้ aria-label `ลบ <ชื่อสินค้า> ออกจากตะกร้า`
- D2 (แก้แล้ว): ระหว่างลบใน dropdown ชื่อปุ่ม = "กำลังโหลด ลบ" + status ซ้อน → ตอนนี้ spinner aria-hidden ทั้งปุ่มไอคอน/มีข้อความ และ address-delete-button (ชื่อ "ลบ")

## ข้อสังเกต (นอก scope กฎ 115d)
- ที่อยู่ใบเสร็จในโปรไฟล์ไม่มี autocomplete ที่ชื่อ/นามสกุล/บริษัท/จังหวัด (checkout มี)
- browser autofill จริงทดสอบใน Chromium headless ไม่ได้ ตรวจได้เฉพาะ attribute
- cart dropdown แสดงเฉพาะ ≥ small (hover) — ตรวจ dropdown ที่ 1280 เท่านั้น
- ปุ่ม "ลบ" ใน dropdown วัดได้ 61x34 ตอนเพิ่งเปิด และ 65x36 ตอนกำลังลบ (diff เพิ่มแค่ aria-* — น่าจะเป็นจังหวะวัดระหว่าง dropdown กำลังเปิด)

## Negative/edge
- กดบันทึกที่อยู่ซ้ำระหว่างโหลด → ที่อยู่ 1 แถว · ปุ่มเพิ่มลงตะกร้า/ปุ่มลบ disabled ระหว่างโหลด · ลบแล้ว server action ตอบ 500 → error ไทย spinner หาย แถวยังอยู่ (AC-100 เดิม)
