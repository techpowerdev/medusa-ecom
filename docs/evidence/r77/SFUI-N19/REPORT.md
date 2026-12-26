# QA SFUI-N19 (#1136) — footer ชื่อ collection คำเดียวยาว

ทดสอบบน prod build (`next build` + `next start`) ของ #1137 head `b83a4f3e` (footer เหมือน #1136 `ec20d71d` ทุกบรรทัด) เทียบ develop `3069c404`; backend `medusa start`

| AC | Result | Evidence |
|----|--------|----------|
| AC-687 | pass | sfui-n19-footer-320.png, sfui-n19-footer-390.png, sfui-n19-footer-1280.png |

## ผลวัดจริง (4 collection ชื่อคำเดียว 34 ตัว)
| viewport | PR scrollWidth | develop scrollWidth |
|---|---|---|
| 320 | 320 (ขอบขวาลิงก์ 290) | 504 (ล้น) |
| 390 | 390 (ขอบขวาลิงก์ 365) | 557 (ล้น) |
| 1280 | 1280 | 1280 แต่ลิงก์กว้าง 262px ทับคอลัมน์ข้างๆ (PR ตัดเป็น 2 บรรทัด กว้าง 158px) |

- e2e ของ PR `e2e/sfui-n19-footer-long-collection.spec.ts`: pass
- ชื่อสั้น: ตำแหน่ง ขนาด font-size/line-height/weight ของทุกลิงก์ใน footer และความสูง footer เท่า develop ทุกจุดที่ 320/390/1280
- 34 ตัวที่ 1280: ลิงก์อื่นมี x/w/h/ฟอนต์เท่า develop (ต่างแค่ y ที่เลื่อนลงตามบรรทัดที่เพิ่ม)

## Negative/edge
- ชื่อคำเดียว 100 ตัว: PR ไม่ล้นทั้งที่ 320/390/1280 (develop ล้นแม้ที่ 1280: scrollWidth 1294)
- ข้อสังเกต: ที่ 320 ชื่อ 34 ตัวถูกตัดเป็น 6 บรรทัดในคอลัมน์ 48px — ตรงกฎ 132 แต่อ่านแน่น

HTML report + trace (เฉพาะ test ที่ล้ม): CI artifact `e2e-evidence-<i>`
