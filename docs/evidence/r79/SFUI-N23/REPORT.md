# QA SFUI-N23 — ลำดับปุ่มค่า option บน PDP (PR #1169, head 5ee1083f — ตรวจบน head ของ #1170)

| AC | Result | Evidence |
|----|--------|----------|
| AC-744 | pass | unit 10 เคส รวม 5 เคสข้อความ (S/M/L/XL, ไทย, ผสม, rank บางค่า) |
| AC-745 | pass | unit + ac745-group-options-390.png |
| AC-746 | pass | ac746-natural-390.png · e2e ที่ 390 และ 1280 ผ่าน |
| AC-747 | pass | ac747-ranked-1280.png · เรียง 2000, 1000, 500 |

## Negative/edge (นอก spec)

| กรณี | Result | Evidence |
|------|--------|----------|
| ข้อความไม่มี rank (S/M/L, ไทย, ผสม) | pass | edge-text-api-order-1280.png · แสดงตามลำดับที่ API คืนทุกเคส (390/1280) |
| เลขไทย ๑๐/๕/๒ ชิ้น | pass | เรียงเป็น ๒, ๕, ๑๐ |
| S/M/L ตั้ง rank S=0, M=1, L=2 | pass | edge-sml-rank-1280.png · ได้ S, M, L |
| ตัวเลข 1000/2000/500 | pass | ได้ 500, 1000, 2000 |

ข้อสังเกต: Medusa 2.23.1 คืนค่าข้อความเรียงตามตัวอักษร (seed t-shirt ได้ L, M, S) → แอดมินตั้ง rank ถ้าต้องการลำดับไซซ์ (SFUI-N26 ตั้ง ranks ใน seed)
