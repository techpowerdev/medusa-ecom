# QA — PAY-38c (PR #798) ตรวจสต็อก/flash ซ้ำระหว่างแสดง QR พร้อมเพย์

Spec: `docs/spec/06-payments-stripe.md` กฎข้อ 38i / AC-319–320 · prod build PR `bbbfe458` (แตกจาก develop `2d58ae1d`) · Stripe test mode + stripe listen (event ชุด ci.yml) · fault proxy ระหว่าง storefront กับ backend

**ผล: ผ่านทุกข้อ ไม่พบ defect** · ทำซ้ำบั๊กเดิมบน develop ได้

| AC / เคส | ผล | หลักฐาน |
|---|---|---|
| develop: B ซื้อชิ้นสุดท้ายระหว่าง QR ของ A แสดง → 35 วินาทีต่อมา QR ยังอยู่; A จ่ายแล้ว PI `succeeded` ไม่มี order Medusa สั่งคืนเงิน | ยืนยันบั๊ก | 01-develop-qr-still-shown-after-sold-out.png |
| AC-320 (ก) 1280: QR หายใน ~14 วินาที + `STOCK_CHECK_QR_CANCELED_MESSAGE`, PI `canceled`, `latest_charge` null, ไม่มี refund/order, ไม่เปิด QR เอง | ผ่าน | 02-pr-1280-qr-canceled-sold-out.png |
| AC-320 (ก) 375 | ผ่าน | 03-pr-375-qr-canceled-sold-out.png |
| กดปุ่มอีกครั้งหลังยกเลิก: ของยังหมด → ตรวจ 1 ครั้ง ไม่เปิด QR; เติมสต็อกแล้ว → QR ใหม่ | ผ่าน | log qa |
| QR ค้าง 62 วินาที ของพอ → ตรวจ 4 ครั้งห่าง 15 วินาที จ่ายได้ไป confirmed | ผ่าน | log qa |
| จำนวนการตรวจ 1 ครั้ง/15 วินาที ไม่ตรวจเมื่อไม่มี QR | ผ่าน | log qa |
| backend ล่มสั้น ~25 วินาที → ล้ม 1 ครั้ง QR ยังอยู่ | ผ่าน | log qa |
| ตรวจไม่ได้ 3 ครั้งติด (~45 วินาที) → QR หาย + `STOCK_CHECK_QR_FAILED_MESSAGE`, PI `canceled` | ผ่าน | 04-pr-stock-check-failed-3x.png |
| backend ล่มต่อเนื่องรวมตอนยกเลิก → QR หาย + `STOCK_CHECK_FAILED_MESSAGE` (ยกเลิกไม่ยืนยัน) ตามกฎ 38i(3)/(6) | ผ่าน | log qa |
| AC-320 (ข) จ่ายระหว่างผลตรวจ `blocked` ถูกค้าง + เติมสต็อก → order, PI `succeeded`, ไม่มี refund | ผ่าน | regression |
| จ่ายพร้อมกับที่ระบบเจอว่าหมด (ไม่เติมสต็อก) → ไม่ยกเลิก PI, `promptpay-awaiting-order` ไม่มีข้อความสต็อก แล้วทางคืนเงินเดิมทำงาน | ผ่าน | log qa |
| flash `total_cap` เต็มระหว่าง QR → QR หาย PI เดิม `canceled`, ข้อความ FLASH_SOLD_OUT, ยอดคิดใหม่, `review-payment-reset-notice` (ไม่ renew อัตโนมัติ ตาม 38i(4)) | ผ่าน | 05-pr-flash-cap-recalculated.png |
| AC-320 (ค) regression 39 test (pay-38c, payments, promptpay already-paid/race/fallback-cap, pay-29 ×2, pay-27, pay-11, pay-28, pay-15, core-95, sfui-19) | ผ่าน | ผล e2e |
| AC-319 unit | ผลของ builder (vitest 2956) | `docs/evidence/r59/PAY-38c-tests.txt` |

## ข้อสังเกต (ไม่ใช่ defect)
- regression รอบแรกล้ม 25 ตัวตรงช่วง network สะดุด รัน `--last-failed` แล้วผ่านทั้งหมด
- backend ล่มต่อเนื่องรวมตอนยกเลิก: QR ถูกซ่อนแต่ PI ยัง `requires_action` ลูกค้าที่สแกนไว้ก่อนยังจ่ายได้ → ตาข่ายคืนเงินกฎ 7 (ตาม spec)
- screenshot mask อีเมลแล้ว
