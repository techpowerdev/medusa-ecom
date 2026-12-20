# รายงาน QA — KYC-6b1 (PR #925)
Spec: `docs/spec/13-affiliate-payee-profile.md` AC-444 · head c60396f3 · prod build (backend `medusa start` + storefront `next start`) · LINE stub และ verify จำลอง · ข้อมูลสังเคราะห์

| AC | Result | Evidence |
|----|--------|----------|
| AC-444 ทาง LINE ส่งอีเมล: ชื่อ/นามสกุลว่าง (ไม่ prefill ชื่อ LINE), ไม่มีช่องอีเมลบัญชีหรือรหัสผ่าน, ส่งฟอร์มว่างแล้ว error ภาษาไทยขึ้นใต้ช่องทั้ง 9 ช่องโดยไม่มี server action, ไม่มี scroll แนวนอนที่ 375/1280 | pass | ac444-line-email-empty-errors-375.png; e2e `line-8a-portal` |
| AC-444 ทาง OTP: ยืนยัน OTP แล้วเข้าฟอร์มชุดใหม่ ชื่อว่าง และตรวจเหมือนแถวบนที่ 375/1280 | pass | ac444-line-otp-form-errors-1280.png; e2e `line-8a`, `line-n10` |
| AC-444 รหัสสงวน `admin`: ขึ้น `AFFILIATE_RESERVED_CODE_MESSAGE` ใต้ช่องรหัส และยังไม่มี session | pass | ac444-line-reserved-code-375.png |
| AC-444 กรอกครบแล้วสมัคร: เข้า portal สถานะรออนุมัติ, FormData ไม่มี `name` แต่มี `first_name`/`bank.*`/`address.*`/`accept_terms_version`, มีแถว `affiliate_payee_profile` (ตรวจใน DB 4 แถว) | pass | ac444-line-portal-pending-375.png; e2e `line-8a` |
| AC-444 กันกดซ้ำ: dblclick ได้ action เดียว, พัก action ไว้แล้วปุ่ม disabled และคลิกซ้ำไม่ยิงเพิ่ม (ทาง OTP) | pass | exploratory qa spec |
| AC-444 layout: ขั้นสมัครอยู่ตำแหน่งเดียวและกว้างเท่าฟอร์มหน้าสมัคร ไม่ล้นที่ 375/1280 | pass | e2e `line-n11-complete-layout` |
| AC-444 Vitest `line-register-form` และ Vitest เดิม 2 ไฟล์ + static `sfui-13`/`sfui-26` | pass | Vitest 122/122, static 35/35 |
| Regression `/th/affiliate/register`: สถานะไฟล์ "ยังไม่ได้เลือกไฟล์" เปลี่ยนเป็น "เลือกไฟล์แล้ว", ไฟล์ 0 ไบต์ขึ้น "ไฟล์นี้ว่างเปล่า กรุณาเลือกไฟล์อื่น", อีเมล `me@gmail`/`me@gmail.c`/`me@localhost` ขึ้น error ใต้ช่อง, ไม่มี action, ไม่ล้นที่ 375/1280 | pass | regression-register-file-email-375.png; e2e `kyc-6b-affiliate-register` 5/5 |

### Negative/edge (นอก spec)
- ฟอร์ม LINE ได้ error ภาษาไทยใต้ช่องทุกเคสโดยไม่ยิง action: เลขบัตรผิด check digit, อีเมลติดต่อ `me@gmail`, ไฟล์ 0 ไบต์, ไฟล์ > 10 MB, รหัสผิดรูป
- pending cookie หายระหว่างกรอก (จำลองหมดอายุ): ระบบพาไป `/th/affiliate/login?line_error=expired` ไม่มี session และไม่สร้าง affiliate (DB นับได้ 0)

### ข้อสังเกต (ไม่ใช่ defect)
1. ปุ่มเลือกไฟล์เป็นข้อความ native ของ browser ("Choose File") ไม่ใช่ข้อความของแอป ข้อความรอบช่องเป็นไทยครบ
2. ไฟล์ 0 ไบต์แสดงสถานะ "เลือกไฟล์แล้ว" พร้อม error "ไฟล์นี้ว่างเปล่า…" ใต้ช่อง (nit)
3. ข้อ "admin API `GET …/payee`" ตรวจผ่านแถวใน DB แทน ตามหมายเหตุในแถว AC (route แอดมินมาใน KYC-7a #923)

### CI artifact
Playwright HTML report ทุก test และ trace ของ test ที่ล้ม: artifact `e2e-evidence-<i>` ของ run ของ train ที่รวม PR #925 (PR นี้ stack บน #922 จึงไม่มี CI ของตัวเอง)
