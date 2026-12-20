# QA KYC-7a — drawer "Payee profile" ของแอดมิน (spec 13 AC-424)
PR #923 · head ddcdf4a4 · admin แบบ prod build (`NODE_ENV=production`) · ข้อมูลสังเคราะห์ทั้งหมด (เลขบัญชีสุ่ม, เลขผู้เสียภาษีจาก checksum, IP ช่วงเอกสาร RFC 5737, รูป PNG 8×8 ที่สร้างในโค้ด)

| AC | Result | Evidence |
|----|--------|----------|
| AC-424 (en) menuitem "Payee profile" → drawer: ชื่อ/ที่อยู่/เบอร์, tax id `•••• xxxx`, เลขบัญชีเต็ม + ธนาคาร, ป้ายที่อยู่กรอกเอง, terms version/ip/UA, สถานะ Pending review, ไม่มี textbox/combobox/form | pass | `e2e/kyc-7a-admin-payee.spec.ts` ผ่าน 1/1 (`--trace on`) · 01-payee-drawer-en.png |
| AC-424 (th) ป้าย/ค่าเป็นไทย (ธนาคาร "กสิกรไทย", "กรอกเอง — ตรวจกับบัตรประชาชน", "รอตรวจ", "ยังไม่อัปโหลด") | pass | ad-hoc qa · 02-payee-drawer-th-docs-terms-ua-overflow.png |
| AC-424 ปุ่มเปิดเอกสาร → แท็บใหม่ (`target=_blank`) แสดงรูปจริง (naturalWidth 8) ด้วย cookie admin ทั้ง id_card และ bank_book; ไม่มี session → 401 | pass | spec ของ branch + ad-hoc · 03-document-new-tab.png |
| AC-424 ไม่มีเอกสาร → "Not uploaded"/"ยังไม่อัปโหลด" ไม่มี href; missing แสดง "Bank book document" | pass | spec ของ branch + 02 |
| affiliate ที่ไม่มี profile → `affiliate-payee-empty` + รายการข้อมูลที่ขาดครบ 11 ข้อ (en/th) | pass | ad-hoc · 04-no-profile-th.png |
| Escape ปิด drawer แล้ว focus กลับปุ่ม … ของแถว (`toBeFocused`) ทั้งแบบมี profile และไม่มี profile; กด Enter ต่อเปิดเมนูได้ | pass | ad-hoc (en/th) |
| ชื่อยาว 50 ตัว / ที่อยู่ยาว / อีเมลยาว ตัดบรรทัดในกรอบ | pass | 01, 02 |

## Negative / edge
- GET `/admin/affiliate/affiliates/:id/payee` แบบ anonymous → 401; ใช้ Bearer ของ affiliate → 401; route เอกสารใช้ Bearer ของ affiliate → 401
- POST/PUT/DELETE `…/payee` → 404 (ไม่มีทางเขียน ตามคำตัดสินข้อ 11)
- เอกสาร bank_book ที่ยังไม่อัป / kind `passport` / affiliate ที่ไม่มี profile → 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`
- response ไม่มีเลขผู้เสียภาษีเต็ม ไม่มี `file_id` และไม่มี key `private/`
- ดับเบิลคลิก menuitem → drawer เดียว; เปิด A แล้วเปิด B → ไม่มีข้อมูลของ A ค้าง
- id ที่ไม่มีอยู่ → 200 `{ payee: null }` (ไม่ใช่ 404 — ข้อสังเกต ไม่ขัด spec; session หลักสั่งแก้เป็น 404 ใน PR นี้)

## Defects (ส่งกลับ builder แก้ใน PR เดียวกัน)
- D1 (ต่ำ–กลาง) drawer แสดงข้อมูลเก่าเมื่อเปิดซ้ำภายใน ~90 วินาที: `useQuery` ใน `payee-drawer.tsx` ไม่ได้ตั้ง `staleTime` จึงได้ staleTime 90s จาก QueryClient ของ dashboard แต่ comment ในโค้ดบอกว่า "โหลดใหม่ทุกครั้งที่เปิด"
  ขั้นตอนทำซ้ำ: เปิด drawer ของ A → ปิด → affiliate POST `/affiliate/me/payee` `{phone:"089-999-0000"}` (ได้ 200, API ตอบ +66899990000) → เปิด drawer ของ A ซ้ำ
  คาดว่าจะได้ +66899990000 / ที่ได้จริง +66812345678 (ค่าเก่า) จนกว่าจะ reload · 05-stale-reopen-defect.png
- D2 (ต่ำ) user agent ที่มี token ยาวไม่มีช่องว่าง (เช่น UA ของ in-app browser แบบ `[FBAN/…;FBDV/…]`) ทำให้ `affiliate-payee-terms-user-agent` ล้นกรอบ drawer และ body เลื่อนแนวนอนได้ (scrollWidth 645 > clientWidth 558) · 02
