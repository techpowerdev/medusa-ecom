# Evidence — LINE-N11 (spec 11 กฎ 26, AC-370)

PR #837 · head `24c7668d7` · qa 2026-12-15 · prod build (`medusa start` + `next start`) ใช้ env เดียวกับ CI (LINE verify จำลอง, stub LIFF)

| AC | Result | Evidence |
|----|--------|----------|
| AC-370 (1) `line-complete-form` ตำแหน่ง/ความกว้างเท่า `login-page` (≤ 1px) ที่ 1280/375 | pass | ac370-store-complete-1280.png, ac370-store-complete-375.png |
| AC-370 (1) เพิ่มเติม: ขั้นรหัส / error ยังอยู่แนวเดียวกับ login | pass | ac370-store-code-step-1280.png, ac370-store-code-error-375.png |
| AC-370 (2) portal `affiliate-line-complete-form` อยู่กลางจอ (≤ 1px) ที่ 1280 | pass | ac370-affiliate-complete-1280.png |
| AC-370 (3) ไม่มี scroll แนวนอนทั้งสองหน้าที่ 1280/375 | pass | `e2e/line-n11-complete-layout.spec.ts` 4/4 |
| AC-370 (4) e2e เดิม `line-6b-signup`, `line-n8-otp-confirm-recover`, `line-6c-liff-state` | pass | 16/16 passed |

## ผลรัน
- `E2E_SAVE_EVIDENCE=1 playwright test --project=chromium e2e/line-n11-complete-layout.spec.ts` → 4 passed
- `playwright test --project=chromium e2e/line-6b-signup.spec.ts e2e/line-n8-otp-confirm-recover.spec.ts e2e/line-6c-liff-state.spec.ts` → 16 passed

## วัดเพิ่ม (probe ของ qa ไม่ commit) — boundingBox ของ `line-complete-form` เทียบ `login-page`
| ความกว้างจอ | login-page | ขั้นอีเมล | error อีเมลว่าง | ขั้นรหัส | รหัสผิด | scroll แนวนอน |
|---|---|---|---|---|---|---|
| 1280 | x 424, y 192, w 384 | 424/192/384 | 424/192/384 | 424/192/384 | 424/192/384 | ไม่มี |
| 375 | x 56, y 144, w 263 | 56/144/263 | 56/144/263 | 56/144/263 | 56/144/263 | ไม่มี |

## Negative / edge (นอก spec)
- กด "ยืนยันและสมัครสมาชิก" สองครั้งติดกันด้วย OTP ที่ถูก → เข้า `/th/account` และมี customer อีเมลนั้น 1 แถว (1280 และ 375)
- cookie `_line_pending` ค่าไม่ถูกต้องแล้วส่งอีเมล → `/th/account?line_error=expired` เห็น `line-login-error` และไม่มี scroll แนวนอน
- portal: diff ไม่แตะไฟล์ของ portal; spec วัดกลางจอที่ 1280 และวัดว่าไม่มี scroll แนวนอนที่ 375

## หมายเหตุ
- ในรูปขั้นรหัส ปิดทับช่องอีเมล ช่องรหัส และ `line-complete-code-sent` (ข้อความที่แสดงอีเมล) แล้ว ไม่มีอีเมลหรือ OTP ในรูป
- Playwright HTML report (screenshot ทุก step) อยู่ใน CI artifact `e2e-evidence-<i>` ของ PR #837; trace เก็บเฉพาะ test ที่ล้ม (ADR-037)

## Defects
ไม่มี
