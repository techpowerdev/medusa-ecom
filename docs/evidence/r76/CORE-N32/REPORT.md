# CORE-N32 — การ์ดโค้ดส่วนลดสาธารณะใน /cart และ checkout (QA)

PR #1103 · spec 01 "Follow-up r76" กฎ 213–214 · AC-645–647
ตรวจบน prod build ของ head `f4198353` เทียบ develop `98c1c584` (base ของ PR) ด้วยลูกค้าที่ login แล้ว (stack ในเครื่อง, Stripe ไม่ได้ใช้)

| AC | Result | Evidence |
|----|--------|----------|
| AC-645 | pass | unit `src/core-n32-public-promo-terms.test.ts` (รวมกับไฟล์ AC-647 ได้ 18/18) |
| AC-646 | pass | e2e `e2e/core-n32-public-promo-list.spec.ts` ผ่าน 1/1; 02-after-cart-public-promo-390.png, 03-after-cart-applied-error-390.png, 04-after-checkout-public-promo-390.png, 05-after-cart-public-promo-320.png |
| AC-647 | pass | unit `src/core-n32-public-promo-list.test.ts` + guard `src/lib/data/catalog-revalidate.test.ts` 20/20; ไม่มีโค้ดสาธารณะ → หน้าเหมือน develop (01-before-cart-390.png) |

## ภาพ
- `01-before-cart-390.png`: develop ที่ 390 (ภาพ PR เมื่อไม่มีโค้ดสาธารณะเหมือนกันทุกไบต์ ทั้ง 390 และ 320)
- `02-after-cart-public-promo-390.png`: การ์ด 4 ใบที่แอดมินติ๊ก (ลด ฿50 / ลด 10% + เฉพาะสินค้าที่ร่วมรายการ / ลด 10% / ส่งฟรี)
- `03-after-cart-applied-error-390.png`: ใช้โค้ดแล้ว (แถวโค้ด + ปุ่ม "ใช้แล้ว") และ error ไทยใต้การ์ดที่ใช้ไม่ได้
- `04-after-checkout-public-promo-390.png`: checkout มีรายการการ์ด โค้ดที่ใช้แล้วสองใบแสดงเป็น "ใช้แล้ว"
- `05-after-cart-public-promo-320.png`: 320px ไม่มี scroll แนวนอน

## Negative / edge case (นอก spec — บันทึกผล)
| กรณี | ผล |
|---|---|
| ไม่ติ๊ก / ธงเป็น string `"true"` / campaign หมดอายุ / campaign ยังไม่เริ่ม / โค้ดอัตโนมัติ / fixed USD ในตะกร้า THB | ไม่แสดงการ์ด (pass) |
| ไม่มีโค้ดสาธารณะ | ไม่มี `public-promo-list`; HTML ของส่วนโค้ดส่วนลดและ PNG 390/320 เหมือน develop (pass) |
| คลิก "ใช้โค้ด" 3 ครั้งใน tick เดียว | server action 1 ครั้ง ได้โค้ดเดียว ปุ่มการ์ดอื่น disabled ระหว่างส่ง (pass) |
| ยอดลด | 10% ของ ฿590 = discount_total 59 ตรงกับ `cart-discount` (pass) |
| โค้ดที่ไม่เข้าเงื่อนไขตะกร้า | `PROMOTION_NOT_APPLICABLE` ภาษาไทยใต้การ์ดนั้นใบเดียว โค้ดเดิมยังอยู่ (pass) |
| ใส่โค้ดที่สองซ้อน / ลบแล้วกดใหม่ | โค้ดอยู่ทั้งคู่ / การ์ดกลับเป็น "ใช้โค้ด" แล้วใส่ใหม่ได้ (pass) |
| การ์ดค้างใน cache แต่โค้ดถูกปิดแล้ว | error ไทย ไม่มีส่วนลด (pass, ตรงกับ Non-functional r76 เรื่องความสด) |
| 320 / 390 ที่ `/cart` และ checkout | `scrollWidth ≤ innerWidth` (pass) |
| regression ขณะมีการ์ดแสดง: core-40, core-4j, sfui-26g, sfui-19 | ผ่าน 7 ข้าม 2 (Stripe จริง → CI) |

## ข้อสังเกต (ไม่ใช่ defect)
- หัวข้อ "โค้ดส่วนลดที่ใช้:" กับ "โค้ดส่วนลดที่ใช้ได้" คล้ายกันมาก และหัวข้อใหม่เป็น `h2` ซ้อนใต้ `h2` "สรุปคำสั่งซื้อ" (ควรเป็น `h3`) → backlog
- 10% + ฿50 ได้ยอดลดรวม ฿104 เพราะ Medusa คิด percentage หลังหัก fixed เป็นพฤติกรรมของ Medusa ไม่ใช่ของ PR นี้

CI artifact: `e2e-evidence-<i>` ของ PR #1103 (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
