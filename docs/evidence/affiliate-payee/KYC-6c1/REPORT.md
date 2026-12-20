# QA KYC-6c1 — PR #928 (spec 13 AC-428 ยกเว้นข้อ guard)

ทดสอบบน prod build (backend + storefront) · LINE/Xendit mock · ข้อมูลสังเคราะห์ · e2e `kyc-6c-payee-profile` 4/4 + spec ที่อ้างหน้าที่แก้ 25 ไฟล์ 152/152 (ไม่มี flaky)

| AC | Result | Evidence |
|----|--------|----------|
| AC-428 หน้าโปรไฟล์ 1280/375 ไม่มี scroll แนวนอน | pass | ac428-375-profile.png (scrollWidth ≤ clientWidth ทั้ง 1280 และ 375 รวมตอนมี error และสถานะไม่ผ่าน) |
| AC-428 แก้ข้อมูลแล้วกลับเป็นรอตรวจ / ไม่แก้อะไรแล้วกดบันทึก = ไม่ส่งถึง backend | pass | kyc-6c-payee-profile.spec.ts + spec สำรวจ: "ไม่มีข้อมูลที่เปลี่ยนแปลง" และ `updated_at`/สถานะ verified ไม่เปลี่ยน |
| AC-428 เปลี่ยนธนาคาร (หรือชื่อบัญชี) แต่ไม่กรอกเลขบัญชี → ถูกบังคับกรอก | pass | ac428-bank-number-required.png: ไม่มี server action บันทึก, `bank_code` ยังเป็นค่าเดิม, กรอกเลขแล้วบันทึกได้และกลับเป็นรอตรวจ |
| AC-428 สถานะ รอตรวจ/ตรวจแล้ว/ไม่ผ่าน + เหตุผล + รายการที่ยังขาด | pass | ac428-rejected-reason.png (reject ผ่าน admin API), kyc-6c spec (`affiliate-payee-missing`) |
| AC-428 อัปเอกสารแบบมี JS: GIF / เกิน 10 MB / 0 ไบต์ / ไม่เลือกไฟล์ → error ไทย ไม่มี request; 10 MB พอดีผ่าน | pass | kyc-6c spec + spec สำรวจ: กดสองครั้งติดกันได้ request เดียว, PNG ปลอมถูก backend ปฏิเสธด้วยข้อความไทย |
| AC-428 อัปเอกสารแบบปิด JS (ฟอร์มละไฟล์): อัปได้ และไฟล์ผิดชนิด/เกิน 10 MB/0 ไบต์/ไม่เลือกไฟล์ได้ error ไทย | pass | ac428-nojs-over10mb.png: สถานะยังเป็นตรวจแล้ว ไฟล์เดิมยังอยู่ |
| AC-428 หน้าสมัคร: ปุ่มขึ้น "กำลังอัปโหลดเอกสาร…" (disabled), อัปครบ → เข้า portal, ล้ม → หน้าโปรไฟล์ + `affiliate-payee-document-retry` | pass | ac428-register-uploading.png: ใบที่สองล้ม → retry; อัปซ้ำที่หน้าโปรไฟล์แล้วเข้า programs ได้ |
| AC-428 LINE `/th/affiliate/line/complete` (LINE mock): ปุ่มกำลังอัปโหลด, อัปครบ → portal, อัปล้ม → หน้าโปรไฟล์ + retry | pass | spec สำรวจ QA-5/QA-6 |
| AC-428 การ์ดถอนมี `affiliate-withdraw-payee-link` ไปหน้าโปรไฟล์ | pass | kyc-6c spec |
| AC-428 ข้อความไทย | pass | error/สถานะ/notice ทุกจุดเป็นไทย |
| AC-428 ข้อ guard และข้อ "ทุกไฟล์ e2e ที่เข้า portal ผ่าน" | n/a | อยู่ใน KYC-6c2 |

**Edge case เพิ่มเติม:** กดอัปโหลดซ้ำได้ request เดียว, คำขอถอน `requested` ทำให้บันทึกไม่ได้และขึ้นข้อความ locked ภาษาไทย, PNG ปลอมถูก backend ปฏิเสธ

## Defect / ข้อสังเกต
- D1 (minor UX — follow-up KYC-6c2): หน้าโปรไฟล์แสดงเบอร์โทรเป็น "+66 | +66812345678" ซ้ำกับ prefix ของ `InputGroupText` (`defaultsOf` ใส่ `payee.phone` ที่ normalize แล้ว) — บันทึกโดยไม่แก้ยังได้ "ไม่มีข้อมูลที่เปลี่ยนแปลง" ผลจึงอยู่ที่การแสดงผลเท่านั้น
- O1: ช่องไฟล์ native ของ Chromium แสดง "Choose File / No file chosen" เป็นข้อความของ browser
- O2: ไม่แก้อะไรแล้วกดบันทึก ยังมี server action 1 ครั้งแต่ไม่ POST ไป backend ตามคำอธิบายในโค้ด
