# QA GB-N29 — ข้อความ 409 แสดงที่เดียว (spec 04 กฎ 83, AC-677–678) · PR #1134
ตรวจที่ #1134 head a0df5b91 prod build เทียบ develop 3069c404

| AC | Result | Evidence |
|----|--------|----------|
| AC-677 | pass | unit ของ PR (`GB-N29-tests.txt`) |
| AC-678 | pass | n29-after-409-1280.png, n29-after-409-320.png, n29-after-refresh-1280.png — e2e `group-buy-join` เคส 409 ผ่าน; QA ที่ 320/390/1280 เปิดหน้าค้าง คนอื่นเข้าร่วมจนเต็ม แล้วกด join → `group-join-error` "กลุ่มนี้เต็มแล้ว" ปรากฏ 1 ครั้ง, `group-join-unavailable`=0; หลัง refresh `data-reason=full` ยัง 1 ครั้ง ไม่หาย ไม่ล้นแนวนอน |

ก่อนแก้ (develop): dev-n29-after-409-1280.png — ข้อความขึ้น 2 ครั้ง
Edge: dblclick ปุ่ม join ได้ membership เดียว
CI artifact: `e2e-evidence-<i>`
