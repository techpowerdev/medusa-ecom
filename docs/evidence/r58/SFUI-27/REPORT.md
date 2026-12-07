# QA — SFUI-27 (PR #765) header sticky บัง label ของช่องที่ผิด

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 111 / AC-294 · ทดสอบบน prod build (`next build`/`next start` + backend `NODE_ENV=production`) commit `acbbb7b9`
Playwright 1.64.1 + chrome-headless-shell 1243 (executablePath ชั่วคราว — เครื่องไม่มี build 1248) · เลื่อนด้วย mouse wheel และคลิกปุ่ม submit จริง · หา element ด้วย `data-testid`
เกณฑ์: `elementFromPoint` 3 จุดบน label (กลาง, ซ้ายบน, ขวาบน) ต้องชี้ที่ label เอง และ top ของ label ≥ ขอบล่าง header

**ผล: ผ่าน ไม่พบ defect**

| AC / checklist | ผล | หลักฐาน |
|----|--------|----------|
| AC-294 (ก) โปรไฟล์ ชื่อว่าง 375×812 เลื่อนให้อยู่ใต้ header แล้วคลิก `save-button` | ผ่าน | ac294-1-profile-name-375.png (label top 81 ≥ header 64) |
| AC-294 (ข) สมัครสมาชิก 375 คลิก `register-button` | ผ่าน | ac294-2-register-375.png (81 ≥ 64) |
| control: ปิด scroll-margin (เท่า develop) | label ถูกบังจริง (top −1) | log — test จับปัญหาได้ |
| ที่อยู่ใบเสร็จในโปรไฟล์ 375 | ผ่าน | log (81 ≥ 64) |
| ฟอร์มที่อยู่ใน checkout 375 (ไม่มี header sticky) | ผ่าน | ac294-3a-checkout-address-375.png |
| modal เพิ่ม/แก้ที่อยู่ เลื่อนใน modal ลงสุดแล้วคลิกบันทึก | ผ่าน | ac294-3b-add-address-modal-375.png |
| affiliate สมัคร/login 375 · error จาก server (รหัส `admin`) | ผ่าน | log (80.5–81 ≥ 64) |
| โค้ดส่วนลด error จาก server | ผ่าน | focus `discount-input` label เห็นครบ |
| ช่องบนสุดของหน้า (ไม่ได้เลื่อนก่อน) | ผ่าน | scrollY 0 → 0 |
| layout เท่ากับ develop (โปรไฟล์, สมัคร, affiliate, modal) | ผ่าน | rect ทุก `[data-testid]` + scrollHeight/Width เท่ากัน; `scroll-margin-top` = 112px |
| 320×640 (โปรไฟล์, สมัคร) | ผ่าน | ac294-5b-register-320.png |
| 1280×720 (header desktop) | ผ่าน | log (81 ≥ 64) |
| Enter ในช่องรหัสผ่าน / ดับเบิลคลิกบันทึก / ปิด JS | ผ่าน | label 81 ≥ 64 ทั้ง 3 กรณี |
| regression: spec ของ PR + `sfui-26-account`/`26b`/`26f`/`26-feature`/`26g` | ผ่าน 21/21 | รันในเครื่อง |

## ข้อสังเกต (นอก scope กฎ 111 — ไม่ใช่ defect)
1. `group-join.tsx` ใช้ `useForm` + `form.setFocus` ตรง ไม่กระจาย `formProps` → ไม่มี `data-action-form` ช่องที่ focus หลัง server error อาจยังโดน header บัง (อ่านจากโค้ด ยังไม่ยืนยันด้วย e2e) → backlog
2. `profile-password` (useForm ตรง) ไม่มี `data-action-form` แต่ถูก comment ออกจากหน้าโปรไฟล์ จึงไม่กระทบผู้ใช้
