# QA XP-N20 — แสดงภาษีหัก ณ ที่จ่าย (admin + portal)

PR #943 · head 4f42bc46 (qa รอบแรก 18efa339; รอบ 2 ตรวจ D2 ซ้ำ) · spec `docs/spec/12-affiliate-xendit-payout.md` กฎ 43f, AC-440
สภาพแวดล้อม: prod build (backend `NODE_ENV=production` + `medusa start`, storefront `next build` + `start`), Xendit จำลอง (`tools/xendit-mock`),
ตั้งอัตรา global "0" ก่อนรัน e2e เดิม (XP-N23 ยังไม่เข้า) · Playwright HTML report: CI artifact `e2e-evidence-<i>`

| AC | Result | Evidence |
|----|--------|----------|
| AC-440 admin drawer อัตราภาษี (ค่าไม่ถูกต้องไม่ส่ง / บันทึก / แก้) | pass | qa-1-admin-wht-drawer-error.png · e2e `xp-8a` AC-440 |
| AC-440 admin ตาราง Payouts บรรทัดย่อยภาษี ไม่ล้นที่ 1280 (en/th) | pass | e2e `xp-8b` AC-440 + D1 en/th (ยอดที่คาดคิดจากสูตร) + qa รอบแรก (th, 6 หลัก) |
| AC-440 admin prompt Approve / Mark paid แสดงภาษี + ยอดสุทธิ | pass | qa-3-admin-approve-prompt-th.png · e2e `xp-8b` AC-440 |
| AC-440 portal การ์ด/dialog แถว "ภาษีหัก ณ ที่จ่าย <rate>%" + ส่ง `expected_wht_amount` | pass | qa-4-portal-dialog-wht-275.png · e2e `xp-9` AC-440 |
| AC-440 ยอดถึงขั้นต่ำแต่ภาษี + ค่าธรรมเนียม ≥ ยอด → `no_net` (owner Q1) | pass | qa-5-portal-no-net.png · e2e `xp-9` AC-440 |
| AC-440 portal แถว payout แสดงภาษี (xendit: ภาษี · ค่าธรรมเนียม · เข้าบัญชี / manual: ภาษี · เข้าบัญชี / แถวก่อน XP-N19 คงเดิม) ไม่ล้นที่ 375/1280 | pass | qa-6-portal-payout-row-wht.png · e2e `xp-9` AC-440 (step แถว payout) |
| AC-440 Vitest `withdraw-card` + i18n parity en/th | pass | Vitest 69 ผ่าน, unit admin lib 104 ผ่าน, key en/th ครบ |

## ผล e2e
- `xp-8a-payout-settings`, `xp-8b-payout-approve`, `xp-9-portal-withdraw`: 16/16 ผ่าน
- spec อื่นที่อ้างหน้าที่แก้ (17 ไฟล์): 88/89 ผ่าน — ล้ม `kyc-6c-payee-profile` AC-428 (D1: ไม่ส่ง `expected_wht_amount`, ไฟล์ไม่อยู่ในรายการ XP-N23)
- รอบ 2 (head 4f42bc46): `xp-8b-payout-approve`, `xp-9-portal-withdraw`, `affiliate-portal-pages` 16/16 ผ่าน; ป้ายค่าธรรมเนียมใน drawer ไม่มี `*`

## Negative / edge case
- drawer: 35.01 / 36 / -1 → "Must be from 0 to 35"; 3.001 → ข้อความทศนิยม; abc → ข้อความตัวเลข; ล้างค่าที่ตั้งแล้ว → required — ไม่มี request ทุกกรณี
- 35 บันทึกได้; แก้ 35 → 2.75 dblclick Save = POST 1 ครั้ง ค่าธรรมเนียมคงเดิม; "03" บันทึกเป็น "3"
- ROUND_DOWN: 999.99 × 2.75% = ฿27.49, สุทธิ ฿957.50; 123,456.78 × 2.75% = ฿3,395.06, สุทธิ ฿120,046.72 (admin th + อนุมัติผ่าน mock → processing, snapshot ตรง)
- portal dblclick ยืนยัน = คำขอเดียว
- อัตราเปลี่ยนระหว่างเปิด dialog (3% → 5%) → ข้อความยอดเปลี่ยน + dialog แสดงภาษี ฿50 / สุทธิ ฿935 → ยืนยันอีกครั้งสำเร็จ
- ขอบ net = 0 พอดี (฿500, 3%, fee 485) → `no_net`; net 0.01 (fee 484.99) → มีปุ่ม ยอดเข้าบัญชี ฿0.01

## ข้อค้นพบ
- D1: `e2e/kyc-6c-payee-profile.spec.ts` `requestWithdrawal` ไม่ส่ง `expected_wht_amount` → 400 — ต้องเพิ่มในงาน XP-N23
- D2 (แก้แล้วใน 4f42bc46): แถว payout ของ portal แสดง `affiliate-payout-wht` — ฿999.99 อัตรา 2.75% fee 15 → "ภาษีหัก ณ ที่จ่าย ฿27.49 · ค่าธรรมเนียม ฿15 · เข้าบัญชี ฿957.50"; manual ฿1,000 → "ภาษีหัก ณ ที่จ่าย ฿27.50 · เข้าบัญชี ฿972.50"
- N1: drawer ส่ง POST เมื่อค่าเท่าเดิมแต่เขียนต่างรูป ("3.0" กับ "3") — ไม่มีผลต่อข้อมูล
- N2 (nit): ที่ 375 ป้ายกับยอดในบรรทัดย่อยตัดคนละบรรทัด (เช่น "ค่าธรรมเนียม" / "฿15") — ไม่ล้น อ่านได้; เสนอใส่ `whitespace-nowrap` ต่อคู่
