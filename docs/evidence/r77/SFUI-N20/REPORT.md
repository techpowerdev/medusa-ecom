# QA SFUI-N20 (#1137) — focus ของ AlertDialog ยกเลิกการเชื่อม LINE

ทดสอบบน prod build head `b83a4f3e` + LINE verify mock และ stub LIFF แบบ CI (`tools/line-mock/server.mjs`, NEXT_PUBLIC_LIFF_STUB=true)

| AC | Result | Evidence |
|----|--------|----------|
| AC-688 (customer `/th/account/profile`) | pass | sfui-n20-customer-dialog-focus.png, sfui-n20-customer-focus-returned.png |
| AC-688 (affiliate `/th/affiliate/profile`) | pass | sfui-n20-affiliate-dialog-focus.png |

- e2e ของ PR: `line-7-profile-link` + `line-8b-portal-profile-link` pass 13/13; unit `src/sfui-n20-line-unlink-dialog-focus.test.tsx` pass 8/8 (บน tree ที่ไม่มีโค้ดแก้ล้ม 4/8)
- QA e2e (customer และ affiliate): คลิก `line-unlink-button` → `role=alertdialog`, focus ที่ `line-unlink-cancel` → Tab/Shift+Tab 6 ครั้ง focus อยู่ใน dialog → Esc ปิด → focus กลับ `line-unlink-button` ยังเชื่อม LINE อยู่ → Enter เปิดใหม่ → "ไม่ยกเลิก" → focus กลับปุ่มเปิด → Space เปิดใหม่ → Enter ที่ "ไม่ยกเลิก" → focus กลับปุ่มเปิด

## Negative/edge
- dblclick ปุ่มยืนยัน: server action ถูกส่ง 1 ครั้ง ยกเลิกการเชื่อมสำเร็จ dialog ปิด
- ข้อสังเกต: หลังยกเลิกการเชื่อมสำเร็จ ปุ่มเปิดหายไป focus จึงตกที่ `body` — กฎ 133 ไม่ได้กำหนด (follow-up)

HTML report + trace (เฉพาะ test ที่ล้ม): CI artifact `e2e-evidence-<i>`
