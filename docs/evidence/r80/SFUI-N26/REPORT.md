# QA SFUI-N26 — hygiene ลำดับค่า option (PR #1173, head 2261d240)

| AC | Result | Evidence |
|----|--------|----------|
| AC-752 | pass | unit sfui-n26 + n23 17/17; PDP ค่า 1.5/1/1.25 → 1, 1.25, 1.5 และ ๑๐/๒/๑ → ๑, ๒, ๑๐ (390/1280) · ac752-decimal-390.png, ac752-thai-digits-1280.png |
| AC-753 | pass | e2e sfui-n24-thai-option-id.spec.ts ผ่าน 390/1280 (toBeChecked + toHaveValue); ไม่มี `border-primary` ในไฟล์ |
| AC-754 | pass | query DB หลัง seed: t-shirt S=0, M=1, L=2 · sweatshirt M=0, L=1 (option `is_exclusive`) · integration seed.spec รอ CI |
| AC-755 | pass | e2e sfui-n26-seed-option-order.spec.ts ผ่าน 390/1280; กดแต่ละไซซ์ได้ v_id/ราคาตรงกับ store API · ac755-t-shirt-390.png, ac755-sweatshirt-1280.png |

## Negative/edge (นอก spec)

| กรณี | ผล |
|------|----|
| ข้อความไม่มี rank (ใหญ่/เล็ก/กลาง) | แสดงตามลำดับ API (กลาง, เล็ก, ใหญ่) · edge-text-no-rank-1280.png |
| เลขไทยปนอารบิก + หน่วย (10 ชิ้น/๒ ชิ้น/1.5 ชิ้น) | 1.5 ชิ้น, ๒ ชิ้น, 10 ชิ้น; เลือกแล้ว variant/ราคาถูก |
| ตัวคั่นหลักพัน (2,000/500/1,000) | 1,000, 2,000, 500 — ข้อจำกัดตามกฎ 138a |
| รัน seed ซ้ำ | จำนวนสินค้า/ค่า option เท่าเดิม rank ไม่เปลี่ยน |
| แก้ rank แล้วรัน seed ซ้ำ | seed ไม่ทับค่า rank ที่แก้ |
