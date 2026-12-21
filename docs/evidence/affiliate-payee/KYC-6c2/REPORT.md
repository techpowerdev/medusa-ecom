# QA KYC-6c2 — PR #931 (spec 13 AC-428 ข้อ guard + ส่วนเพิ่ม 6c2, คำตัดสินข้อ 22)

ตรวจที่ head be7561f3 บน prod build (backend + storefront) · LINE/Xendit mock · ข้อมูลสังเคราะห์ · e2e `kyc-6c-payee-profile` 4/4 + QA spec 9/9 + e2e ที่เข้า portal อีก 13 ไฟล์ 63/63

| AC | Result | Evidence |
|----|--------|----------|
| AC-428 guard: affiliate ไม่มี profile เปิด `/th/affiliate`, `/programs`, `/earnings`, `/payouts` → `/th/affiliate/profile?payee=required` + `affiliate-payee-required` (ข้อความไทยตรง `PAYEE_REQUIRED_MESSAGE`); กดแถบนำทางทั้ง 4 ปุ่มจากหน้าโปรไฟล์ก็ยังถูกกัน; `/affiliate/terms` เปิดได้ (ข้อยกเว้น) | pass | qa-guard-required-375.png, e2e `kyc-6c-payee-profile` + QA spec (375/1280) |
| AC-428 guard: กรอกครบ + ข้อตกลงแล้วแต่ยังไม่มีเอกสาร → ยังถูกกันทุกหน้า (ทั้งเปิดตรงและกดแถบนำทาง) | pass | e2e `kyc-6c-payee-profile` step guard + QA spec |
| AC-428 guard: อัปเอกสารครบสองใบ → เปิดได้ทั้ง 4 หน้าทั้งที่ยัง `pending_review` (ยืนยันผ่าน admin API); `?payee=required` เมื่อข้อมูลครบแล้วไม่แสดง notice | pass | qa-payouts-open-pending.png |
| ข้อ 22: ช่องเบอร์โทรในหน้าสมัคร, LINE complete (mock) และโปรไฟล์ ไม่มี +66 (ไม่มี InputGroup, prefix, placeholder หรือค่าในช่อง) | pass | qa-register-phone-375.png, qa-line-phone-375.png, QA spec |
| ข้อ 22: หน้าโปรไฟล์แสดง `0812345678` ขณะที่ admin API (`GET /admin/affiliate/affiliates/:id/payee`) เก็บ `+66812345678` | pass | e2e `kyc-6c-payee-profile` + QA spec |
| ข้อ 22: กรอก `089-876-5432` → เก็บ `+66898765432` แสดง `0898765432`; กรอก `+66812345678` → เก็บ `+66812345678` แสดง `0812345678`; หน้าสมัคร `081-234-5678` → `+66812345678`; LINE `+66898765432` → `+66898765432` | pass | QA spec |
| ข้อ 22: เบอร์ผิดรูป `12345` / `+6608123456` / `0012345678` → error ไทยใต้ช่อง และค่าใน DB ไม่เปลี่ยน | pass | qa-profile-phone-invalid.png |
| การ์ดถอน: profile ยังไม่ verified → `affiliate-withdraw-payee-link` ไป `/th/affiliate/profile` | pass | e2e `kyc-6c-payee-profile` |
| viewport 375/1280: หน้าโปรไฟล์ (guard), หน้าสมัคร และ LINE complete ไม่มี scroll แนวนอน; ข้อความไทย | pass | QA spec |
| ทุกไฟล์ e2e ที่เข้า portal ผ่าน | pass บางส่วนในเครื่อง (13 ไฟล์ 63/63) — ไฟล์ admin/sfui ที่เหลือยืนยันด้วย CI | e2e-evidence-<i> |

## Negative / edge
- ไม่มี session เปิด `/th/affiliate`, `/programs`, `/earnings`, `/payouts`, `/profile` → 307 ไป `/th/affiliate/login`; `/terms` → 200
- `?payee=required` ขณะ `payee_complete=true` → ไม่มี notice
- ผู้ใช้กรอกเบอร์ที่มี +66 เองในช่องได้ และระบบ normalize ถูกต้อง (ไม่มี +66 ซ้อน)

## ข้อสังเกต (ไม่ใช่ defect)
1. `qa-line-phone-375.png` เป็นภาพตอนผู้ใช้พิมพ์ `+66898765432` เองเพื่อทดสอบ normalize — ช่องไม่ได้แสดง +66 เป็นค่าเริ่มต้นหรือ prefix
2. หน้าการจ่ายเงินของ affiliate ที่ยัง `pending_review` ไม่มีการ์ดถอนเพราะยังไม่ได้ตั้ง `withdrawal_fee` (ตาม spec 12)
