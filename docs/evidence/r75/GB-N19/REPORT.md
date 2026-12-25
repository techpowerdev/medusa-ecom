# QA — GB-N19 (PR #1101) ฟอร์มสร้างแคมเปญ: error ใต้ช่องเมื่อเป้าไม่มีทางครบ

Spec: `docs/spec/04-group-buying.md` กฎ 71a, 72 · AC-613
ทดสอบบน production build (`NODE_ENV=production` build + `medusa start`) ของ head b0c4d584 เทียบกับ develop c69abe50

| AC | Result | Evidence |
|----|--------|----------|
| AC-613 | pass | after-campaign-form-1280.png, after-campaign-form-390.png, after-campaign-form-th-1280.png · e2e `group-buy-admin-form.spec.ts` ผ่าน 10/10 |

ก่อนแก้ (develop): people 6 / max people per group 5 → ส่ง POST ได้ 400 แสดงเป็น toast ไม่มี error ใต้ช่อง — before-campaign-form-1280.png, before-campaign-form-390.png

## negative/edge case (QA เพิ่ม)
| กรณี | ผล |
|------|----|
| กฎ 71a ข้อ 1 (people > max people), ข้อ 2 (people/orders > max total), ข้อ 3 (units > upp × P ทั้ง P = people และ P = total), ข้อ 4 (orders > people × upp) → error ใต้ช่องที่ถูกเท่านั้น ไม่มี toast POST 0 | pass |
| ขัดสองข้อพร้อมกัน → ช่อง target แสดงทั้งสองข้อความ ช่องเพดานแสดงเฉพาะข้อของตัวเอง | pass |
| แก้ค่า หรือล้างช่องเพดาน (= ไม่จำกัด) แล้วบันทึกได้ POST 1 ครั้ง 200 | pass |
| ค่าที่ขอบพอดีตั้งแต่แรก (units 10 = 2 × 5) บันทึกได้ | pass |
| dblclick ค่าที่ถูก → POST 1 ครั้ง สร้าง 1 แคมเปญ / dblclick ค่าที่ขัด → POST 0 | pass |
| lng=th (after-campaign-form-th-1280.png) → ข้อความไทยตาม key `form.errors.targetUnreachable` + `form.fieldNames.*` เช่น "ไม่มีทางครบเป้า: เป้าหมาย 11 > จำนวนคนสูงสุดต่อกลุ่ม 5 × จำนวนชิ้นสูงสุดต่อคน 2" | pass |
| 390px → หน้าไม่เลื่อนแนวนอน ข้อความ error ตัดบรรทัดอยู่ในจอ (ตารางเลือกสินค้าเลื่อนภายในตัวเองซึ่งเป็นของเดิมจาก Medusa) | pass |

Defect: ไม่พบ
CI artifact: `e2e-evidence-<i>` ของ PR #1101 (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
