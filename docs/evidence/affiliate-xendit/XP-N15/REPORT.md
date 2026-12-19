# QA XP-N15 — PR #896 (head fd9a3d55)

Spec: `docs/spec/12-affiliate-xendit-payout.md` กฎ 38, 37e, 35 · AC-415
สภาพแวดล้อม: prod build ตาม `ci.yml`, DB/Redis แยกของ qa, `tools/xendit-mock` (ไม่เรียก Xendit จริง), Stripe key ปลอมแบบ CI, Chromium `--workers=1`

| AC | Result | Evidence |
|----|--------|----------|
| AC-415 (admin กฎ 38(a), 37e) | pass | 04-ac415-admin-toast-en.png, 05-ac415-admin-toast-th.png |
| AC-415 (portal กฎ 38(b), 35) | pass | 01-ac415-dialog-pair-notice-error-375.png, 02-ac415-dialog-error-only-320.png, 03-ac415-dialog-unavailable-375.png |
| AC-414, AC-388, AC-402, AC-413, AC-410 (regression) | pass | e2e `xp-8b-payout-approve` + `xp-9-portal-withdraw` ผ่าน 12/12 (`--workers=1`) |

## ผลตรวจ
1. toast ของ admin เกินเพดาน (PromptPay สุทธิ ฿1,000,000 → เปลี่ยนเป็นธนาคาร → Approve) ตรวจ `lng=en`, `lng=th` และ `lng=th` + locale th-TH: เพดานแสดงเป็น "฿700,000.00"
   ไม่มี "700000" ดิบ ไม่มี THB/บาท ไม่มี `{{` และมี ฿ ตัวเดียว; รูปแบบตรงกับตาราง Payouts หน้าเดียวกัน ("฿1,000,000.00", "−฿15.00"); แถวยัง requested, mock ไม่ถูกเรียก
2. error ใน dialog ของ portal ที่ 375/320/1280 (`Range.getClientRects`): `amount_changed` ทั้งแบบคู่ notice `above_maximum` และแบบ error อย่างเดียว → "ตรวจสอบ" อยู่บรรทัดเดียว;
   `unavailable` (จำลองโดยเขียน reason ของ server action ใหม่ใน browser) → "ภายหลัง" ไม่ถูกตัด; ไล่ความกว้าง 300–480 ทีละ 5px ไม่พบการตัดคำ;
   ชุดเปรียบเทียบที่ลบ U+2060 ถูกตัดที่ 360–390 (ยืนยันว่าวิธีวัดจับการตัดได้จริง); ไม่ล้นแนวนอน ไม่มีอักขระแปลกที่มองเห็น ไม่มี page error
3. ข้อความที่ copy จาก error (selection + clipboard) มี U+2060 ติดไป 1 ตัว (ดู N1)

## Defect
- ไม่พบ

## ข้อสังเกต (ไม่ใช่ defect)
- N1: ข้อความที่ผู้ใช้ copy จาก error มี U+2060 ที่มองไม่เห็นติดไป วางแล้วค้นหา "ตรวจสอบ"/"ภายหลัง" แบบตรงตัวจะไม่เจอ; ไม่กระทบการแสดงผล (ผลที่คาดไว้ของกฎ 38(b))
- N2: notice `above_maximum` ที่ 375 ตัดบรรทัดก่อนคำสุดท้าย "ร้าน" ทำให้บรรทัดสุดท้ายเหลือคำเดียว — ตัดตรงขอบคำ ไม่ผิดกฎ 38 (PR ระบุไม่แก้)

## วิธีทำซ้ำ
- `playwright test e2e/xp-9-portal-withdraw.spec.ts e2e/xp-8b-payout-approve.spec.ts --project=chromium --workers=1` → 12 passed
- spec ของ qa ไม่ได้ commit: 14 test (portal 3 ความกว้าง × 3 กรณี, ไล่ความกว้าง, ชุดเปรียบเทียบ, admin 3 locale)
- Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #896
