# QA XP-N26 — PR #953 (spec 12 AC-455)

ตรวจที่ head `8b6f54bd` (`feat/XP-N26-portal-payout-nowrap`, base `feature/xendit-payout`) บน prod build
(`NODE_ENV=production medusa build` + `medusa start`, `next build` + `next start`), Xendit จำลอง (`tools/xendit-mock`) — ไม่เรียก Xendit จริง · รวม merge ผ่าน train r63

| AC | Result | Evidence |
|----|--------|----------|
| AC-455 | pass | `e2e/xp-9-portal-withdraw.spec.ts` 8/8 ผ่าน (test `AC-455: แถว payout ยอดมีทศนิยม (฿999.99 อัตรา 2.75%) …` + step AC-455 375/1280 ใน AC-440); ac455-payout-rows-375.png, ac455-payout-rows-1280.png; Playwright report ใน CI artifact `e2e-evidence-<i>` |

## สิ่งที่ตรวจ
- e2e ในเครื่อง: `xp-9-portal-withdraw.spec.ts` ผ่าน 8/8 (chromium, 1 worker)
- ตรวจด้วยตาด้วยข้อมูลสังเคราะห์ อัตราภาษี 2.75% ค่าธรรมเนียม 15 จำนวน 3 แถว: ฿999.99 (รอแอดมินอนุมัติ — ภาษี ฿27.49 เข้าบัญชี ฿957.50),
  ฿1,009.09 (โอนแล้ว — ภาษี ฿27.74 เข้าบัญชี ฿966.35), ฿123,456.78 (โอนแล้ว — ภาษี ฿3,395.06 เข้าบัญชี ฿120,046.72)
  - 375px และ 1280px: ทั้ง 9 คู่ "ภาษีหัก ณ ที่จ่าย/ค่าธรรมเนียม/เข้าบัญชี" มี `top` ของยอดต่างจาก rect สุดท้ายของป้าย = 0px และป้ายไม่ถูกตัดบรรทัด;
    `scrollWidth − clientWidth` = 0; `affiliate-payout-status` ไม่ถูกตัด
- ยืนยันว่า test จับ regression ได้: ที่ 375 ปิด `whitespace-nowrap` (จำลองโค้ดก่อนแก้) → "เข้าบัญชี" ตกบรรทัดทุกแถว (gap 16px)
  และป้าย "ค่าธรรมเนียม" ถูกตัดกลางคำ — ตรงกับ nit N2 ใน XP-N20

## Defect
ไม่มี (AC-455 ผ่าน)

## ข้อสังเกต (นอก AC)
- 320px: หน้าล้นแนวนอน 13px (ตารางกว้าง 333px) จาก `whitespace-nowrap` ต่อคู่ — ถ้าปิด nowrap ได้ 0px; AC กำหนด 375/1280 จึงไม่นับเป็น defect
  ถ้าจะรองรับ 320 ใช้ทางสำรองใน spec (U+00A0 ระหว่างคำสุดท้ายของป้ายกับยอด) — เสนอเป็น follow-up
- ของเดิม: ที่ 375 คอลัมน์ "งวด" ตัดเป็น 5 บรรทัดต่อแถว (ไม่อยู่ในขอบเขต PR นี้)
