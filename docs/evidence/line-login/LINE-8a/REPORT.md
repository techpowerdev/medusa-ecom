# QA LINE-8a — PR #819 (QA บน head cac92f9e)
Spec: docs/spec/11-line-login.md (AC-340, 344, 351, 355 ส่วน portal; กฎ 7, 12, 13, 15, 20; spec 05 กฎ 12–13)

| AC | Result | Evidence |
|----|--------|----------|
| AC-340 | pass | e2e line-8a-portal (4 test) + mobile-02-portal-line-complete.png, mobile-03-portal-otp-wrong.png, desktop-04-portal-email-exists.png |
| AC-344 | pass | e2e line-8a-portal (2 test: deep link /th?liff.state → /th/affiliate/line/programs → /th/affiliate/programs, liffId เดียวกับร้าน; LINE ใหม่ → หน้าสมัคร) |
| AC-351 | pass | e2e line-8a-portal (สมัคร affiliate ได้, customer ยังล็อกอินด้วยรหัสผ่านได้, identity LINE ไม่มี customer_id) |
| AC-355 (portal) | pass | e2e line-8a-portal (friendFlag true → line_friend = true; getFriendship throw → ล็อกอินได้ ไม่ส่ง friend_flag) |

## วิธีรัน
prod build ทั้งสองฝั่ง env แบบ CI job storefront-e2e (backend :9175, storefront :8175, verify จำลอง tools/line-mock :4175, DB แยก ไม่มี Redis)
`npx playwright test e2e/line-8a-portal.spec.ts --project=chromium` → 10 passed; `--repeat-each=3` → 30 passed
regression 21 ไฟล์ที่อ้างหน้า portal/LINE/ฟอร์ม → 98/99 (sfui-24c AC-202(e) ต้องใช้ Stripe webhook จริง ไม่มีในเครื่อง ต้องดูผลใน CI)
CI artifact: e2e-evidence-<i> (report ทุก test, trace เฉพาะ test ที่ล้ม)

## Negative/edge (นอก spec)
- ปุ่ม LINE ของ portal ที่ 375px: เห็นปุ่ม สูง 36px ไม่มี scroll แนวนอน (mobile-01-portal-login-line-button.png) — pass
- รหัสแนะนำซ้ำ → ข้อความไทยระดับฟอร์ม ค่าในช่องคงอยู่ ไม่มี session — pass
- อีเมลผิดรูป / OTP ผิด → ข้อความไทยใต้ช่อง — pass
- สมัคร emailpass ด้วยอีเมลที่เป็น affiliate LINE อยู่แล้ว → "อีเมลนี้มีบัญชีแอฟฟิลิเอตอยู่แล้ว …" (ไม่ใช่ fallback) — pass
- 20a: customer ที่ล็อกอินด้วย LINE แล้วเข้า portal ด้วย LINE เดียวกัน → ไม่มีขั้นอีเมล สมัครได้ identity มีทั้ง customer_id และ affiliate_id; `_medusa_jwt` ไม่เปลี่ยน — pass
- 20b: LINE customer + affiliate emailpass อีเมลเดียวกัน → email_exists ข้อความไทย session ร้านยังอยู่ — pass
- session แยก: login ร้านไม่ได้ `_affiliate_jwt`; login portal ไม่ได้ `_medusa_jwt` — pass
- portal + intent=link → ล้มทันที ไม่โหลด LIFF — pass
- กดส่งซ้ำ (dblclick + Enter) → server action 1 ครั้ง ได้ affiliate 1 แถว — pass
- เปิด complete โดยไม่มี pending → expired (ไทย); `line_error` ค่าที่ไม่รู้จักไม่แสดง — pass
- 13a: session portal emailpass แล้ว LINE คนใหม่ล็อกอิน → `_affiliate_jwt` เดิมถูกล้าง — pass
- ยกเลิก login LINE → error ไทย + ปุ่มลองใหม่ ไม่มี pending — pass
- **เครื่องใช้ร่วม: pending ของคนก่อนค้างหลังคนถัดไปล็อกอินและออกจากระบบ → สมัคร affiliate บน identity ของคนก่อนได้ — FAIL บน cac92f9e (D1)** (desktop-05-shared-device-pending-leak.png) — แก้ใน commit ตาม qa ของ PR นี้ (ดู PR body)
- console error: 0

## ข้อบกพร่อง
- D1 (สำคัญ): `loginAffiliateWithLine` ทางสำเร็จและ `affiliateLogout` ไม่ลบ `_line_affiliate_pending` — ฝั่งร้าน (`loginWithLine`, `signout`) เป็นแบบเดียวกัน
- N1: บน `/th/affiliate/login` ปุ่ม LINE อยู่ในฟอร์ม login เท่านั้น ฝั่งฟอร์มสมัครไม่มีปุ่ม
- N2: รหัสแนะนำซ้ำแสดงเป็น error ระดับฟอร์ม (เหมือนฟอร์มสมัครเดิมของ portal)
