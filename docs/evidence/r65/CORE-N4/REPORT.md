# QA CORE-N4 — PR #986 (spec 01 AC-491, กฎข้อ 185)

ตรวจที่ head `39fa618a` บน prod build (backend `medusa start`, storefront `next start`) ด้วยข้อมูลสังเคราะห์จาก seed ที่ viewport 375 และ 1280 (Stripe key ปลอม)

| AC | Result | Evidence |
|----|--------|----------|
| AC-491 (1) unit | pass | Vitest 4 ไฟล์ 46 test (`core-n4-sign-in-again-link`, `core-4i`, `core-48`, `pay-30`) |
| AC-491 (2ก) /cart ได้ 401 → ข้อความเดิม + ลิงก์ → login แล้วกลับ /th/cart | pass | ac491-cart-375-401-link.png, `e2e/core-n4-sign-in-again-link.spec.ts` |
| AC-491 (2ข) checkout ได้ 401 → ข้อความเดิม + ลิงก์ → login แล้วกลับ checkout?step=payment | pass | ac491-checkout-1280-401-link.png, spec เดียวกัน |
| AC-491 (2ค) ได้ 500 → ไม่มีลิงก์ | pass | ac491-checkout-375-500-no-link.png, spec เดียวกัน (/cart) + qa ตรวจเพิ่มที่ checkout |
| AC-491 (3) regression | pass (บางส่วนรอ CI) | core-102 8/8, core-14g 1/1, core-48 2/2, sfui-21e 5/5, sfui-21d-alert 5/5 · pay-30 และ pay-14 ถูก skip เพราะต้องใช้ Stripe จริง (รอ CI) |

## ตรวจจากมุมผู้ใช้ (375 / 1280)
- login ผ่านหน้า login จริง แล้วทำให้ session หมดอายุ 2 แบบ (ลบ cookie `_medusa_jwt` และใช้ JWT ที่เซ็นผิด) ผลเหมือนกันทั้งสองแบบ
- ข้อความ "กรุณาเข้าสู่ระบบอีกครั้ง" แสดงที่ตำแหน่งเดิม และลิงก์ "เข้าสู่ระบบ" อยู่ใต้ข้อความ
- ลิงก์มีชื่อที่ screen reader อ่านได้ ("เข้าสู่ระบบ") และกด Tab ไปถึงได้
- ไม่มี scroll แนวนอนที่ 375
- กดลิงก์แล้ว login จะกลับหน้าเดิมพร้อมตะกร้าใบเดิม จำนวนสินค้าไม่เปลี่ยนระหว่างที่ได้ 401
- หลัง login แก้จำนวนได้ตามปกติ และไปขั้น review ได้ ลิงก์หายไป

## Negative/edge
- error 500 ที่ checkout แสดงข้อความ "ตั้งค่าการชำระเงินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" ไม่มีลิงก์ และปุ่มไม่ค้าง disabled (pass)
- error 500 ที่ /cart แสดงข้อความ fallback ไม่มีลิงก์ (pass)
- กด "ต่อ" ซ้ำหลังได้ 401 ยังมีลิงก์ 1 อันเท่านั้น (pass)
- ทาง "เลือกวิธีจ่าย" ด้วยบัตรหรือพร้อมเพย์ต้องใช้ Stripe จริง จึงรอ CI

## ข้อสังเกต
- ลิงก์สูง 20px (เป้าหมายการแตะเล็กบนมือถือ — follow-up ถ้าต้องการ)

## Defects
ไม่พบ

CI artifact: `e2e-evidence-<i>` ของ PR #986 (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
