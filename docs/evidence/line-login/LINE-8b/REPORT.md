# QA LINE-8b — หน้า Profile ของ portal: เชื่อม/ยกเลิกเชื่อม LINE (PR #821, QA บน head e5f33fdc)

spec: `docs/spec/11-line-login.md` AC-341 (กฎ 10, 11, 18, 20)

| AC | Result | Evidence |
|----|--------|----------|
| AC-341 | pass | ac341-mobile-not-linked.png, ac341-mobile-linked.png, ac341-desktop-unlink-dialog.png, ac341-mobile-line-only-blocked.png, ac341-desktop-already-linked-error.png |

## วิธีรัน
prod build ทั้งสองฝั่งด้วย env แบบ job e2e ของ CI
- backend :9176 (`medusa start`), storefront :8176 (`next start`), verify จำลองของ LINE :4176
- DB `medusa_qa_line8b` (migrate ครบรวม search index + seed), ไม่ใช้ Redis, Stripe dummy
- `NEXT_PUBLIC_LIFF_STUB=true`, `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`

## ผล e2e (chromium)
- `e2e/line-8b-portal-profile-link.spec.ts`: 7/7 ผ่าน
  - เชื่อม → ออกจากระบบ → login LINE ได้ affiliate เดิม → ยกเลิกเชื่อม
  - LINE_ALREADY_LINKED และ LINE_ID_TOKEN_INVALID ได้ข้อความไทยตรงตาม code
  - กฎ 20
  - ไม่มี session → login portal → กลับมาเชื่อมได้
  - LINE อย่างเดียว → `affiliate-line-unlink-blocked` + API ตอบ `LINE_UNLINK_LAST_METHOD`
  - ปุ่ม LINE ทั้ง 4 จุด computed style ตรงกับค่าที่วัดบน develop
- regression: 58/59 ผ่าน (`line-8a-portal`, `line-7-profile-link`, `line-6a-login`, `line-6b-signup`, `line-6c-liff-state`, `affiliate-portal`, `affiliate-portal-pages`, `affiliate-portal-polish`, `affiliate-profile-overflow`, `sfui-26o-affiliate-no-js`, `sfui-24c-line-rows`)
  - ที่ล้ม 1 ตัวคือ `sfui-24c-line-rows:272` (AC-202e จ่าย Stripe จริง ซึ่งรอบนี้ใช้ key dummy — PR ไม่ได้แตะ ให้ CI ตัดสิน)

## negative/edge ที่ qa ตรวจเพิ่ม (ผ่านทั้งหมด)
- มือถือ 375px และ desktop: section LINE มีสถานะ ปุ่ม และ scope note เป็นภาษาไทย ไม่ล้นจอแนวนอน เชื่อมแล้วกลับ Profile เป็นสถานะใหม่ ไม่มี console error
- query ปลอม (`line_error=<script>`, `line=yes`, code ที่ไม่รู้จัก) ไม่มีข้อความแสดง; `line=linked` ตอนยังไม่เชื่อมก็ไม่แสดง
- มีทั้ง session ร้านและ portal แล้วเชื่อมที่ portal: เฉพาะ affiliate ถูกเชื่อม customer ยัง `linked=false` และ `_medusa_jwt` เดิมยังอยู่
- dialog ยกเลิกเชื่อม: "ไม่ยกเลิก"/Esc ปิดแล้วสถานะยังเชื่อมอยู่ focus กลับปุ่ม; ดับเบิลคลิกยืนยัน → server action ครั้งเดียว ข้อความสำเร็จ ไม่มี error
- `return_to` แปลกที่หน้า login portal (`//evil.example`, `https://evil.example/x`, `/th/affiliate/line?intent=link&return_to=//evil.example`, `/%2F%2Fevil.example`, `/th/account`) → ไม่มี hidden input และหลัง login ไป `/th/affiliate` บน host เดิมเสมอ
- หน้า LINE ของ portal `intent=link`: `return_to=//evil.example` → หลังเชื่อมกลับ Profile ของ portal; cookie `_affiliate_jwt` เสีย → หน้า login portal; มีแต่ session ร้าน → หน้า login portal และ customer ไม่ถูกเชื่อม
- เชื่อม LINE เดียวกันพร้อมกันจาก 2 affiliate (3 คำขอ) → `200, 400 LINE_ALREADY_LINKED, 400 LINE_ALREADY_LINKED` มี affiliate ถูกเชื่อมคนเดียว; ยิงซ้ำ → 400

## ข้อบกพร่อง
- blocker: ไม่มี · nit: ไม่มี
- ภาพหน้าจอมีอีเมลปลอม `@example.com` ที่ test สุ่มขึ้น ไม่มีข้อมูลลับ
