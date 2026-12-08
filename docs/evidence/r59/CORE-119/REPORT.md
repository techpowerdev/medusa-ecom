# QA — CORE-119 (PR #779) ราคาหลักแสนใน `/cart` ช่วง 1024–1279 ไม่ล้น

Spec: `docs/spec/01-core-medusa.md` กฎข้อ 180 / AC-304 · prod build PR head `a4d5f668` เทียบ develop `dcd4ef6c` (storefront ของ develop build แยก สลับ server ที่ :8301 ให้ test ชุดเดียวกันวัดทั้งสองฝั่ง)
หา element ด้วย `data-testid` · regression core-115, core-19c, core-42, core-44, core-47 ผ่าน 14/14

**ผล: AC-304 ผ่าน** · มี defect นอก AC 1 ข้อ (D-1) ความรุนแรงต่ำ → follow-up

| AC / เคส | ผล | หลักฐาน |
|----|--------|----------|
| AC-304 1024×768: ราคา ฿999,999.99 + t-shirt 2 รายการ + `CART_EDIT_PAID_MESSAGE` → scrollWidth ≤ clientWidth (576/576), ราคาอยู่ในตาราง (600 ≤ 600), กล่องปุ่มลบ+จำนวน 192px | ผ่าน | qa-01-pr-1024-price-999999-error.png |
| AC-304 1280×720: กล่อง 256px, ตาราง 832/832 | ผ่าน | qa-03-pr-1280-price-999999-error.png |
| AC-304 บน develop ที่ 1024: 609 > 576 ราคาล้น 32.5px | ยืนยัน red | qa-04-develop-1024-overflow.png |
| AC-293 เดิม 1280/1024/375 | ผ่าน | spec เดียวกัน |
| ขอบช่วง 1023/1024/1100/1279/1280/1440: ตารางไม่ล้น กล่อง 100%/192/192/192/256/256 ตามกฎ 180 | ผ่าน | qa-02-pr-1279-price-999999-error.png |
| 320/375 (การ์ด): ไม่ล้น เท่า develop ทุกค่า | ผ่าน | ผลวัด |
| ไม่มี error ที่ 1024/1279/1280: กล่อง 112px (core-42) | ผ่าน | ผลวัด |
| ราคาหลักล้าน ฿9,999,999.99, ชื่อยาว ~100 ตัว, จำนวน 100, ราคาขีดฆ่า price list sale ที่ 1024/1279: ไม่ล้น (develop ล้น 33–44px) | ผ่าน | ผลวัด |
| error ของการเปลี่ยนจำนวน (`product-error-message`) ข้อความยาวสุด ที่ 1024/1279: ไม่ล้น เท่า develop | ผ่าน | ผลวัด |
| flash split (×1 แฟลช / ×1 ปกติ, ฿999,999.99) ไม่มี error ที่ 1024/1100/1279 | ผ่าน | ผลวัด |
| flash split + error ปุ่มลบ ที่ 1024 | **ไม่ผ่าน (D-1)** | qa-05-pr-1024-flash-split-overflow.png |
| computed style PR เทียบ develop ที่ 320/375/1023/1280/1440 (มี/ไม่มี error) | ไม่ต่าง (ต่างแค่สี hover จากเมาส์ค้าง) | ผลวัด |

## Defect
- **D-1 (ต่ำ — follow-up)** flash split ราคา ฿999,999.99 (`per_customer_limit: 1`, ลด 20%) จำนวน 2 + t-shirt 2 รายการ + error ปุ่มลบ (`CART_EDIT_PAID_MESSAGE`) ที่ 1024×768 → scrollWidth 595–603/576 ล้น 19–27px (ตัวที่ล้น "฿799,999.99 × 1" ซึ่งเป็น `whitespace-nowrap`) เฉพาะช่วง ~1024–1059; หน้าไม่ scroll แนวนอน · develop ล้น 91px → PR ดีขึ้นแต่ยังไม่หมด

## ข้อสังเกต
- ที่ 1024–1279 `CART_EDIT_PAID_MESSAGE` ตัด 3 บรรทัด (develop 2) ข้อความสั้นตัด 2 บรรทัด — อยู่ในเกณฑ์ AC-100 (≤ 2 ใช้กับข้อความสั้น)
- ที่ 320 ข้อความยาวตัด 5 บรรทัด เท่า develop (ไม่ได้มาจาก PR นี้)
- screenshot ไม่มีอีเมล/secret
