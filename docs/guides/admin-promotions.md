# คู่มือ admin: สร้าง promotion ส่วนลดแบบจำนวนเงิน (fixed)

ที่มา: spec 01 กฎข้อ 122 (CORE-64, owner ตัดสิน 2026-11-17 "ให้ลดตามที่ตั้งเป๊ะ") กฎข้อ 198 (CORE-N18, ADR-011 ภาคผนวก r73) และกฎข้อ 205 (CORE-N25) · ใช้กับ Medusa admin (`@medusajs/dashboard` 2.23.1) ที่ `/app/promotions`
ชื่อปุ่ม/ป้ายในคู่มือนี้คงภาษาอังกฤษตามที่หน้า admin แสดงจริง

## ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT
**ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT — ระบบตั้ง Tax inclusive ให้อัตโนมัติ สวิตช์ที่ปิดจะถูกเปิดเมื่อบันทึก**
(backend บังคับให้ส่วนลดแบบจำนวนเงินของสินค้า/คำสั่งซื้อ/Buy X Get Y ใน THB บันทึก Tax Inclusive = True เสมอ ไม่ว่าสวิตช์ "Does promotion include taxes?" จะเปิดหรือปิด)

ราคาสินค้าและค่าส่ง THB ของร้านเป็นราคา**รวม VAT 7% แล้ว** ส่วนลดแบบจำนวนเงิน (fixed) ต้องคิดบนฐานเดียวกัน:

| สวิตช์ "Does promotion include taxes?" | สินค้า ฿1,070 (รวม VAT) + ส่วนลด fixed ฿100 | ลูกค้าเห็นส่วนลด |
|---|---|---|
| **เปิด** (Tax Inclusive = True) | Medusa ลด ฿100 จากราคารวม VAT | **฿100** (ตรงที่ตั้ง) |
| ปิด (ค่าเริ่มต้น, Tax Inclusive = False) | Medusa ลด ฿100 จากราคาก่อน VAT แล้วบวก VAT ของส่วนลดอีก 7% | ~฿107 (เกินที่ตั้ง) |

ฟอร์มสร้างของ admin ตั้งสวิตช์นี้เป็น**ปิด**เป็นค่าเริ่มต้น → ไม่ต้องสนใจสวิตช์ ระบบเปิดให้เองเมื่อบันทึก (ตารางข้างบนแสดงว่าทำไม: ถ้าปิดจะลดเกินที่ตั้ง)

## ขั้นตอนสร้าง (Amount off products / Amount off order)
1. ไปที่ Promotions → Create
2. แท็บ **Type**: เลือก template **"Amount off products"** (ลดต่อชิ้นของสินค้าที่เลือก) หรือ **"Amount off order"** (ลดจากยอดทั้งคำสั่งซื้อ) แล้วกด Continue
3. แท็บ **Details**:
   - Method = Promotion code แล้วกรอก Code
   - Status = **Draft** ไว้ก่อน (ตรวจค่าให้ครบก่อนเปิดใช้)
   - สวิตช์ "Does promotion include taxes?" ปล่อยไว้ได้ — ระบบตั้ง Tax inclusive ให้อัตโนมัติเมื่อบันทึก
   - เลือกสกุลเงิน **"Thai Baht"** (เงื่อนไข Currency Code) และกรอก Promotion Value เป็นจำนวนเงินที่ต้องการลด (เช่น 100)
   - "Amount off products": กำหนด Maximum Quantity และเงื่อนไขสินค้าตามแคมเปญ
4. กด **Continue** ที่แท็บ Details เพื่อไปแท็บ **Campaign** (ค่าเริ่มต้น "Without Campaign") แล้วกด Save

## ตรวจก่อนเปิดใช้
1. เปิดหน้า detail ของ promotion ที่สร้าง → แถว **"Tax Inclusive"** เป็น **True** (ระบบตั้งให้)
2. ถ้าถูกต้อง: เมนู ⋯ → Edit → เปลี่ยน Status เป็น **Active** → Save
3. แนะนำทดลองใส่โค้ดกับตะกร้าทดสอบ: แถว "ส่วนลด" ในตะกร้าต้องเท่าจำนวนที่ตั้งพอดี

## promotion เดิมที่ยังเป็น "Tax Inclusive" = False
promotion แบบจำนวนเงินที่สร้างก่อนกฎนี้ ระบบแก้เป็น True ให้ตอน deploy (migration script `promotion-fixed-tax-inclusive`) ยกเว้นโค้ดของกลุ่ม group buy (`GB-*` — ส่วนลดล็อก)
ถ้ายังเห็น False: เมนู ⋯ → Edit (Edit Promotion Details) → Save (ไม่ต้องแก้อะไร) แล้วตรวจหน้า detail ซ้ำว่าเป็น True
หมายเหตุ: ฟอร์ม Edit แสดงสวิตช์เฉพาะเมื่อ Value Type เป็น **"Fixed amount"** — ถ้าเปลี่ยนเป็น Percentage ระบบจะตั้งกลับเป็นปิดเอง (% ได้ผลเท่ากันทั้งสองค่า)

## ส่วนลดแบบอื่น
- **Percentage off product / Percentage off order**: ไม่ต้องตั้ง (ฟอร์มไม่แสดงสวิตช์) — % ของราคารวม VAT ได้ผลเท่ากันทั้งสองฐาน (สินค้า ฿1,070 ลด 10% = ฿107)
- **Buy X Get Y** แบบจำนวนเงิน: ฟอร์มไม่แสดงสวิตช์ — ระบบตั้ง Tax inclusive ให้อัตโนมัติเช่นกัน
- **Free shipping** (ส่วนลดค่าจัดส่ง): ไม่อยู่ในการตั้งอัตโนมัติ (ฟอร์มไม่แสดงสวิตช์) — ใช้แบบเปอร์เซ็นต์เท่านั้น ดูหัวข้อถัดไป
- **Flash sale** (ADR-003): promotion ของ flash sale สร้างในหน้า Promotions นี้เช่นกัน — แบบจำนวนเงินระบบตั้ง Tax inclusive ให้อัตโนมัติ
- **Group buy**: ระบบสร้าง promotion ให้เองและตั้ง Tax Inclusive = True อัตโนมัติ (spec 04 กฎข้อ 12) — ไม่ต้องทำอะไร; แก้ต้นแบบ `GBT-*` ที่หน้า Promotions ก็ได้ True เช่นกัน

## ส่วนลดค่าส่ง: ใช้แบบเปอร์เซ็นต์เท่านั้น
(CORE-N25 — spec 01 กฎข้อ 205) Medusa 2.23.1 คิดส่วนลดค่าส่งแบบจำนวนเงิน (fixed) จากค่าส่ง**ก่อน VAT** และไม่สนสวิตช์ "Does promotion include taxes?"
→ ค่าส่ง Standard ฿10 (รวม VAT) + ส่วนลด fixed ฿5 ลูกค้าได้ส่วนลด ฿5.35 (เกิน 7%) ไม่ว่าสวิตช์จะเปิดหรือปิด
- ระบบ**ปฏิเสธ**การสร้างส่วนลดค่าส่งแบบจำนวนเงินใน THB และการแก้ที่ทำให้ promotion แบบนี้เป็น **Active** (เปิดใช้งาน หรือแก้ตอนที่ยัง Active) — admin ขึ้นข้อความ
  "ส่วนลดค่าส่งแบบจำนวนเงินคิดภาษีเกิน กรุณาใช้แบบเปอร์เซ็นต์ (100% = ส่งฟรี) / Fixed-amount shipping discounts over-deduct VAT; use a percentage instead (100% = free shipping)"
- ใช้แบบ **Percentage** แทน: 100% = ส่งฟรี, 50% = ลดครึ่งหนึ่งของค่าส่ง (% ของราคารวม VAT ได้ผลตรง)
- promotion ค่าส่งแบบจำนวนเงินที่สร้างไว้ก่อนกฎนี้ ระบบ**ไม่แก้ให้** (เปลี่ยนเป็น % เปลี่ยนความหมายของส่วนลด) — ตอน deploy migration script
  `promotion-fixed-shipping-report` บันทึก warning จำนวนและ id ของ promotion เหล่านี้ใน log ของ backend ให้ ops ตัดสิน:
  1. **ปิดใช้งานก่อน** (หยุดส่วนลดที่หักเกินทันที): เปลี่ยน Status เป็น **Inactive** แล้ว Save — ระบบยอมให้ปิดใช้งาน และแก้ field อื่น
     (ชื่อ วันที่ campaign metadata) ได้ตอนที่ยังปิดอยู่ (spec 01 กฎข้อ 205e)
  2. จะเปิดใช้งานกลับ ต้องเปลี่ยน Value Type เป็น **Percentage** ก่อน (เมนู ⋯ → Edit) — เปิดเป็น Active ทั้งที่ยังเป็นจำนวนเงินจะถูกปฏิเสธด้วยข้อความข้างบน
  3. หรือลบ promotion นั้น

## Flash sale: ตั้งสินค้าเป้าหมายด้วย "in"/"eq" เท่านั้น ถ้าต้องการให้การ์ดหน้าแรกแสดงสินค้า
(FS-42, ADR-041 — spec 03 กฎข้อ 48) การ์ดแคมเปญ flash บนหน้าแรกและหน้า "ดูทั้งหมด" หาสินค้าของแคมเปญจากเงื่อนไขสินค้าเป้าหมาย (target rules)
ของ promotion ที่เป็นส่วนลดสินค้า (Amount/Percentage off product):
- ใช้ได้: operator **in** หรือ **eq** กับ Product, Product category, Product collection, Product type, Product tag
  (รวม `items.product_id`/`items.variant_id` ที่สร้างผ่าน API)
- **ระวัง operator "ne" (Not in)** หรือ operator อื่น: ส่วนลดในตะกร้ายังทำงานตามปกติ แต่ระบบหาสินค้าของ promotion นั้นไม่ได้ →
  การ์ดบนหน้าแรกไม่มีแถวสินค้า และหน้า "ดูทั้งหมด" ไม่แสดงสินค้าจาก promotion นั้น (backend บันทึก warning พร้อม id ของ promotion)
  — ถ้าต้องการ "ทุกอย่างยกเว้น X" ให้ระบุสินค้า/หมวด/คอลเลกชันที่ลดแทน
- promotion ที่ไม่ตั้ง target rule เลย = ลดทุกสินค้า → การ์ดแสดงสินค้าทั้งร้าน (ใหม่ก่อน)
- แก้ promotion แล้ว การ์ดหน้าแรก/หน้า "ดูทั้งหมด" อาจแสดงชุดเดิมได้ไม่เกินประมาณ 90 วินาที (cache แคตตาล็อก — ADR-017)

## แก้ไข order (Edit order) ที่มีส่วนลด flash sale — ตรวจยอดก่อนยืนยัน
(OPS-47, ภาคผนวก ADR-009 ข้อ 3 — owner 2026-12-01) เมื่อแก้ไข order แล้วเปิด **carry over promotions** (คำนวณ promotion ของ order ใหม่):
- order ที่ได้ราคา flash อยู่แล้ว แล้ว**เพิ่มสินค้าของแคมเปญ flash อื่น** → สินค้าที่เพิ่มจะได้ราคา flash ของแคมเปญนั้นด้วย (ต่างจากระบบก่อน Medusa 2.23)
- order ที่ได้ราคา flash แล้วเพิ่มสินค้าเดิม → ได้ราคา flash ทุกชิ้นโดย**ไม่นับจำนวนสูงสุดต่อลูกค้า** (per customer limit) และโควตารวมของแคมเปญ
- order ที่ใช้โค้ดส่วนลด → สินค้าที่เพิ่มไม่ได้ราคา flash (โค้ดชนะ flash ตามกติกาเดิม)

ก่อนกด Confirm ให้ดูยอดใน preview ของการแก้ไข ถ้าส่วนลดไม่ตรงที่ตั้งใจ ให้ปิด carry over promotions หรือแก้รายการก่อนยืนยัน
