# QA FS-N8 — PDP "เหลือ N ชิ้น" ใช้ helper เดียวกับการ์ด (spec 03 กฎ 59, AC-712–713) · PR #1153
prod build ของ #1155 head fb270c26 เทียบ develop 878cc136

| AC | Result | Evidence |
|----|--------|----------|
| AC-712 | pass | unit fs-n8 ผ่าน (ล้มบน develop 2 เคส show_remaining:false) · show_remaining=true: PDP "เหลือ 20 ชิ้น" ตรงกับหน้า "ดูทั้งหมด" · show_remaining=false: ไม่มีข้อความทั้ง PDP/หน้า "ดูทั้งหมด"/การ์ดหน้าแรก · ac712-pdp-remaining.png |
| AC-713 | pass | `fs-n6` AC-663 (5) ผ่าน (ตัวนับ server action นิ่งหลัง poll) · QA ดู PDP ต่อเนื่อง 12 วินาที ตัวเลขคงที่ 20 |

CI artifact: `e2e-evidence-<i>`
