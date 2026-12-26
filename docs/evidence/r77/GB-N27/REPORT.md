# QA GB-N27 — หน้า `/g/` เมื่อแคมเปญถูกปิดก่อน `ends_at` (spec 04 กฎ 81, AC-672–674) · PR #1132
ตรวจที่ #1134 head a0df5b91 (มีโค้ด #1132+#1133) prod build เทียบ develop 3069c404

| AC | Result | Evidence |
|----|--------|----------|
| AC-672 | pass | integration ของ PR (`GB-N27-tests.txt`) + QA API: ก่อนปิด `campaign.live=true`, หลังตั้ง ended (ends_at ยังไม่ถึง) `live=false`, `group.status=open`, campaign ไม่มี key `status`, ไม่อยู่ใน `campaigns/active` |
| AC-673 | pass | unit ของ PR (`GB-N27-tests.txt`) |
| AC-674 | pass | n27-ended-guest-1280.png, n27-ended-guest-320.png, n27-ended-member-390.png — e2e `gb-n27` (390/1280) + QA ที่ 320/390/1280: `data-status=open`, `data-reason=campaign_ended` ข้อความ "แคมเปญนี้สิ้นสุดแล้ว" ขึ้นครั้งเดียว, ไม่มี join/ลิงก์กลุ่มอื่น/ลิงก์แชร์, ไม่ล้นแนวนอน; สมาชิก (mine) ก็ได้ campaign_ended |

ก่อนแก้ (develop): dev-n27-ended-1280.png — ปุ่ม join ยังขึ้นและมีลิงก์แชร์

Negative: join ผ่าน API ของแคมเปญที่ ended ได้ 400 `not_allowed`
CI artifact: `e2e-evidence-<i>` (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
