# QA CORE-N12 — ค่าที่พิมพ์ก่อน hydrate ไม่หาย (PR #1020)
Spec: `docs/spec/01-core-medusa.md` กฎข้อ 192, AC-511, AC-512 · prod build (`medusa start` + `next start`, Stripe key ปลอม) · 375 และ 1280 · กั้น JS chunk ด้วย promise และตรวจว่ายังไม่มี React fiber ทั้งก่อนและหลังพิมพ์ทุกเคส · ตรวจที่ head `0ac0fbb1`

| AC | Result | Evidence |
|----|--------|----------|
| AC-511 (1)(2) login: ค่าที่กรอกก่อน hydrate คงอยู่ และกดเข้าสู่ระบบได้ | pass | e2e ของ PR 375/1280 ผ่าน 4/4; QA-1 (หลัง notice session_expired + JWT เสีย) 375/1280 ผ่าน 4/4 · `qa-login-session-expired-375.png` |
| AC-511 (3) สมัคร: ค่าคงอยู่ และกดสมัครได้ | pass | e2e ของ PR 375/1280 ผ่าน 4/4; QA-5/QA-6 สมัครสำเร็จ |
| AC-511 (4) ช่องที่ไม่ได้พิมพ์คงค่าเริ่ม | pass | e2e ของ PR 375/1280 ผ่าน 4/4; QA-2 ช่องที่ไม่ได้แตะในฟอร์ม checkout ยังเป็น "1 Sukhumvit Rd" |
| AC-512 (1) unit (a)(i)(ii)(iii)(iv) | pass | vitest `use-action-form.test.tsx` ผ่าน 21/21 |
| AC-512 (2) comment ของ `signInAgain` | pass | ตรวจ diff แล้ว: แก้เฉพาะ comment ไม่แตะ logic |
| AC-512 (3) regression ฟอร์มอื่นที่ใช้ `useActionForm` | pass | QA-2 ที่อยู่ checkout (พิมพ์ก่อน hydrate) 375/1280 · `qa-checkout-address-1280.png`, `qa-checkout-address-375.png`; QA-7 modal เพิ่มที่อยู่ + ชื่อในโปรไฟล์ + โค้ดส่วนลด · `qa-address-modal-1280.png`; QA-8 affiliate login/สมัคร |

## ตรวจจากมุมผู้ใช้
- หน้า login หลัง notice session_expired: notice ยังอยู่หลัง hydrate อีเมลและรหัสผ่านไม่หาย กดเข้าสู่ระบบครั้งเดียวเข้า dashboard ได้ ไม่มี error ใต้ช่อง
- checkout ขั้นที่อยู่ (ฟอร์มเปิดพร้อมค่าเดิมก่อน hydrate): แก้ชื่อเป็น "สมศรี" เปลี่ยนเขต และกรอกตำบล จังหวัด เบอร์ ก่อน hydrate ค่าทั้งหมดคงอยู่ เมื่อกดส่ง cart ใน backend ได้ค่าตามที่พิมพ์ (ตรวจผ่าน store API)
- หน้าโปรไฟล์และสมุดที่อยู่: แผงแก้ไขโปรไฟล์เป็น `inert`/ซ่อนอยู่ และ modal ที่อยู่กับช่องโค้ดส่วนลดต้องกดเปิดด้วย JS จึงพิมพ์ก่อน hydrate ไม่ได้จริง เลยตรวจเป็น regression หลัง hydrate แทน
  - เปิดฟอร์มโดยไม่พิมพ์: ไม่มี error ขึ้นเอง และค่าเริ่มมาจากข้อมูลลูกค้า
  - แก้ชื่อแล้วบันทึกสำเร็จ
  - modal ที่อยู่: กดบันทึกขณะช่องว่างขึ้น error ภาษาไทย กรอกครบแล้วบันทึกได้
  - โค้ดส่วนลดที่ไม่มีอยู่ขึ้น error ภาษาไทย โค้ดจริงใช้ได้
- validation ภาษาไทย: login ที่พิมพ์ "abc" ก่อน hydrate ไม่มี error จนกว่าจะกดส่ง หลังกดขึ้น "กรุณากรอกอีเมลให้ถูกต้อง" และ "กรุณากรอกรหัสผ่าน" โดยค่า "abc" ไม่หาย · `qa-login-validation-th-1280.png`

## Edge case
- ลบจนว่างก่อน hydrate: pass — นามสกุลที่ checkout ไม่เด้งกลับเป็นค่าเดิม เมื่อกดส่งขึ้น "กรุณากรอกนามสกุล" และไม่ไปขั้นถัดไป (375/1280)
- autofill: pass แบบจำลอง — Playwright เรียก autofill ของ Chrome ไม่ได้ จึงตั้ง `.value` ใน DOM โดยไม่ยิง event ก่อน hydrate แทน ค่าคงอยู่และสมัครสำเร็จ (QA-5)
- checkbox/select ไม่ถูกเขียนทับ: pass — `aria-checked` ของ checkbox `same_as_billing` ก่อนและหลัง hydrate เท่ากัน และ hidden input ไม่ถูกแตะ
- ฟอร์มใน modal: pass — modal เพิ่มที่อยู่เปิดหลัง hydrate ไม่มี error เอง (QA-7)
- กดส่งซ้ำ (dblclick): pass — สมัครได้ customer 1 ราย (ตรวจผ่าน admin API), modal ที่อยู่ได้ 1 รายการ, โค้ดส่วนลดได้ 1 แถว
- ไม่พิมพ์อะไรเลย: pass — หน้าสมัครทุกช่องว่าง checkout คงค่าเดิม รอ 1 วินาทีไม่มี `*-input-error` ขึ้นเอง (QA-4); dirty ดูจาก UI ไม่ได้ อาศัย unit AC-512 (iii) และ (i)
- สองฟอร์มในหน้าเดียวที่ใช้ชื่อช่องซ้ำ (affiliate login + สมัคร ใช้ `email` ทั้งคู่): pass — ค่าแยกฟอร์มถูกต้อง และ validation ภาษาไทยขึ้น (375, QA-8)

## Defects
ไม่พบ

หมายเหตุ (ไม่ใช่ defect): `cartReadyForPayment` ใน `e2e/support/medusa.ts` สร้างที่อยู่ที่ไม่มีตำบลและจังหวัด ซึ่งเป็นช่องบังคับของฟอร์ม checkout — e2e ที่กดส่งฟอร์มนี้ต้องกรอกสองช่องนี้เพิ่ม

## Screenshot (ปิดช่องอีเมล/รหัสด้วย mask แล้ว)
- `qa-login-session-expired-375.png`
- `qa-checkout-address-1280.png`
- `qa-checkout-address-375.png`
- `qa-login-validation-th-1280.png`
- `qa-address-modal-1280.png`

CI artifact: `e2e-evidence-<i>` ของ run PR #1020 (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
