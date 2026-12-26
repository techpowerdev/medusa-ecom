# QA GB-N28 — ซ่อนลิงก์แชร์เมื่อเข้าร่วมไม่ได้ (spec 04 กฎ 82, AC-675–676) · PR #1133
ตรวจที่ #1134 head a0df5b91 prod build เทียบ develop 3069c404

| AC | Result | Evidence |
|----|--------|----------|
| AC-675 | pass | unit ของ PR (`GB-N28-tests.txt`) |
| AC-676 | pass | n28-joinable-share-visible-1280.png, n28-full-1280.png, n28-sold_out-320.png, n28-not_started-1280.png — e2e gb-n26/gb-n27 + regression 4 ไฟล์ผ่าน; QA ที่ 320/1280: เต็ม/สิทธิ์หมด/ครบเป้า/แคมเปญจบ/สมาชิกของกลุ่มเต็ม → ไม่มี `group-share-link`/`group-share-copy`; กลุ่มที่ยังเข้าร่วมได้และแคมเปญยังไม่เริ่ม → มี href `/th/g/<token>` |

ก่อนแก้ (develop): dev-n28-full-1280.png — กลุ่มเต็มและสิทธิ์หมดยังแสดงลิงก์แชร์
หมายเหตุ: target_reached ที่กลุ่มยัง open และสินค้าไม่ขายใน region พิสูจน์ด้วย unit (กลุ่ม pool ครบเป้าเปลี่ยนเป็น succeeded ทันที)
CI artifact: `e2e-evidence-<i>`
