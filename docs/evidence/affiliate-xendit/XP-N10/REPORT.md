# QA XP-N10 — PR #889 (head 6f028f75)

spec: docs/spec/12-affiliate-xendit-payout.md กฎ 31, 33, 34 · AC-407, AC-408
สภาพแวดล้อม: prod build (backend NODE_ENV=production, storefront next start), Xendit จำลอง, key ปลอมตาม ci.yml

| AC | Result | Evidence |
|----|--------|----------|
| AC-407 | pass | Vitest withdraw-card.test.tsx 40/40, sfui-21 static 19/19, e2e xp-9 5/5 · 01-confirm-notice-above-maximum-375.png, 02-confirm-notice-above-maximum-1280.png, 03-confirm-notice-in-progress-375.png |
| AC-408 | pass | backend unit affiliate-withdrawal-review 14/14, e2e xp-8b 5/5 · 04-confirm-destination-nbsp-320.png, 05-admin-approve-prompt-nbsp-en-1024.png |

e2e อื่นที่อ้างหน้า/testid เดียวกัน: admin-row-menu-escape, admin-row-menu-return-focus, admin-table-long-text, affiliate-admin-payout-create, affiliate-admin-payouts, affiliate-admin-row-actions — 27/27 pass

## negative / edge (ตรวจเพิ่ม)
| กรณี | ผล |
|------|----|
| above_maximum หลังยอดเปลี่ยน 375/1280 | pass — มี error "ยอดเปลี่ยน" + notice destructive มี icon, ไม่มีปลายทาง/"โอนเข้า …", ไม่ล้นแนวนอน |
| in_progress (แท็บที่สองส่งคำขอก่อน) | pass — มี alert เดียว (notice in_progress), payout ใน DB 1 แถว |
| payout_info ถูกลบระหว่างเปิด dialog | pass — มี alert เดียว (notice payout_info) |
| below_minimum (entry ถูกถอนออกระหว่างเปิด dialog) | pass — error amount_changed คู่กับ notice below_minimum (ไม่ใช่เหตุคู่ตามกฎ 33(a)) |
| force click ปุ่มยืนยันที่ disabled (ทุกกรณีข้างบน) | pass — ไม่มี server action เพิ่ม |
| สี notice เทียบกับ error | pass — description/root/svg/พื้น/เส้นขอบ เท่ากันทุกค่า |
| portal ธนาคารชื่อยาว 320/375 ("••••" กับ 4 ตัวท้าย) | pass — บรรทัดเดียวกันทั้งตอนปกติและตอนบังคับแคบ 1px; control แบบช่องว่างธรรมดาแยกบรรทัด |
| admin prompt ธ.ก.ส. en 1024/768/375, th 1024/375 | pass — บรรทัดเดียวกันทั้งตอนปกติและตอนบังคับแคบ 1px; control แยกบรรทัด; ไม่มีเลขบัญชีเต็ม |

## defect
- ไม่มี defect ที่ต้องแก้ก่อน merge
- N1 (follow-up ถ้อยคำ): error amount_changed ที่แสดงคู่กับ notice above_maximum/below_minimum บอกให้ "ยืนยันอีกครั้ง" ขณะที่ปุ่มยืนยัน disabled — ตรงตามกฎ 33(a) ให้ planner พิจารณา

screenshot ไม่มีเลขบัญชีเต็ม อีเมล หรือ token
