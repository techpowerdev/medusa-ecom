# QA CORE-N41 — โค้ดที่ผูกกับ context ของตะกร้าไม่เป็นโค้ดสาธารณะ (spec 01 กฎ 223, AC-684–686)
PR #1141 head ac8e835a (stack #1130 + #1131) prod build เทียบ develop 3069c404 — Playwright spec ของ qa ในเครื่อง (ไม่ commit)
PR: 3/3 ผ่าน · develop: 3/3 ล้มตามคาด (ไม่มี hint, รายการสาธารณะคืนโค้ด context ครบ 7 ตัว)

| AC | Result | Evidence |
|----|--------|----------|
| AC-684 | pass (unit + ผลใน e2e) | `docs/evidence/r76/CORE-N41-tests.txt` (unit 139 ผ่าน); hint/i18n ตรวจด้วยข้อ AC-686 |
| AC-685 | pass | 03-cart-dialog-context-codes-hidden.png, 04-promo-link-context-code-applied.png |
| AC-686 | pass | 01-admin-th-region-rule-hint-disabled.png, 02-admin-en-usd-toast-400.png |

## รายละเอียด
- AC-686 (admin lng=th, `loginAdmin`): rule `region.id` / `shipping_address.country_code` / `sales_channel_id` → hint ไทย + สวิตช์ disabled (1280 และ 390); `POST /admin/promotions` พร้อมธง + rule `sales_channel_id` ได้ 400 `context_specific` และไม่สร้าง promotion
- AC-686 (admin lng=en): rule region → hint อังกฤษ + disabled; fixed USD ในร้าน THB → กดเปิด → toast 400 สองภาษา สวิตช์กลับเป็นปิด ธงยังเป็น null; โค้ด % ปกติและ fixed thb เปิดได้
- AC-685 (ลูกค้า): ตั้งธงตรงใน DB ให้โค้ด context เพื่อจำลองข้อมูลเก่า → `GET /store/promotion-codes` และ `discount-dialog` ที่ /th/cart เหลือแค่โค้ดปกติ (develop แสดงครบ); พิมพ์เองใช้ได้; ลิงก์ `/th/promo/<CTRY>?to=/cart` ใส่ให้เอง; USD ในตะกร้า THB ได้ promotion-error ไทย

## Negative/edge
| กรณี | ผล |
|------|----|
| ดับเบิลคลิกสวิตช์ของโค้ด USD | pass — ธงไม่ถูกตั้ง |
| fixed `THB` ตัวใหญ่ เปิดธง | 200 (ข้อสังเกต review: Medusa เทียบสกุลเงินแบบ ===) |
| percentage + currency USD เปิดธง | pass — 400 `context_specific` |
| โค้ดเปิดธงแล้วเปลี่ยน currency เป็น usd ใน body | pass — 400 |
| เปิดธงก่อนแล้วเพิ่ม rule ผ่าน `rules/batch` | pass — route สาธารณะกรองทิ้ง |
| ปิดธงของโค้ด context ที่ค้างธงเก่า | pass — 200 |

ไม่พบ defect
