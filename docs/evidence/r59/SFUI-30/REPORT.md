# QA — SFUI-30 (PR #783) ทุกที่อยู่ในบัญชีต้องมีเบอร์

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 114 / AC-301–302 · คำตัดสิน owner Q-R57-C2 = ค · prod build commit `308452d0` · Playwright 1.64.1 chromium

**ผล: ผ่านทุก AC ไม่พบ defect**

| AC / เคส | ผล | หลักฐาน |
|----|----|----|
| AC-301 (1)–(4) unit | ผ่าน (ผลของ builder) | `docs/evidence/r59/SFUI-30-tests.txt` |
| AC-302 (1) สมุดที่อยู่: เพิ่ม/แก้โดยไม่มีเบอร์ → error | ผ่าน | q1-add-address-phone-required-1280.png, q1-add-address-phone-required-375.png |
| AC-302 (2) โปรไฟล์ `billing-phone-input` | ผ่าน | q1-profile-billing-phone-375.png |
| AC-302 (3) checkout: shipping ไม่มีเบอร์ไม่ผ่าน, billing ไม่มีเบอร์ไป delivery ได้ | ผ่าน | q4-checkout-legacy-address-needs-phone.png |
| AC-302 (4) e2e เดิมที่ PR แก้ + spec ที่อ้างหน้าที่แตะ (17 ไฟล์) | ผ่าน 81/81 | log regression |
| เบอร์ช่องว่าง/zero-width/BOM ในสมุดที่อยู่และโปรไฟล์ ที่ 375/1280 → error ไม่ส่ง action ไม่ล้นจอ | ผ่าน | Q1 |
| ที่อยู่เดิมไม่มีเบอร์ (สร้างผ่าน Store API) แก้เฉพาะเขต → ติดเบอร์; `" 0812345678 "` บันทึกเป็น `0812345678` | ผ่าน | Q1 |
| ดับเบิลคลิกบันทึก → แถวเดียว | ผ่าน | Q2 |
| ยิง server action add/update/setAddresses ตรงด้วยเบอร์ช่องว่าง → ปฏิเสธทั้งสาม; billing เบอร์ว่างผ่าน | ผ่าน | Q3 |
| checkout เลือกที่อยู่เดิมไม่มีเบอร์จาก dropdown → ต้องกรอกเบอร์ก่อน | ผ่าน | q4-checkout-legacy-address-needs-phone.png |
| สั่งซื้อจนจบ (manual, billing ไม่มีเบอร์): `order.shipping_address.phone` = 0812345678, `billing_address.phone` ว่าง | ผ่าน | Q4 |
| ปิด JS: เบอร์ว่างถูก native `required` กัน; เบอร์ช่องว่าง server ปฏิเสธ render `shipping-phone-input-error` | ผ่าน | Q5 |
| digital-only ไม่บังคับเบอร์ (`ev-7c-digital-only-checkout`) | ผ่าน | regression |
| group buy เลือกที่อยู่มีเบอร์ (`group-buy-join`) | ผ่าน | regression |

## ข้อสังเกต (ไม่ใช่ defect)
- Store API ของ Medusa `POST /store/customers/me/addresses` ยังรับที่อยู่ไม่มีเบอร์ (นอก scope ตามคำตัดสิน) — UI บังคับเติมทั้งตอนแก้และใน checkout
- Medusa สร้าง cart ที่มี `shipping_address` เปล่า (มีแค่ `country_code`) — test ที่ตรวจ "ยังไม่ได้ที่อยู่" ต้องดู `address_1`
- `cartBillingAddressSchema` ไม่ trim เอง แต่ `addressFrom` ตัดด้วย `trimInvisible` ก่อนส่ง
- screenshot mask ช่องอีเมล ไม่มีข้อมูลลับ
