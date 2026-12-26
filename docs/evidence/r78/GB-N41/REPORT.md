# QA GB-N41 — ป้ายชนิดกลุ่มบนหน้า /g/ (PR #1165, head 3bf715f6)

| AC | Result | Evidence |
|----|--------|----------|
| AC-736 | pass | unit gb-n26-group-page-edge.test.tsx 43/43 (describe GB-N41 ล้ม 3 เคสเมื่อคืน group-page เป็นของ develop) |
| AC-737 | pass | e2e gb-n41-group-kind.spec.ts 3/3 · live-pool-390.png, live-team-1280.png, ended-team-1280.png |

## Negative/edge (นอก spec)

| กรณี | ผล | Evidence |
|------|----|----------|
| แคมเปญหมดอายุตามเวลา (ends_at ผ่าน) | หน้าสิ้นสุด ไม่มี group-kind (390/1280) | expired-390.png |
| admin ปิดแคมเปญ — กลุ่ม pool และทีม | ไม่มี group-kind | ended-team-1280.png |
| token ไม่มีอยู่จริง | 404 ไม่มี group-kind | — |
| หน้าตาไม่เปลี่ยน | computed 12px/20px/400/muted ตรงกับ class เดิม | live-*.png |
