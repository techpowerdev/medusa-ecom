# QA LINE-N12 — กู้สมัคร affiliate ด้วย LINE แล้วอัปเอกสารที่เลือกไว้ต่อ (spec 11 กฎ 27, AC-459)

PR #957 · head `3a5e9692` · base `feature/xendit-payout` · qa 2026-12-22
สภาพแวดล้อม: build แบบ prod (backend `NODE_ENV=production` build + `medusa start`, storefront `next build` + `next start`),
verify ของ LINE จำลอง (`tools/line-mock`), Xendit จำลอง (`tools/xendit-mock`), DB/Redis แยกของ qa

| AC | Result | Evidence |
|----|--------|----------|
| AC-459 (1) Vitest `line-n10-portal-recover.test.ts` | pass | 38/38 passed |
| AC-459 (2) e2e `line-n10-portal-otp-recover.spec.ts` (375 + 1280) | pass | 4/4 passed · ac459-portal-375.png · ac459-portal-1280.png · ac459-admin-documents.png |
| AC-459 (3) e2e เดิม `line-8a-portal`, `line-n11-complete-layout`, `kyc-6c-payee-profile` | pass | 22/22 passed |

## สิ่งที่ตรวจ
- เอาโค้ด `affiliate-portal.ts` ของ base มา build แล้วรัน spec (2) ล้มทั้ง 2 เคส (`affiliate-payee-required`, `/th/affiliate/profile?payee=required`) → test จับ regression ได้จริง
- ขั้น OTP (กฎ 25a) ยังทำงานเหมือนเดิม: ยืนยัน OTP ซ้ำหลัง response หายได้ฟอร์มสมัคร ไม่มี error
- มุมผู้ใช้ 375/1280: หลังกดสมัครซ้ำ ผู้ใช้ถึง `/th/affiliate` (หน้าแรก portal) เห็นชื่อใน header ไม่ต้องเลือกไฟล์ใหม่ ไม่มี cookie `_line_affiliate_pending`
- แอดมิน: drawer "Payee profile" มีบัตรประชาชนและหน้าสมุดบัญชี (ปุ่ม Open + วันที่อัป) แถว missing เหลือแค่ "Admin verification"

## Negative / edge case
| กรณี | ผล |
|------|----|
| ดับเบิลคลิกปุ่มสมัครหลัง response หาย | อัปเอกสาร 2 ครั้ง (ไม่ซ้ำ), affiliate 1 รายการ, ถึง portal — pass |
| กดซ้ำด้วยรหัสแนะนำต่างจากที่สมัครไปแล้ว | กู้เป็น affiliate เดิม (รหัสเดิม) ไม่สร้างรหัสใหม่ — pass |
| pending cookie หายก่อนกดสมัคร | `/th/affiliate/login?line_error=expired` + `affiliate-line-login-error` ไม่มี session — pass |
| อัปเอกสารใบที่สองตอบ 500 | `/th/affiliate/profile?documents=retry` + `affiliate-payee-document-retry` — pass |

## Defect
ไม่พบ

ข้อสังเกต: ตอนกู้ ช่องผู้รับเงินที่กรอกในการกดครั้งที่สองไม่ถูกส่งซ้ำ ระบบใช้ข้อมูลจากรอบแรกที่สมัครสำเร็จแล้ว (ตรงกับกฎ 27 ซึ่งอัปเฉพาะเอกสาร)

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #957
