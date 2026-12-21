# QA KYC-10a — ลบฟอร์มข้อมูลรับเงินเดิมของแอดมิน (spec 13 AC-433 ข้อ KYC-10a)

PR #937 · head b7f76929 · base feature/xendit-payout · 2026-12-21
สภาพแวดล้อม: backend prod build (`NODE_ENV=production`, ไม่มี "Development Mode") + Xendit/LINE จำลอง; DB/Redis แยกของ qa; ข้อมูลสังเคราะห์
ตรวจทั้ง admin `lng=en` และ `lng=th`

| AC | Result | Evidence |
|----|--------|----------|
| AC-433: เมนู … ของแถว Affiliates มี "Payee profile" ไม่มี "Payout info" (en/th) | pass | ac433-en-row-menu.png, ac433-th-row-menu.png; e2e `affiliate-admin-affiliates`, `affiliate-admin-row-actions` + QA spec (en/th) |
| AC-433: Escape ปิด Payee profile → focus กลับปุ่ม … ของแถว (en/th) | pass | ac433-th-payee-drawer.png; e2e `admin-row-menu-return-focus` (AC-52 affiliates) + QA spec (en/th, เปิด-ปิดซ้ำ 2 รอบ) |
| AC-433: toast `payouts.errors.payoutInfoRequired` เมื่อสร้าง payout ให้ affiliate ที่ไม่ verified เป็นข้อความที่แปลแล้ว ไม่ใช่ข้อความดิบ (en/th) | pass | ac433-th-toast-create.png; QA spec + `affiliate-admin-payout-create` |
| AC-433: ตั้ง withdrawal fee (xp-8a) ได้ และไม่มีที่ไหนใน admin ให้กรอกบัญชีรับเงินแทน affiliate | pass | ac433-th-withdrawal-fee.png; e2e `xp-8a-payout-settings` + QA spec |

## ผล test
- e2e ของ branch: affiliate-admin-affiliates, admin-row-menu-return-focus, affiliate-admin-row-actions, xp-8a-payout-settings — ผ่าน 9/9
- regression: admin-i18n-affiliate (en/th), kyc-7a-admin-payee, affiliate-admin-payout-create, admin-row-menu-escape — ผ่าน 9/9
- QA spec (en+th, `--trace on`) — ผ่าน 6/6
- Playwright HTML report/trace ของ CI: artifact `e2e-evidence-<i>`

## Negative/edge case
| กรณี | ผล |
|------|----|
| กด Save ของฟอร์มสร้าง payout ซ้ำ (dblclick) ให้ affiliate ที่ไม่ verified | pass — toast เดิม และ DB ไม่มี payout ของ affiliate นี้ |
| Mark paid payout draft ของ affiliate ที่ไม่ verified | pass — toast payoutInfoRequired (en/th) และยังเป็น draft |
| เปิด/ปิด Payee profile ซ้ำ 2 รอบ + กด Escape ซ้ำหลังปิด | pass — ไม่มี dialog ค้าง, focus ยังอยู่ที่ปุ่ม … |
| dblclick Save ค่าธรรมเนียม | pass — POST 1 ครั้ง, GET ได้ค่าใหม่ |

## ข้อบกพร่อง (minor — ไม่ทำให้ AC ล้ม; ส่งต่อ KYC-10b)
- D1: `affiliates.subHeading` en "Approve applicants and manage payout info." / th "อนุมัติผู้สมัครและจัดการข้อมูลรับเงิน" — ยังสื่อว่าแอดมินจัดการข้อมูลรับเงินได้ (ขัดกฎ 22)
- D2: `payouts.errors.aboveMaximum` en "…or change the payout info." / th "…หรือเปลี่ยนข้อมูลรับเงิน" — ชี้ให้แอดมินเปลี่ยนข้อมูลรับเงินซึ่งไม่มีที่ให้เปลี่ยนแล้ว
- ข้อสังเกต (เดิมของ Medusa): ระหว่างที่ FocusModal เปิด toast กดปุ่มปิดไม่ได้ (Radix ตั้ง `pointer-events: none` ทั้ง body)
