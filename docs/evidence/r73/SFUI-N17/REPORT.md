# QA — SFUI-N17: AlertDialog ยืนยันก่อนลบที่อยู่ (PR #1074)

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 131 / AC-576 (รวมกฎ 118b, 124b, 127)
ตรวจบน prod build ของ head `6138b816` (backend `NODE_ENV=production medusa start`, storefront `next build` + `next start`), Chromium, viewport 390×844 และ 1280×800

| AC / กฎ | Result | Evidence |
|----|--------|----------|
| AC-576 (a) กดลบ → `address-delete-dialog` role `alertdialog` มีบรรทัดที่อยู่ + "ลบแล้วกู้คืนไม่ได้", ยังไม่ส่ง action, ปุ่มยืนยัน `data-variant=destructive` | pass | dialog-390.png, dialog-1280.png |
| AC-576 (b) ยกเลิก (เมาส์ / Space) และ Esc → ไม่ลบ (server action 0), dialog ปิด, focus กลับ `address-delete-button` | pass | e2e `sfui-n17-address-delete-confirm.spec.ts` (Esc) + spec qa Q1, Q3 |
| AC-576 (c) ยืนยัน → dialog ปิด แล้วลบจริง (การ์ดลด 1) | pass | spec qa Q5–Q7, e2e ของ builder |
| กฎ 118b ระหว่างลบ `aria-busy="true"` + disabled + spinner | pass | busy-1280.png (หน่วง action 1.5 วินาที) |
| กฎ 124b ลบล้ม (route ตอบ 500) → `address-delete-error` (role alert) อยู่ใต้ปุ่ม, ปุ่มกดได้; กดลบใหม่ล้างข้อความก่อนส่ง | pass | delete-error-390.png, spec qa Q4–Q5 |
| กฎ 127 หลังล้ม focus กลับ `address-delete-button` (ทั้งเมาส์และคีย์บอร์ด) | pass | spec qa Q4, e2e ของ builder (500 + คีย์บอร์ด) |
| คีย์บอร์ดล้วน: Tab ถึงปุ่มลบ → Enter → focus ที่ยกเลิก → Tab ไปยืนยัน → Enter ลบได้; focus ถูกกักใน dialog; Esc ปิด | pass | spec qa Q3, Q7 |
| กดยืนยันซ้ำเร็วๆ (click 2 ครั้ง / dblclick / Enter 2 ครั้ง) → server action 1 ครั้ง ลบ 1 รายการ | pass | spec qa Q5–Q7 |
| dialog ไม่ล้นจอที่ 390 (scrollWidth = clientWidth = 390; ปุ่มอยู่ในกรอบ) | pass | dialog-390.png |
| คลิกนอก dialog → ไม่ลบ, dialog คงเปิด (พฤติกรรม Radix AlertDialog — WAI-ARIA alertdialog) | pass (ตามที่ตั้งใจ) | outside-click-390.png |

## ผลการรัน
- `e2e/sfui-n17-address-delete-confirm.spec.ts` ผ่าน 2/2 (390 และ 1280)
- spec ของ qa (Q1–Q7 ไม่ commit) ผ่าน 2/2 (390 และ 1280)
- e2e เดิมที่อ้างปุ่มลบ: `sfui-20-address.spec.ts` 12 passed, `sfui-19-button-size.spec.ts` 3 passed + skip 2 (AC-57 ต้องใช้ Stripe จริง — รอ CI)

## Negative / edge case
- คลิก overlay ซ้ำหลายครั้งไม่ส่ง action
- ลบล้มแล้วลองใหม่: ข้อความ error หายและลบได้ 1 รายการ
- ระหว่างลบ focus อยู่ที่ `body` เพราะปุ่ม disabled (กฎ 127a) แล้วกลับมาที่ปุ่มเมื่อจบ (127b)

## หมายเหตุ
- กฎ 131(b) เดิมเขียนว่า "คลิกนอก → dialog ปิด" — session หลักตัดสินคงพฤติกรรมมาตรฐานของ AlertDialog (reviewer เห็นด้วย); PR ปิดรอบ r73 แก้ถ้อยคำเป็น "คลิกนอก → ไม่เรียก action และ dialog คงเปิด"
- ที่ 390 ปุ่ม "ลบ" แสดงอยู่บน "ยกเลิก" ตาม layout เริ่มต้นของ shadcn `AlertDialogFooter` (`flex-col-reverse`) แต่ focus เริ่มที่ "ยกเลิก" และ Tab ไปตามลำดับยกเลิก → ลบ

## Defect
ไม่มี
