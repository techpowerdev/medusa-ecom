# QA — XP-N4 ตาราง Payouts admin: งวดสองบรรทัด ไม่ล้นที่ 1280

PR #867 · head `f3280ff5` (จาก `train/XP-r3`) · prod build · Xendit จำลอง · admin login ด้วย `loginAdmin`

| AC / จุดตรวจ | ผล | Evidence |
|----|----|----------|
| ข้อมูลเลวสุด (ยอด 6 หลัก, งวด Nov 28–Dec 28, paid_at 10:58 PM/11:59 PM, failure_code/reference/ชื่อยาว) ที่ 1280 en/th → `scrollWidth` ≤ 1036 | pass (1036/1036) | 01-qa-worst-case-en-1280.png · 02-qa-worst-case-th-1280.png |
| กรณีที่เคยล้นบน develop (manual 6 หลัก + paid Dec 28 11:59 PM; en เดิม 1041) | pass (1036 ทั้ง en/th) | log ของ QA spec |
| งวดสองบรรทัด "<จาก> –" / "<ถึง>" อ่านง่าย แถวไม่สูงขึ้น (xendit 62px, manual 48px) ที่ 1280/1920 | pass | 01, 02 |
| regression: `xp-8b-payout-approve.spec.ts` + spec admin ที่อ้างหน้า Payouts (16 ไฟล์) | pass 90/90 | Playwright report (CI artifact `e2e-evidence-<i>`) |

หมายเหตุ: spec หน้า portal (`xp-9-portal-withdraw`, `affiliate-portal-pages`) ต้องใช้ storefront — ให้ CI ตัดสิน
