# QA SFUI-26h — ฟอร์มขอคืนสินค้าใช้ react-hook-form + zod (PR #739)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57 (กฎ 94 แถว 26h, 101, 102b/e)
- ทดสอบที่ `da7dc018` บน production build (`next build` + `medusa build`) ที่ 1280 และ 375 เทียบ develop `43b2a7b2`
- e2e: 8 spec 23 test ผ่าน; unit (vitest) 4 ไฟล์ 20 test ผ่าน

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-268 (1) | มี JS: ทุกแถวจำนวน 0 แล้วส่ง → `return-error` = `กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น` ไม่มี request `next-action` | pass | 01-ac268-no-item-client-1280.png, `sfui-26-feature-field-errors` (JS on) |
| AC-268 (1) | ปิด JS: server ตอบข้อความเดียวกัน, HTML ไม่มี `novalidate` | pass | 02-ac268-no-item-nojs-375.png, `sfui-26-feature-field-errors` (JS off) |
| AC-268 (3) | e2e เดิมส่วนคืนสินค้าผ่านโดยไม่แก้: `core-20d-return-window` (3), `core-71-return-contact-store` (2), `sfui-25b-manual-findings` (1) | pass | Playwright 23/23 |
| AC-263 | e2e เดิมที่อ้างฟอร์มคืนสินค้าผ่านโดยไม่แก้: `sfui-12c-feature-forms` (5), `sfui-16-select` (7), `core-20-return-request`, `core-20c-return-window` (2); DOM/computed style เท่า develop | pass | 05-ac263-form-375.png, Playwright 23/23 |

## Edge case
- ไม่เลือกสินค้า (1280/375): error ไทยใน `return-error` (`role=alert`) ไม่ยิง action; เลือก 1 แล้ว error หาย; กลับเป็น 0 แล้วส่งใหม่ error กลับมา ไม่สร้าง return
- กดยืนยันรัว 3 ครั้ง: server action 1 ครั้ง สร้าง return 1 รายการ แล้วแสดง `order-return-success` (03-return-success-once-1280.png)
- แก้ค่าใน select ซ่อนเป็น 99: server ปฏิเสธ `return-error` "ส่งคำขอคืนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" ไม่สร้าง return ค่าที่เลือกยังอยู่ เปลี่ยนค่าแล้ว error หาย (04-edge-overqty-server-error-1280.png)
- ปิด JS (1280/375): ส่งได้ ได้ error จาก server ไม่มี `novalidate` ไม่มีช่องใด `aria-invalid`
- screen reader: `label[for]` ผูกกับ trigger ของช่องจำนวนและเหตุผล; ไม่มี `aria-describedby` ชี้ id ที่ไม่มี; error ระดับฟอร์มไม่ทำให้ช่องใด `aria-invalid` (กฎ 102b)
- เทียบ develop: computed style 30 element ตรงกันทั้ง 1280/375; HTML ต่างแค่ `novalidate` หลัง hydrate (กฎ 100), id ของ server action และจำนวน `<option>` (ข้อมูล return reason)

## ข้อสังเกต (ไม่ใช่ defect)
1. ฟอร์มนี้ไม่มี error รายช่อง (กฎ 94 แถว 26h) และ select เลือกได้เฉพาะค่าถูกต้อง — หลัง error ระดับฟอร์ม focus อยู่ที่ `return-submit-button`
2. ปิด JS ลูกค้าเปลี่ยนจำนวนไม่ได้ (Radix Select ต้องใช้ JS) จึงขอคืนสำเร็จแบบไม่มี JS ไม่ได้ — เหมือน develop

## Defects
ไม่พบ

## Screenshot
`01-ac268-no-item-client-1280.png`, `02-ac268-no-item-nojs-375.png`, `03-return-success-once-1280.png`, `04-edge-overqty-server-error-1280.png`, `05-ac263-form-375.png` (≤ 52KB ไม่มีอีเมล/ข้อมูลลูกค้า)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #739
