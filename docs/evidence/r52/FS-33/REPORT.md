# qa FS-33 (#676) — PDP ราคาปกติเมื่อสิทธิ์/cap หมด (spec 03 กฎข้อ 38, AC-40)
ทดสอบที่ 4b2d5c7d (prod build, ลูกค้า login, 1280 + 390/375); report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-40 (a) ใช้สิทธิ์ครบ → ปุ่มกดได้ ราคาปกติไม่ขีดฆ่า + ข้อความ; ซื้อราคาปกติได้ (order ฿1,010) | pass | 01-pdp-limit-used-1280.png, 02-pdp-limit-used-390.png |
| AC-40 (b) cap ครบ + สต็อกมี → "สิทธิ์ราคาพิเศษหมดแล้ว" ปุ่มกดได้; ซื้อราคาปกติได้ (order ฿2,010) | pass | 03-pdp-cap-sold-out-390.png |
| AC-40 (c) S=1 เลือก 3 → flash-qty-split "1 / 2" ปุ่มกดได้; เลือก 1 → ไม่มี | pass | 04-pdp-qty-split-390.png |
| AC-40 (d) ไม่ login → ราคา flash + "จำกัด N ชิ้นต่อคน"; ไม่มี testid เดิมใน src | pass | 05-pdp-guest-flash-1280.png |

e2e `fs-33-pdp-regular-price.spec.ts` 8/8 ผ่าน; regression fs-21, fs-23, flash-sale-fs13/15/16, flash-sale-storefront, sfui-21e ผ่าน

## Negative / edge
- เลือกจำนวนสูงสุด 10 → "ราคาแฟลชเซล 1 ชิ้น อีก 9 ชิ้นคิดราคาปกติ" ปุ่มกดได้ — pass

## ข้อสังเกต
- ข้อความ limit-reached/sold-out เป็นสีแดงแบบ error ทั้งที่ซื้อได้ (nit)
- review #676 พบ blocker หลัง qa รอบนี้: ลูกค้าใช้สิทธิ์ครบแล้วกดเพิ่มราคาปกติ → ข้อความ PDP เปลี่ยนเป็น "อยู่ในตะกร้าแล้ว" — builder แก้ใน commit ถัดไป (ผล re-check ดูใน PR #676)
