# qa FS-37 (#678 ผ่าน stack #679) — ข้อความราคาปกติตามสต็อก, notice พร้อมเพย์ FLASH_*, ป้ายแถวแยกไม่ตัดบรรทัด, สีข้อความสถานะ PDP (spec 03 กฎข้อ 42, AC-44)
ทดสอบที่ 21773b04 (prod build, ลูกค้า login, 1280 + 390/375); report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-44 (a)(d) สต็อกมี + ใช้สิทธิ์ครบ → `flash-customer-limit-reached` "คุณใช้สิทธิ์ราคาแฟลชเซลครบแล้ว สั่งซื้อได้ในราคาปกติ" สี muted (computed = `text-muted-foreground`, ≠ `text-destructive`) ปุ่มกดได้ | pass | 01-pdp-limit-used-stock-left-390.png |
| AC-44 (a)(d) cap ครบ + สต็อกมี → `flash-sold-out` "สิทธิ์ราคาพิเศษหมดแล้ว สั่งซื้อได้ในราคาปกติ" สี muted ปุ่มกดได้ | pass | ผล e2e (fs-37 (d) + qa "AC-44 PDP สต็อกมี") |
| AC-44 (a) สต็อกหมด (ใช้สิทธิ์ครบ / cap ครบ) → ไม่มีคำว่า "ราคาปกติ" ใน main, "สินค้าหมด" + ปุ่ม disabled | pass | 02-pdp-limit-used-stock-out-390.png |
| AC-44 (c) ป้าย "ราคาแฟลชเซล"/"ราคาปกติ" หนึ่งบรรทัด — dropdown ตะกร้า 1280 | pass | 03-dropdown-label-one-line-1280.png |
| AC-44 (c) รายละเอียดคำสั่งซื้อ 390/375 หนึ่งบรรทัด, scrollWidth ≤ ความกว้างจอ | pass | 04-order-details-label-one-line-390.png |
| AC-44 (c) /th/cart และ checkout 390/375 หนึ่งบรรทัด (นับจาก Range) ไม่มี horizontal scroll | pass | 05-checkout-split-375.png |
| AC-44 (b) notice พร้อมเพย์เหตุ FLASH_* = `PROMPTPAY_FLASH_REFUNDED_NOTICE` (ประโยคท้ายเดียวกับบัตร ไม่มี "ปรับตะกร้า") | pass (mock) | ผล e2e pay-11 (route mock placeOrder 409 FLASH_SOLD_OUT) |

e2e `fs-37-flash-text-fixes.spec.ts` ผ่าน 6/6 และ `pay-11-promptpay-refund-reason.spec.ts` ผ่าน 2/2; Vitest ของ fs-37, fs-38 และ promptpay-finish ผ่าน 47/47; `sfui-21-consistency.unit` ผ่าน 18/18
regression ผ่าน: flash-sale-fs13/14/15/16/19, flash-sale-storefront, fs-21/22/23/24/28/33/34/35, core-26/27/72, pay-9/15, sfui-21d/21e/24a/24c (ผ่าน 71 ข้าม 1 คือ pay-19 เพราะไม่มี secret อีเมลคืนเงินพร้อมเพย์ในเครื่อง)

## Negative / edge
| กรณี | ผล |
|------|----|
| แคมเปญจบแล้ว (ลูกค้าเคยใช้สิทธิ์ครบ) → PDP ไม่มี `flash-customer-limit-reached`/`flash-sold-out` ปุ่มกดได้ | pass |
| ชื่อสินค้ายาว (มีช่องว่าง) ที่ checkout 375/390 → คอลัมน์ราคาอยู่ในจอ (ขอบขวา 351/366 = ขอบ container) | pass |

## ข้อสังเกต
- การคืนเงินพร้อมเพย์จริงทำในเครื่องไม่ได้ (บัญชี Stripe test ส่งอีเมลขอบัญชีได้เฉพาะอีเมลบัญชี และในเครื่องไม่มี secret) → AC-44 (b) ยืนยันด้วย e2e ที่ mock (pay-11) ส่วนของจริงคือ pay-19 บน CI
- O-1 (เป็นมาก่อน ไม่ใช่ defect ของ AC นี้): ชื่อสินค้ายาวต่อเนื่องไม่มีช่องว่าง (~27 อักษร) ใน `items-table` ของ checkout ที่ 375/390 ดันคอลัมน์ราคาออกไปที่ x=420 (container `overflow-x-auto` สิ้นสุดที่ 351/366) ต้องเลื่อนในตารางจึงจะเห็นราคา ถอด `whitespace-nowrap` แล้วยังเป็นเหมือนเดิม (419) และ /th/cart ไม่เป็น — ชื่อจริงที่มีช่องว่างไม่เป็น (nit/backlog)
- screenshot ของ dropdown จับตอน animation เปิดยังไม่จบ (สีจาง) แต่ป้ายอ่านได้และอยู่บรรทัดเดียว
