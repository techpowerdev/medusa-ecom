# CORE-N35 — dialog "โค้ดส่วนลด" ในหน้าตะกร้าและ checkout (QA)

PR #1115 · spec 01 "Follow-up r76b" กฎ 217 · AC-655–658
ตรวจบน prod build ของ head `c39c7bb4` เทียบ develop `f2542722` (base ของ PR) ด้วยลูกค้าที่ login แล้ว (stack ในเครื่อง, ไม่ได้จ่ายเงิน — Stripe ใช้ key ปลอม)

| AC | Result | Evidence |
|----|--------|----------|
| AC-655 | pass | unit `src/core-n35-discount-dialog.test.tsx` (รวม unit เดิมของ AC-658 ได้ 6 ไฟล์ 53/53); e2e QA: role dialog ชื่อ "โค้ดส่วนลด", ปุ่มปิด `aria-label="ปิด"`, ไม่มีคำ "Close", ไม่ autofocus ช่อง, ESC คืน focus ปุ่มเปิด; 02-after-cart-closed-390.png, 03-after-cart-dialog-open-390.png |
| AC-656 | pass | unit ไฟล์เดียวกัน; e2e QA: โค้ดผิด → error ไทยใต้ช่องในกล่อง (กล่องค้าง) → ปิดกล่อง → error ในสรุป 1 ที่ → เปิดใหม่กลับเข้าใต้ช่อง; ตะกร้ามีโค้ด `GB-` → `public-promo-conflict` + ปุ่มการ์ด disabled; 04-after-cart-error-closed-390.png |
| AC-657 | pass | e2e `e2e/core-n35-discount-dialog.spec.ts` ผ่าน 1/1 (/cart และ checkout × 390/1280); 05-after-cart-applied-390.png |
| AC-658 | pass (ส่วนที่ไม่ใช้ Stripe) | e2e เดิม 15 ไฟล์: ผ่าน 45/49 — ล้ม 4 test ใน `sfui-19-button-size` (AC-56/67 ×2, AC-57 ×2) ตรงขั้นจ่ายเงินที่ต้องใช้ Stripe test จริง (key ปลอมในเครื่อง) ไม่เกี่ยวกับ dialog; `pay-27`/`pay-28` ต้องใช้ Stripe → ดูผลที่ CI (`e2e-evidence-<i>`); unit เดิม 5 ไฟล์ผ่าน |

## ภาพ
- `01-before-cart-390.png`: develop — การ์ดโค้ดสาธารณะแสดงในสรุปคำสั่งซื้อ
- `02-after-cart-closed-390.png`: PR — สรุปเหลือปุ่ม "เพิ่มโค้ดส่วนลด" + "มี 1 โค้ดให้เลือก" ไม่มีการ์ดในหน้า
- `03-after-cart-dialog-open-390.png`: กล่องกลางจอ: หัว "โค้ดส่วนลด" + ปุ่มปิด, ช่องกรอก, "เลือกโค้ดของร้าน"
- `04-after-cart-error-closed-390.png`: กรอกโค้ดผิดแล้วปิดกล่อง → error ไทยแสดงในสรุป (กฎ 217g)
- `05-after-cart-applied-390.png`: ใส่โค้ดจากช่องและจากการ์ดสำเร็จ → กล่องปิด แถวโค้ด 2 แถว ยอดลด

## Negative / edge case (นอก spec — บันทึกผล)
| กรณี | ผล |
|---|---|
| ESC / ปุ่ม `discount-dialog-close` / คลิก overlay | ปิดทุกทาง focus กลับปุ่มเปิด (pass) |
| พิมพ์ค้างแล้ว ESC แล้วเปิดใหม่ | ค่าที่พิมพ์ยังอยู่ (กฎ 217h — pass) |
| Tab 12 ครั้ง / Shift+Tab 6 ครั้ง | focus วนอยู่ในกล่อง (pass) |
| กรอกโค้ดถูก (ไม่ใช่โค้ดสาธารณะ) | กล่องปิด แถวโค้ด + `cart-discount` > 0 (pass) |
| dblclick + click การ์ดเร็วๆ | server action ใส่โค้ด 1 ครั้ง แถวเดียว focus กลับปุ่มเปิด (pass) |
| เปิดกล่องใหม่หลังใส่โค้ดการ์ด | ปุ่ม "ใช้แล้ว" disabled (pass) |
| ลบโค้ดจากสรุป (กล่องปิด) | ลบได้ทั้งสองโค้ด ไม่มี error (pass) |
| 320×640 และ 390×844 ที่ /cart และ checkout | กล่องอยู่ใน viewport, `scrollWidth ≤ innerWidth` ทั้งหน้าและกล่อง (pass) |
| checkout 390: โค้ดผิด → error ในกล่อง → ESC → error ในสรุป → การ์ดสำเร็จ → ลบ | pass |
| ตะกร้ามีโค้ด `GB-` (จำลองด้วย promotion ชื่อ `GB-…` ผ่าน Store API) | ข้อความ conflict ไทย + ปุ่มการ์ด disabled (pass) |
| ไม่มีโค้ดสาธารณะ (หลัง cache หมดอายุ) | ไม่มี `public-promo-count`, ปุ่มไม่มี `aria-describedby`, กล่องมีแค่ฟอร์ม ไม่มีหัวข้อ "เลือกโค้ดของร้าน" (pass) |
| ตะกร้ามีแฟลช → `AlertDialog` ยืนยันซ้อนบน `discount-dialog` (ชั่วคราวก่อน CORE-N36) | e2e `core-n33-public-promo-flash-confirm` ผ่าน (pass) |

## ข้อสังเกต (ไม่ใช่ defect)
- `openDiscountDialog` (`e2e/support/discount.ts`) เช็กแค่ `isVisible()` — ถ้าเรียกทันทีหลัง ESC ระหว่าง animation ปิด จะไม่กดเปิดแล้ว dialog ปิดไป; spec ปัจจุบันรอ `toHaveCount(0)` หลัง ESC จึงยังไม่ล้ม (แก้ใน CORE-N36)
- ข้อความ sr-only ของ dialog ยังพูดถึง "เลือกโค้ดของร้าน" แม้ไม่มีรายการ (ตาม spec 217b)
- หัว dialog "โค้ดส่วนลด" ซ้ำกับ label ของช่อง; "มี N โค้ดให้เลือก" นับรวมโค้ดที่ใช้แล้ว (ตาม spec 217d)
