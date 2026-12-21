# QA KYC-7b2 — PR #930 (spec 13 AC-429)

ทดสอบบน prod build (backend `NODE_ENV=production` + storefront `next start`) · Xendit/LINE mock · ข้อมูลสังเคราะห์ · e2e `kyc-7b2-admin-verify.spec.ts` 3/3 + spec สำรวจของ qa 6/6

| AC | Result | Evidence |
|----|--------|----------|
| AC-429 drawer มีปุ่ม Verify/Reject; Verify → prompt ยืนยัน → Verified; ดับเบิลคลิกได้ POST ครั้งเดียว | pass | ac429-01-verify-prompt.png, ac429-02-verified.png; e2e `AC-429: Verify …` |
| AC-429 Reject: เหตุผลว่างหรือมีแต่ช่องว่าง → error, เกิน 500 ตัว → error (ไม่มี request ทั้งสองกรณี) → Rejected + เหตุผล; คลิกซ้อนได้ POST ครั้งเดียว | pass | ac429-04-reject-error-th.png; e2e `AC-429: Reject …` + QA E2 |
| AC-429 affiliate แก้ข้อมูลระหว่างเปิด drawer → Verify ได้ 409 → toast i18n (ไม่ใช่ข้อความดิบ) → drawer โหลดใหม่ (ยัง Pending review เบอร์ใหม่) แล้ว Verify ผ่าน | pass | ac429-03-conflict-toast.png; e2e `AC-429: affiliate แก้ …` |
| AC-429 ตารางมีป้าย Pending review และป้ายหายหลัง Verify | pass | e2e `AC-429: Verify …`; QA T1 (`lng=th` = "รอตรวจ") |
| AC-429 portal แสดง "ตรวจแล้ว" / "ไม่ผ่าน" + เหตุผล | pass | ac429-05-portal-rejected.png; e2e สอง test แรก |
| AC-429 i18n `lng=th`: ปุ่ม, prompt, error ทั้งสองแบบ, สถานะ, toast เป็นไทย | pass | ac429-04-reject-error-th.png; QA T1 |

## Negative/edge (QA สำรวจ)
- Escape ที่ prompt ของ Verify: prompt ปิด, drawer ยังเปิดอยู่, ไม่มี POST
- ระหว่างส่ง Verify (หน่วง 3 วิ) กด Escape สองครั้ง, คลิกนอก drawer และกด Verify ซ้ำ: drawer ไม่ปิด, ปุ่ม disable, POST 1 ครั้ง, จบที่ Verified
- ระหว่างส่ง Reject กด Escape: prompt และ drawer ไม่ปิด, ปุ่มยืนยัน disable, POST 1 ครั้ง
- เหตุผลยาว 500 ตัวพอดีแต่มีช่องว่างหน้า/หลัง: ผ่าน และเก็บค่าที่ trim แล้ว 500 ตัว
- profile ขาดเอกสาร: Verify disable, Reject ใช้ได้ และเรียก API verify ตรง → 400 `invalid_data`
- ยิง verify พร้อมกันสองครั้ง → 200 + 409; replay ด้วย `updated_at` เก่า → 409
- Verified → Reject → Rejected → affiliate แก้ข้อมูล → `pending_review` และเหตุผลถูกล้าง; portal เปลี่ยนเป็น "รอตรวจ"
- Reject ตอนที่ affiliate แก้ระหว่างเปิด drawer → toast 409 i18n, prompt ปิด, drawer โหลดเบอร์ใหม่

## ข้อสังเกต (ไม่ใช่ defect)
- O1: affiliate ที่ profile ยังขาดเอกสารก็ขึ้นป้าย "Pending review" ในตาราง (สถานะเริ่มต้น `pending_review` ตามกฎ 20) แต่แอดมินยังตรวจไม่ได้ (Verify disable) — ให้ planner ตัดสินว่าป้ายควรขึ้นเฉพาะ profile ที่ข้อมูลครบหรือไม่
- O2: `lng=th` ปุ่ม Verify ใน footer กับปุ่มยืนยันใน prompt ใช้คำเดียวกัน "ยืนยัน" และปุ่ม Reject ใช้ "ไม่ผ่าน" ซ้ำกับชื่อสถานะ (nit)
