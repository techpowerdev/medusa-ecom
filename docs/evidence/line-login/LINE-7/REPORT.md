# QA LINE-7 — โปรไฟล์ customer: เชื่อม/ยกเลิกเชื่อม LINE (PR #818, spec 11)

| AC | Result | Evidence |
|----|--------|----------|
| AC-339 | pass | 01-profile-line-not-linked.png, 02-profile-line-linked.png, 03-profile-line-unlink-confirm.png, 04-profile-line-already-linked.png, 05-profile-line-only-blocked.png; e2e `line-7-profile-link.spec.ts` 4/4 |

## วิธีรัน
- worktree จาก `origin/feat/LINE-7-profile-link` (QA บน efe51bbd), Node 22, prod build ทั้งสองฝั่ง env แบบ job e2e ใน CI (LIFF stub, verify จำลอง `tools/line-mock/server.mjs`), ไม่มี Redis, Stripe dummy
- backend :9174 (`medusa start` จาก `.medusa/server`), storefront :8174 (`next start`), verify จำลอง :4174, DB `medusa_qa_line7` (migrate + seed)
- `npx playwright test e2e/line-7-profile-link.spec.ts e2e/line-6a-login.spec.ts e2e/line-6b-signup.spec.ts --project=chromium`
- unit: `vitest run` ไฟล์ line-link 3 ไฟล์

## ผลลัพธ์
- line-7 4/4, line-6a 8/8, line-6b 5/5 ผ่าน (รวม 17 passed)
- unit line-link 31/31 ผ่าน
- spec ที่อ้างหน้าบัญชี/โปรไฟล์ 19 ไฟล์ (core-22/23/23b/23c, sfui-12a/18/19/20/21/21-heading/21d/26/26n/27/30/3c/9d, store-content, thai-ui-account): 60 passed
  - sfui-19 AC-56/67 ล้มเพราะ Stripe key dummy เปิดทาง Stripe UI; รันซ้ำแบบไม่ตั้ง key ผ่าน 3/3
  - sfui-19 AC-57 ต้องใช้ Stripe จริง (skip ในเครื่อง → ให้ CI ตัดสิน)
  - ขั้นหน้าโปรไฟล์ (ปุ่มสูง 36px รวมปุ่ม LINE) ผ่าน

## ตรวจจากมุมผู้ใช้ (มือถือ 375 / desktop 1280)
- ส่วน LINE: สถานะ / ปุ่ม "เชื่อม LINE" สีเขียว LINE 36px / scope note เป็นภาษาไทย และไม่มี scroll แนวนอน
- เชื่อมสำเร็จ → กลับโปรไฟล์ สถานะใหม่ + ข้อความสำเร็จ, session ยังเป็น customer เดิม
- เชื่อม LINE ที่ผูกบัญชีอื่นแล้ว → ข้อความไทยของ `LINE_ALREADY_LINKED`, session ไม่สลับไปเป็นเจ้าของ LINE
- เปิดหน้าเชื่อมซ้ำ (replay) → `LINE_ALREADY_LINKED`
- dialog ยกเลิกเชื่อม: ปุ่ม "ไม่ยกเลิก" และ Esc ปิดได้โดยไม่ลบการเชื่อม; ดับเบิลคลิกยืนยัน → server action ถูกส่ง 1 ครั้ง ยกเลิกสำเร็จ
- บัญชี LINE อย่างเดียว → `line-unlink-blocked` ไม่มีปุ่มยกเลิกและส่วนรหัสผ่าน; `DELETE` ตรงๆ ได้ 400 `LINE_UNLINK_LAST_METHOD`
- ไม่มี console error ทุกหน้า; query `line_error` ปลอม (script) ไม่แสดงผล

## สิ่งที่พบ (nit) — สถานะหลังแก้ตาม review อยู่ใน PR body ของ #818
1. `?line=linked` ปลอมได้ (ขึ้นข้อความสำเร็จทั้งที่ยังไม่เชื่อม) และข้อความค้างเมื่อ reload
2. `intent=link` ตอนไม่มี session → เข้าหน้า login โดยไม่มีคำอธิบาย
3. (มีอยู่บน develop) ชื่อโปรไฟล์แสดง "null" เมื่อไม่มีนามสกุล — กระทบบัญชีที่สมัครด้วย LINE (ภาพ 05 ถ่ายก่อนแก้)
