# QA — CORE-108 (PR #724) chip "Default option" + ctrl/cmd-click เลขหน้า + vouchers Pagination

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 169, AC-239/240
- production build ที่ `1833f82c` (ก่อน commit `40c0a41d` ที่แก้เฉพาะ e2e/fixture ตาม review — โค้ด `src` เหมือนกัน), 1280 + 375
- unit `core-108-pagination-modifier-click`, `core-108-refinement-chip`, `ev-7e-vouchers-page` 27/27; e2e ของ PR + 15 spec เดิมที่อ้าง testid/หน้าที่แก้ ผ่านทั้งหมด (`evoucher-storefront` AC-36 timeout รอบแรกตอนรันคู่ spec 6 นาที — รันซ้ำผ่าน)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-239 | deep link `Default option:Default option value` → chip "สินค้าที่ไม่มีตัวเลือก" (aria-label "ลบตัวกรอง สินค้าที่ไม่มีตัวเลือก") ไม่มีคำว่า "Default option" | pass | ac239-chip-before-375.png |
| AC-239 | **กดครั้งเดียว** → chip หาย ผลลัพธ์อัปเดต, URL ไม่มี `option_values`, หลัง 1.5 วินาที chip ไม่กลับ — 6 รอบ × 2 viewport (กดหลังโหลด 3 / กดทันทีที่เห็น chip 3) 12/12 | pass | ac239-chip-after-one-click-375.png |
| AC-239 | chip อื่นคงรูปเดิม: `Default option:แดง` → "Default option: แดง", `ขนาด:M` → "ขนาด: M" | pass | log e2e ของ qa |
| AC-240 | /th/store: คลิกธรรมดาเปลี่ยนหน้าในแท็บเดิม; ctrl/cmd, คลิกกลาง, shift เปิดหน้าใหม่ `product[page]=2` หน้าเดิมยังหน้า 1 (aria-current) ทั้ง 1280/375; Enter ไปหน้า 3 ได้ | pass | ac240-store-ctrl-click-original-tab-1280.png |
| AC-240 | /th/account/orders (12 order): คลิกธรรมดา → `?page=2` แท็บเดิม; ctrl/cmd, คลิกกลาง, shift เปิดแท็บใหม่ | pass | log e2e ของ qa |
| AC-240 | /th/account/vouchers (25 ใบ): `data-slot=pagination` aria-label ไทย, href `?page=2`/`?page=1`, ปุ่มก่อน/ถัดไปทำงาน, Tab ถึง `vouchers-next` + Enter ไป `?page=2` (focus ring), ไม่มีปุ่มซ้อนลิงก์, modifier/คลิกกลางเปิดแท็บใหม่, 375 ไม่ล้น | pass | ac240-vouchers-keyboard-focus-1280.png, ac240-vouchers-375-page2.png |

## Edge case (นอก spec)
- double-click chip แรกเมื่อมี 3 chip → ลบ 2 ตัว (chip ถัดไปเลื่อนมาใต้คลิกที่สอง) — พฤติกรรมเดิมก่อน PR ความรุนแรงต่ำ
- vouchers `?page=0`, `-1`, `abc` → หน้า 1 ถูกต้อง
- vouchers `?page=99` → "ยังไม่มีบัตรกำนัล" + "หน้า 99" + ลิงก์ก่อนหน้า `?page=98` (ต่างจาก /account/orders ที่ปัดไปหน้าสุดท้าย AC-167) — พฤติกรรมเดิม EV-7e/CORE-78 ไม่ใช่ regression
- vouchers ที่ 1280 ปุ่มแบ่งหน้าอยู่กลาง (ค่าเริ่มต้น shadcn) ตามกฎ 169c

## Defects
ไม่พบ

## Screenshot
`ac239-chip-before-375.png`, `ac239-chip-after-one-click-375.png`, `ac240-store-ctrl-click-original-tab-1280.png`, `ac240-vouchers-keyboard-focus-1280.png`, `ac240-vouchers-375-page2.png` — ไม่มีข้อมูลลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #724
