# QA LINE-6c — รับ liff.state บนหน้าแรก + เครื่องใช้ร่วม + สถานะเพื่อน OA
spec: docs/spec/11-line-login.md (กฎ 12a–12d, 12h, 13a, 15) · PR #812 · QA บน head b3b3def6

| AC | Result | Evidence |
|----|--------|----------|
| AC-342 | pass | 01-liff-state-loading.png, 02-deeplink-pdp-logged-in.png · e2e/line-6c-liff-state.spec.ts (AC-342 ×2) |
| AC-343 | pass | 05-home-no-liff-desktop.png · e2e/line-6c-liff-state.spec.ts (AC-343) + e2e/line-6c-liff-loading.unit.spec.ts |
| AC-349 | pass | 03-shared-device-account-b.png, 04-shared-device-cart-empty.png · e2e/line-6c-liff-state.spec.ts (AC-349 ×3) |
| AC-355 | pass | e2e/line-6c-liff-state.spec.ts (AC-355 ×3, อ่าน provider_identity.user_metadata) + vitest liff-client.test.ts/line-auth.test.ts (ส่วน portal อยู่ใน LINE-8a) |

## วิธีรัน
prod build ทั้งสองฝั่งด้วย env แบบ job storefront-e2e (NEXT_PUBLIC_LINE_LOGIN_ENABLED=true, NEXT_PUBLIC_LINE_LIFF_ID=e2e-liff-id,
NEXT_PUBLIC_LIFF_STUB=true, LINE_API_BASE_URL → tools/line-mock/server.mjs, ALLOW_TEST_PROVIDERS=true, Stripe test mode, ไม่มี Redis)
backend :9172 (medusa start จาก .medusa/server), storefront :8172 (next start), verify จำลอง :4172, DB medusa_qa_line6c (migrate + seed)
playwright --project=chromium e2e/line-6c-liff-state.spec.ts → 9 passed
playwright --project=unit e2e/line-6c-liff-loading.unit.spec.ts e2e/sfui-21-consistency.unit.spec.ts → 22 passed
vitest src/lib/data/line-auth.test.ts src/lib/line/liff-client.test.ts → 26 passed
e2e ที่เกี่ยว (line-6a-login, group-buy-home-campaigns, core-97-nav-cart, core-14c, core-14d, core-30, core-102, sfui-23, core-50, fs-44) → 43/44
(core-50 1280: nav-menu-button width ต่าง baseline 1.27px บน macOS — ไม่เกี่ยวกับ PR ยืนยันด้วย CI)

## มุมผู้ใช้ (375px + 1280px)
- overlay line-loading "กำลังเปิดหน้า LINE..." คลุมเต็มจอ 375×812 ไม่มี scroll แนวนอน แล้วไปถึง /th/products/t-shirt ล็อกอินแล้วโดยไม่ต้องคลิก
- เครื่องใช้ร่วม: A มีตะกร้า → LINE ของ B → หน้าบัญชีแสดงบัญชี B ตะกร้าว่าง cookie cart ไม่ใช่ของ A
- หน้าแรกปกติไม่มี overlay, ไม่ตั้ง __LIFF_LOADED__, ไม่มี liff.init, ไม่มี chunk ที่มีโค้ด LIFF; ไม่มี console error

## Negative/edge
- liff.state ว่าง หรือ "/" → overlay หาย หน้าแรกใช้งานได้
- liff.state เป็น URL ภายนอก → ยังอยู่ใน origin ของร้าน (stub; พฤติกรรม SDK จริงยืนยันใน smoke test LINE-11)
- id_token หมดอายุผ่าน deep link → line-login-error ไทย + ปุ่มลองใหม่ ไม่มี session ไม่มี liff.login
- session A + แลก id_token ล้ม → session A คงเดิม; jwt เดิมเสีย + LINE B → session B
- เปิด deep link ซ้ำระหว่าง overlay → ปลายทางถูก login 0 ครั้ง
- friendFlag "yes" → ไม่บันทึก line_friend; ครั้งต่อมา false → line_friend=false

## ข้อสังเกต (nit)
- ข้อความใน overlay แสดงเป็น font สำรองก่อน font ของร้านโหลดเสร็จ
