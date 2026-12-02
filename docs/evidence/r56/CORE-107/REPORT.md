# QA — CORE-107 (PR #720) อีเมลยาวไม่ล้น / ไม่ตัดกลางโดเมน

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 168, AC-238
- ตรวจที่ `8c1549f1` บน production build (`medusa start` NODE_ENV=production + `next build/start`), manual payment, DB/Redis แยกของ qa

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-238 | (ก) order-completed ที่ 390/375: ข้อมูลติดต่อไม่ทับวิธีจัดส่ง, `scrollWidth` ≤ viewport, `order-email` อยู่ใน container | pass | `e2e/core-107-long-email.spec.ts`, 01-order-confirmed-390.png |
| AC-238 | (ก) รายละเอียด order ใน account (375/390/768/1280) | pass | spec + test สำรวจ, ac238a-account-order-longdomain-768.png |
| AC-238 | (ข) checkout review ที่ 1024: "example.com" บรรทัดเดียว, `textContent` ตรงอีเมลเดิม (ส่วนก่อน @ 50–70 ตัว) | pass | `e2e/core-107-long-email.spec.ts`, 02-checkout-review-1024.png |
| AC-238 | (ข) เพิ่มเติม: review ที่ 1280 + โดเมนยาว | pass | ac238b-review-longdomain-1280.png |
| AC-238 | อีเมลสั้นปกติแสดงเหมือนเดิม | pass | ac238a-order-confirmed-short-1280.png |
| regression | `thai-ui-checkout`, `thai-ui-cart-order` | pass | 3/3 |

## Edge case (4 อีเมล × order-confirmed/account-order ที่ 375/390/768/1280 + review ที่ 1024/1280 = 40 จุดวัด)
- อีเมล: ไม่มีจุดขีด 70 ตัว · มีจุดขีด 69 ตัว · โดเมนยาว `…@averyveryverylongsubdomain.example.co.th` 62 ตัว · สั้น 20 ตัว (สร้างเองทั้งหมด)
- ทุกจุด: `scrollWidth` ≤ viewport, คอลัมน์ไม่ทับ (overlap 0), ไม่มีบรรทัดล้น container, `textContent` ตรงอีเมลเดิม
- คัดลอกตรงตัว: `selection.toString()` และ clipboard จริง เท่ากับอีเมลเดิม (`shipping-contact-email`, `order-email`)
- "example.com" บรรทัดเดียวทุกหน้า/ทุกความกว้าง
- โดเมนยาวที่ 1024 (คอลัมน์ 131px): "averyveryverylongsubdomain" กว้างกว่าคอลัมน์ → ตัดกลางคำ (fallback ที่ spec อนุญาต) ไม่ล้น; ที่ 1280 แสดง `…@` / `averyveryverylongsubdomain` / `.example.co.th`
- อีเมลสั้นที่ review 1024 แสดง 2 บรรทัด — develop ก็ 2 บรรทัดแต่ตัดเป็น "…@example.c / om"; PR ตัดหลัง "@" เก็บ "example.com" ทั้งก้อน (ดีขึ้น)
- ส่วนก่อน "@" ยังตัดกลางตัวเลขได้ — spec คุมเฉพาะโดเมน
- ไม่ได้ทดสอบใน browser: `billing-contact-summary` (เฉพาะ cart digital-only) — มี unit `core-107-email-text.test.tsx`

## ข้อสังเกต (มีอยู่เดิม)
- กล่อง `edit-address-button` เลยขอบขวา `addresses-section` 16px ที่ 1024 (ไม่ถูกตัด, `scrollWidth` = viewport)

## Defects
ไม่พบ

## Screenshot
`01-order-confirmed-390.png`, `02-checkout-review-1024.png` (builder); `ac238a-account-order-longdomain-768.png`, `ac238b-review-longdomain-1280.png`, `ac238a-order-confirmed-short-1280.png` (qa) — อีเมลทดสอบที่สร้างเอง

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #720
