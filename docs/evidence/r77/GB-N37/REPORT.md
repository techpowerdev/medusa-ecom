# QA GB-N37 — hygiene การ์ด r74/r75 (spec 04 กฎ 92, AC-716–717) · PR #1155
prod build ของ #1155 head fb270c26 เทียบ develop 878cc136 (ไม่มีภาพ — หน้าตาไม่เปลี่ยน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-716 | pass | unit gb-n12 GB-N37 ผ่าน (ล้มบน develop 1 เคส "ไม่มี div ครอบ") · unit gb-n23 เคส sold_out โหมด pool ผ่าน |
| AC-717 | pass | gb-n12, fs-43, fs-n5, fs-n6, sfui-5b, sfui-6, gb-n25-home-campaigns-layout, gb-n23-group-list ผ่าน · หน้า "ดูทั้งหมด" PR เทียบ develop ที่ 390/1280 ก่อน/หลังสิทธิ์หมด: `data-quota-full`, ขนาดกล่อง, ข้อความ, `div.opacity-50` เท่ากัน ต่างเฉพาะ PR ไม่มี `<div>` เปล่าครอบรูปตอนสิทธิ์ยังไม่หมด |

CI artifact: `e2e-evidence-<i>`
