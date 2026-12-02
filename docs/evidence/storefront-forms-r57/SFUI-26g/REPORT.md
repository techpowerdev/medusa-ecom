# QA SFUI-26g — error ของโค้ดส่วนลดเป็น FieldError ใต้ช่อง (PR #742)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57, AC-267, AC-263
- ทดสอบที่ `7e5ade72` บน production build + Stripe test mode ที่ 1280 และ 375 (cart + checkout)
- e2e: `sfui-26g-discount-field-error` (1), `sfui-21d-alert` (5), `core-4j-checkout-discount-address` (1) — 7/7 ผ่าน

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-267 | โค้ดที่ไม่มีอยู่ → `promotion-error` เป็น FieldError ใต้ `discount-input` ใน Field เดียวกัน ข้อความ = `actionErrorMessage("failed", PROMOTION_FAILED)`, `aria-invalid` + `aria-describedby`, ไม่มี Alert, แก้ค่าแล้ว error หาย, ปุ่ม "ใช้โค้ด" ตรงแนวช่อง (±1px) — cart/checkout × 1280/375 | pass | 01-ac267-checkout-1280-field-error.png |
| AC-267 | โค้ดหมดอายุ → FieldError `PROMOTION_NOT_APPLICABLE` ไม่มีแถวโค้ดเพิ่ม | pass | 02-cart-375-expired-field-error.png |
| AC-263 (บางส่วน) | `sfui-21d-alert`, `core-4j` ผ่าน | pass | ผล e2e |

## Edge case
- โค้ดว่าง/ช่องว่างล้วน: ไม่มี error ไม่มี `aria-invalid` (ช่องไม่บังคับ — CORE-40)
- ปิดช่องขณะมี error: ย้ายเป็น Alert ระดับฟอร์ม (CORE-28); เปิดใหม่กลับเป็น FieldError และมี `promotion-error` ตัวเดียว
- โค้ด 10% กดใช้รัว 3 ครั้ง: server action 1 ครั้ง ส่วนลด ฿59 จาก ฿590, `cart-total` ตรง API (03-cart-375-code-applied.png)
- ลบโค้ดตอน session หมด: Alert "กรุณาเข้าสู่ระบบอีกครั้ง" ระดับฟอร์ม แถวโค้ดยังอยู่ (04-cart-1280-remove-session-alert.png)
- ใช้โค้ดแล้วจ่ายบัตร 4242: order ฿541 (590 + ส่ง 10 − 59), PaymentIntent 54100 THB `succeeded` (05-order-confirmed-discount.png)

## Defects
- **D1 (minor, layout shift) — แก้แล้วที่ `ce4891e5`** (`[&_[data-slot=field-error]]:contain-inline-size` บนคอลัมน์ + e2e "AC-267 (D1)" ล้มก่อนแก้ทั้ง 4 กรณี; หลังแก้ช่อง 182/204px และ x ปุ่มคงเดิม error ตัด 2 บรรทัด): FieldError ยาวขยายคอลัมน์ `flex flex-col gap-1` ที่ไม่มีความกว้าง → ช่องกว้างขึ้นและปุ่มเลื่อน (1280: 182 → 260px; 375 cart 204 → 245px; 375 checkout 204 → 251px)

## ข้อสังเกต (ไม่ใช่ defect ของ PR)
- ช่องถูกล้างหลังส่งทุกครั้งรวมตอน error (พฤติกรรมเดิม)

## Screenshot
`01-ac267-checkout-1280-field-error.png`, `02-cart-375-expired-field-error.png`, `03-cart-375-code-applied.png`, `04-cart-1280-remove-session-alert.png`, `05-order-confirmed-discount.png` (33–64KB ไม่มีอีเมล)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #742
