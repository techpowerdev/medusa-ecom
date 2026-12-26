# QA GB-N32 — แถบความคืบหน้าของกลุ่มใช้ Progress ของ shadcn (spec 04 กฎ 88) · PR #1149

| AC | Result | Evidence |
|----|--------|----------|
| AC-701 | pass | sfui-7-ui-pristine (sha256) + sfui-15-select unit ผ่าน |
| AC-702 | pass | unit `src/gb-n32-group-progress.test.tsx` ผ่าน |
| AC-703 | pass | ac703-group-page-progress-390.png, ac703-group-list-progress-1280.png, ac703-group-page-full-390.png · e2e 390/1280 ผ่าน |

## Negative/edge (QA)
- PR เทียบ develop (2/5 และกลุ่มว่าง 0/5, /g/ + หน้ารายการ, 390/1280): aria/สูง/กว้าง/radius/สีพื้น/สีที่เติม/ส่วนที่เห็น เท่ากันทุกค่า ต่างแค่ data-slot — pass
- หน้าไม่ล้นแนวนอนทั้ง 390/1280 — pass · regression gb-n23/gb-n26/group-buy-group-page/sfui-5e ผ่าน
