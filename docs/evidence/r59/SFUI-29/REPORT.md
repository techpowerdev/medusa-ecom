# QA — SFUI-29 (PR #785) รหัสผ่านสมาชิกขั้นต่ำ 8 ตัว

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 113 / AC-300 · คำตัดสิน owner Q-R57-C1 = ก · prod build commit `66f81bd7`
e2e `sfui-29-password-min-length` 2/2, edge ของ qa 31/31 (375/1280), regression sfui-26b, core-73, core-79, core-38, sfui-23, sfui-27 19/19

**ผล: ผ่าน ไม่พบ defect**

| AC / เคส | ผล | หลักฐาน |
|----|--------|----------|
| AC-300 (1)–(3) unit | ผ่าน (ผลของ builder/CI) | `docs/evidence/r59/SFUI-29-tests.txt` |
| AC-300 (4) สมัคร (JS) รหัส 7 ตัว → `password-input-error` ไทย ไม่มี request `next-action` ที่ 375/1280 | ผ่าน | ac300-js-375-too-short.png |
| AC-300 (5) ไม่มี JS: `minlength="8"`, 7 ตัวได้ `tooShort` + bubble native ไม่สร้าง customer | ผ่าน | ผล e2e (bubble จับภาพ headless ไม่ได้) |
| กฎ 113e ไม่มี JS + `novalidate` ยิง server action ตรง 7 ตัว → server ตอบ error ไม่สร้าง customer | ผ่าน | ac300-nojs-1280-server-rejects-short.png |
| AC-300 (6) รหัส 8 ตัวสมัครได้ (375/1280) | ผ่าน | ac300-js-375-8chars-registered.png |
| ช่องว่างล้วน / zero-width ล้วน 3 และ 8 ตัว → "กรุณากรอกรหัสผ่าน" ข้อความเดียว | ผ่าน | edge-375-whitespace-single-message.png |
| ไม่มี JS + zero-width 8 ตัว → server ตอบ "กรุณากรอกรหัสผ่าน" ไม่สร้าง customer | ผ่าน | ผล e2e |
| `" 123456 "` สมัครได้ เก็บแบบไม่ trim (login ค่าดิบ 200, "123456" 401) | ผ่าน | ผล e2e |
| นับความยาวด้วย `String.length` (ไทย/emoji) ตรงกับ `minlength` ของ browser | ผ่าน | ผล e2e |
| dblclick สมัคร → customer 1 รายการ | ผ่าน | ผล e2e |
| บัญชีเดิมรหัส 5 ตัว login ได้ ช่อง login ไม่มี minlength | ผ่าน | edge-1280-legacy-short-password-login.png |
| ฟอร์ม affiliate ไม่เปลี่ยน | ผ่าน | ผล e2e |
| หน้าเปลี่ยนรหัสไม่ render บนหน้าจริง (`profile/page.tsx:40` comment) → ตรวจได้แค่ unit (3) | ยืนยัน | source |

## ข้อสังเกต
- `POST /auth/customer/emailpass/register` ของ Medusa รับรหัส 7 ตัว — นอก scope ตามคำตัดสิน owner
- ที่ 375 หลังสมัครสำเร็จ หน้าค้าง scrollY 705 (เห็นแต่ footer) — น่าจะเป็นพฤติกรรมเดิม PR ไม่แตะ
- bubble ไม่มี JS เป็นภาษาของ browser (กฎ 32f)
- screenshot mask อีเมลแล้ว
