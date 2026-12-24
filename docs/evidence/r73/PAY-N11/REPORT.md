# QA PAY-N11 — PR #1071
spec: `docs/spec/06-payments-stripe.md` กฎข้อ 50 / AC-577–578 · qa รอบแรกที่ head `edc9b07a`; D1 แก้ที่ head `becaaad9` (re-review APPROVE)

| AC | Result | Evidence |
|----|--------|----------|
| AC-577 | pass | unit ในเครื่อง 135/135 (pay-n11 19 test (1)–(6)+(a), pay-38c, pay-n2, pay-29 ×2, checkout-affiliate-coverage) + CI lint-typecheck run 51655452391 `✓ pay-n11… (19 tests)`; a11y: `aria-live="polite"`, ข้อความตรงกฎ 50d, QR ไม่อยู่ใน DOM |
| AC-578 | pass | CI run 51655452391 shard 5: `✓ e2e/pay-n11-promptpay-paid-notice.spec.ts:58:7 (AC-578) (14.8s)`, flaky 0; pay-n11-01-qr-shown.png → pay-n11-03-confirmed-redirect.png (URL confirmed + order 1 รายการ assert ใน test) |

แหล่งภาพ: HTML report ของ artifact `e2e-evidence-5` (run 51655452391) crop ขอบบนออก (อีเมล/ที่อยู่ลูกค้าทดสอบ)
ข้อจำกัด: เครื่อง qa ไม่มี Stripe key — AC-578 อ้างผล CI; ไม่มีภาพ 390px; ภาพ 03 เป็น skeleton ตอนเปลี่ยนหน้า

## negative/edge (unit)
- retrieve reject / `requires_action` → QR อยู่ต่อ ไม่ placeOrder: pass
- retrieve ค้าง → tick ถัดไปไม่ยิงซ้ำ; resolve หลัง secret เปลี่ยน → ทิ้ง: pass
- poll `paid` ขณะ placeOrder ค้าง → แสดงสถานะรอ order ก่อน: pass
- 5 tick → อ่าน PI 5 ครั้งพอดี, ตรวจสต็อก 1 ครั้ง: pass

## D1 (แก้แล้วใน PR นี้)
- รอบแรก: placeOrder ทางสำรองได้ `CART_COMPLETION_IN_PROGRESS`/network → กล่อง error สีแดง "ได้รับชำระเงินแล้ว ระบบกำลังสร้างคำสั่งซื้อของคุณ…" ซ้อนใต้ข้อความใหม่ (เห็นใน e2e AC-578 ของ CI)
- แก้ที่ `becaaad9`: ไม่ตั้ง error ในสองกรณีนี้ (poll ต่อ, เพดาน → `promptpay-order-delayed`); unit ใหม่ 2 เคสล้มบน head เดิม ผ่านบน head ใหม่; e2e AC-578 assert ว่าไม่มี `promptpay-payment-error-message` ใน `promptpay-awaiting-order` (ผลจริงตาม CI ของ head ใหม่)
