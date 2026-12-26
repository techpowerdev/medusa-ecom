# Evidence — CORE-N36 (spec 01 กฎ 218, AC-659–660) — PR #1120

QA ตรวจบน prod build ของ branch PR (793548f4) เทียบ develop 577ea7b5 จากมุมลูกค้าที่ login (หน้าตะกร้า/checkout, 320/390)
CI artifact: `e2e-evidence-<i>` (HTML report ทุก test; trace เฉพาะ test ที่ล้ม)

| AC | Result | Evidence |
|----|--------|----------|
| AC-659 | pass | unit `src/core-n36-flash-confirm-in-dialog.test.tsx` 6/6 (218a–d) + unit N33/N35 29/29 |
| AC-660 | pass | e2e `e2e/core-n33-public-promo-flash-confirm.spec.ts` 1/1; 02-after-cart-flash-confirm-390.png, 03-after-cart-code-applied-390.png |

## ภาพ
- 01-before-cart-flash-confirm-390.png — develop: AlertDialog ซ้อนบน discount-dialog
- 02-after-cart-flash-confirm-390.png — PR: หน้ายืนยันในกล่องเดียว (dialog 1, alertdialog 0)
- 03-after-cart-code-applied-390.png — ยืนยันแล้ว: ราคาแฟลชหาย รวมค่าสินค้า ฿1,000 ส่วนลด −฿100 รวม ฿910
- 04-after-cart-flash-confirm-320.png — 320 ไม่ล้น
- 05-after-checkout-code-applied-390.png — หน้า checkout ยืนยันแล้วยอดถูก

## ตรวจเพิ่ม (QA)
| กรณี | ผล |
|------|----|
| Tab/Shift+Tab อยู่ในกล่อง (ใช้โค้ด ↔ ยกเลิก) | pass |
| ESC / ยกเลิก / Enter ที่ยกเลิก → กลับรายการ ไม่มี request, focus การ์ดเดิม, ราคาแฟลชคง | pass |
| คลิกนอกตอนหน้ายืนยันไม่ปิด / ตอนหน้ารายการปิด / เปิดใหม่เริ่มหน้ารายการ | pass |
| กดยืนยันรัว 3 ครั้ง (ตะกร้า) / dblclick (checkout) → action 1 ครั้ง แถวโค้ด 1 แถว | pass |
| ตะกร้าไม่มีแฟลช → ใส่ทันทีไม่มีหน้ายืนยัน | pass |
| โค้ด GB- ในตะกร้า → ปุ่มการ์ดปิด + ข้อความ conflict | pass |
| 320/390 ไม่ล้นแนวนอน | pass |
| โค้ดถูกปิดระหว่างหน้ายืนยัน → error ใต้การ์ด กล่องยังเปิด | pass (UI) — พบ D-1 |

## Defect ที่พบ (นอก scope PR)
- D-1 (backend เดิม): ใส่โค้ด inactive ผ่าน `POST /store/carts/:id/promotions` ตอบ 200 แต่ตัดโปรแฟลชทิ้ง → ตะกร้าราคาเต็มโดยไม่มีโค้ด
  (คืนเมื่อส่ง `promo_codes: []`) — ตั้ง follow-up
