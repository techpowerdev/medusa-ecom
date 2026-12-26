# QA GB-N33 (#1140) — สร้างทีมโดยไม่ login แล้วกลับหน้าที่กด

ทดสอบบน prod build head `b4b9b4d1` (ฐานเทียบ develop `3069c404`)

| AC | Result | Evidence |
|----|--------|----------|
| AC-691 | pass | unit `src/gb-n33-create-team-login-return.test.tsx` + gb-n14/n23/n24/n25 รวม 27/27 |
| AC-692 | pass | e2e `e2e/core-30-login-return.spec.ts` 4/4 (หน้าแรก → `/th`, หน้ารายการกลุ่ม → `/th/group-buy/<id>`), gb-n33-list-after-login.png |

- ฐาน develop: กดสร้างทีมจากหน้ารายการกลุ่มได้ `return_to=/th` (บั๊กมีจริงก่อนแก้)
- QA: `/th/group-buy/<id>?utm_source=qa` → สร้างทีม → `return_to=/th/group-buy/<id>` (ไม่มี query) → login → กลับหน้ารายการ ปุ่มยังกดได้ ไม่สร้างทีมให้เอง

## Negative/edge
- ไม่ login แล้ว dblclick ปุ่มสร้างทีม: server action 1 ครั้ง ไปหน้า login หน้าเดียว
- regression: login แล้วกดสร้างทีม → ไปหน้าทีมใหม่ และจำนวนทีมเพิ่ม 1

HTML report + trace (เฉพาะ test ที่ล้ม): CI artifact `e2e-evidence-<i>`
