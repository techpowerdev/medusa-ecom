# QA GB-N36 — ฟอร์มสร้างแคมเปญล้าง error กฎ 72 ทั้งชุด + ถ้อยคำ exceeds/เกิน (spec 04 กฎ 91) · PR #1151

| AC | Result | Evidence |
|----|--------|----------|
| AC-709 | pass | unit `group-buy-form.unit.spec.ts` ผ่าน |
| AC-710 | pass | ac710-submitted-errors-en-1280.png, ac710-edited-cleared-en-1280.png · e2e GB-N36 ผ่าน |
| AC-711 | pass | ac711-errors-th-1280.png · unit `i18n-group-buy.unit.spec.ts` ผ่าน |

## Negative/edge (QA, lng=en และ th)
- ขัด 2 ข้อ (people 6 > max people 5, > max total 4) → แก้ max people → error 3 ช่องหายทันที → submit เหลือข้อ max total 4 — pass
- เปลี่ยน target_type ล้าง error ของชุด; units 11 > 2 × 5 (3 ช่อง) แก้ max units แล้วหายหมด — pass
- dblclick submit → POST 1 ครั้ง แคมเปญเดียวใน DB — pass
- ฟอร์มแก้แคมเปญ: ไม่มีใน admin (มีแค่ฟอร์มสร้าง)
- ข้อสังเกต: helper `fillDatePicker` ใช้ได้เฉพาะ lng=en (th เป็น 24 ชม./พ.ศ.) — follow-up
