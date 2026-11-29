# QA — ADM-51 icon sidebar ของ admin (PR #646)

Spec: `docs/spec/08-admin-ui-medusa-components.md` "Follow-up รอบ 51 ชุด B" กฎ 55 · commit ที่ตรวจ `311337bb`
สภาพแวดล้อม: backend prod build (`NODE_ENV=production pnpm --filter backend build`, `assert-absent "Development Mode"` ผ่าน แล้ว `medusa start` จาก `.medusa/server`) · DB แยกของ qa · Chromium 1280×900 · ล็อกภาษาด้วย cookie/localStorage `lng` (`ADMIN_UI_OPTIONS` / `ADMIN_UI_OPTIONS_TH`)

| AC | Result | Evidence |
|----|--------|----------|
| AC-56 (static): icon ของ 3 route = `Gift`/`Link`/`UserGroup`, ไม่ซ้ำกันเอง, ไม่ซ้ำเมนูหลัก, ไม่มี `fill="#` นอก `clipPath` | pass | `src/admin/__tests__/medusa-ui.unit.spec.ts` ผ่านครบ 6 test ของ AC-56 |
| AC-2 เดิม (route มี icon จาก `@medusajs/icons`) | pass | test ของ AC-2 ในไฟล์เดียวกันผ่าน |
| AC-56 (qa): sidebar ที่ 1280 `lng=en`: icon ของ E-vouchers/Affiliate/Group buying ไม่ซ้ำกันเอง (เทียบ markup ของ svg) และไม่ซ้ำ Orders/Products/Inventory/Customers/Promotions/Price Lists | pass | 01-sidebar-icons-1280-en.png |
| AC-56 (qa): sidebar ที่ 1280 `lng=th`: เงื่อนไขเดียวกัน และ label เป็นอักษรไทย (บัตรกำนัล/แอฟฟิลิเอต/ซื้อกลุ่ม) | pass | 02-sidebar-icons-1280-th.png |
| ไม่มีสีส้ม fill: computed `fill`/`stroke` ของทุก path นอก `clipPath` = สีข้อความของเมนู `rgb(82, 82, 91)` หรือ `none` ไม่มี `rgb(249, 115, 22)` และไม่มี attribute `fill="#…"` ทั้ง en และ th | pass | ผลรัน e2e ของ qa |

## regression
- `e2e/admin-i18n-{affiliate,common,evoucher,group-buy}.spec.ts` (th และ en) บน backend prod: 8 passed

## Negative / edge
- icon ของ 3 route เป็น stroke `currentColor` แบบเดียวกับ Inventory/Customers/Price Lists จึงเปลี่ยนสีตามสถานะของเมนูเหมือนเมนูหลัก ไม่มีสีคงที่
- ข้อสังเกต (ไม่ใช่ defect): Medusa แสดง icon ของ extension route ในกรอบเล็ก (style ของ dashboard เอง) `UserGroup` (คน 3 คน) ต่างจาก `Users` ของลูกค้า (คน 2 คน) เมื่อมองที่ขนาดจริง

## Screenshots
- 01-sidebar-icons-1280-en.png — sidebar ที่ 1280 `lng=en`
- 02-sidebar-icons-1280-th.png — sidebar ที่ 1280 `lng=th`

Playwright report และ trace ฉบับเต็มอยู่ใน CI artifact ของ PR #646 (14 วัน)
