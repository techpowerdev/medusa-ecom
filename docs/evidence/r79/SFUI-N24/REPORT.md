# QA SFUI-N24 — ปุ่ม option ค่าไทยยาวเท่ากัน id ซ้ำ (PR #1170, head e2eb4ea8)

| AC | Result | Evidence |
|----|--------|----------|
| AC-748 | pass | unit: id ไม่ซ้ำ, label ชี้ radio ของค่าตัวเอง, คลิก "ฟ้า" ได้ "ฟ้า" |
| AC-749 | pass | unit: OptionSelect สองชุดที่ name เดียวกัน id ทั้ง 4 ตัวไม่ซ้ำ |
| AC-750 | pass | ac750-thai-value-1280.png · e2e ที่ 390 และ 1280 ผ่าน |

## Negative/edge (นอก spec)

| กรณี | Result | Evidence |
|------|--------|----------|
| แถบมือถือ 390 | pass | edge-mobile-sheet-blue-390.png · id ของ PDP กับ sheet ไม่ซ้ำกัน, v_id และราคา (111/222) ถูก |
| ฟอร์ม /g/ 390/1280 | pass | edge-group-form-390.png · เลือกฟ้าได้ ฿222 และแดงได้ ฿111 |
| สี×ขนาด เป็นไทยทั้งคู่ | pass | edge-two-thai-options-1280.png · id 4 ตัวไม่ซ้ำ, variant และราคา 101/102/201/202 ถูกทุกชุด |
| คีย์บอร์ด | pass | edge-keyboard-blue-1280.png · Tab เข้าที่ radio ที่ถูกเลือก, ลูกศรเปลี่ยนค่า และ v_id/ราคาตามทัน |
| กดสลับรัว 4 ครั้ง / เปิดด้วย `?v_id=` ของฟ้า | pass | ได้ฟ้า ฿222 |
