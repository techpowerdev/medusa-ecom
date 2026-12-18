# QA — XP-8b admin: ตาราง Payouts สถานะใหม่ + Approve/Reject (AC-386)

PR #860 · head `2c590de6` (ตรวจซ้ำหลังแก้ D1; รอบแรกที่ `b24996e9`) · prod build (`NODE_ENV=production` build + `medusa start`) · Xendit จำลอง (`tools/xendit-mock`, env ตาม `ci.yml`) · Stripe test mode · admin login ด้วย `loginAdmin`

| AC | ผล | Evidence |
|----|----|----------|
| AC-386 | pass | `e2e/xp-8b-payout-approve.spec.ts` 5/5 (รวม D1 en/th) · 01-qa-layout-th-1280-fixed.png · 02-qa-approve-prompt-masked.png · 03-qa-approved-processing.png · 04-qa-payout-info-not-ready-toast.png · 05-qa-xendit-rejected-toast-th.png |
| regression หน้า Payouts (รอบแรก 15 spec, 85 test) | pass (1 flaky ที่ไม่เกี่ยวกับ PR) | Playwright report (CI artifact `e2e-evidence-<i>`) |

## ผลตรวจของ qa
- สถานะครบ 7 ค่า ทั้ง en และ th ที่ 1280/1920: ป้ายและ method ถูกต้อง, ปุ่ม … มีเฉพาะแถว draft (manual) และ requested (xendit)
- **D1 (แก้แล้ว)**: ยอด 5–6 หลัก (฿98,765.43 / ฿987,654.32) + manual paid 5 หลัก + งวด 45 วัน + failure_code ยาว → `table.scrollWidth` = 1036 ที่ 1280 ทั้ง en และ th; บรรทัดย่อยไม่ขยายคอลัมน์ ("−฿15.00" และยอดสุทธิ) ค่าเต็มอยู่ใน title ("Fee/ค่าธรรมเนียม …", "Net/ยอดสุทธิ …", failure_code)
- method ใต้ป้ายสั้น (หน้าแรกมีแต่ paid/requested/draft) ที่ th 1280: "ผ่าน Xendit"/"โอนเอง" แสดงครบ ไม่ถูกตัด
- Approve (ถอนจริงผ่าน portal API ยอด ฿12,345.67): ดับเบิลคลิกทั้ง menuitem และปุ่มยืนยัน → กล่องเดียวแสดงยอดสุทธิและ "•••• 5678" → POST approve 1 ครั้ง, mock นับ create = 1 → processing โดยไม่ reload
- payout_info ไม่พร้อม (ไม่มีข้อมูล / ขาด bank_code) → toast payoutInfoRequired ไม่มีกล่องยืนยันและไม่มี request
- Reject: ไม่ใส่เหตุผล → rejected และยอดกลับมาถอนได้; 500 ตัวผ่าน; 501 ตัว → error และไม่ส่ง request
- Xendit ตอบ 400 → toast ภาษาไทยตามรหัส แถวยังรออนุมัติ แล้วอนุมัติซ้ำสำเร็จ; กดอนุมัติจากหน้าเก่าหลังถูกปฏิเสธไปแล้ว → toast notRequested ไม่มี create ไป Xendit
- ไม่พบเลขบัญชีเต็มใน DOM และใน response `/admin/affiliate/payouts*`

## ข้อสังเกต (ไม่ใช่ defect ของ PR นี้)
- แถว manual ยอด 6 หลัก + paid_at "Dec 28, 2026, 11:59 PM" ในหน้าเดียวกัน ทำให้ตาราง en ล้น 2–5px ที่ 1280 (ค่าหลัก ไม่ใช่บรรทัดย่อย) — develop `5314cb2b` ด้วยข้อมูลเดียวกันได้ 1041 เท่ากัน เป็นปัญหาเดิม ควรตั้ง follow-up แยก
- บัญชีทดสอบ `121212`: create ตอบ ACCEPTED → processing (ผล FAILED มาทาง webhook/job ของ XP-6a/XP-7)
- `affiliate-admin-affiliates.spec.ts:162` (AC-46) ล้มตอนรันรวมในเครื่องรอบแรก รันแยกแล้วผ่าน — แท็บ Affiliates ไม่ได้ถูก PR นี้แก้
