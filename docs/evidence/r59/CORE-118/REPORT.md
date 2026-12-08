# QA — CORE-118 (PR #784) notice หน้า login ไม่ถูก header sticky บัง

Spec: `docs/spec/01-core-medusa.md` กฎข้อ 179 / AC-303 · prod build backend + storefront · develop ฐาน `dcd4ef6c` · PR `9a1b2e67` (ทำซ้ำบั๊กด้วย build ที่คืน `login-template.tsx` ของ develop)

**ผล: AC-303 ผ่าน ไม่พบ defect** · ทำซ้ำบั๊กเดิมบน develop ได้

| AC / เคส | ผล | หลักฐาน |
|---|---|---|
| develop: ขั้น review ที่ 1280 → 401 → หน้า login: scrollY 158, notice top 34 < header bottom 64, จุดกลาง notice = header, e2e ของ PR ล้ม 1/4 | ทำซ้ำบั๊กได้ | ac303-develop-review-redirect-1280-bug.png |
| AC-303 redirect จาก review ที่ 1280: top 112 ≥ 64, `elementFromPoint` = notice, scrollY 80 | ผ่าน | ac303-review-redirect-1280.png |
| AC-303 redirect จาก review ที่ 1024: top 192, scrollY 0 | ผ่าน | ผล e2e qa |
| AC-303 redirect จาก review ที่ 375: top 144, scrollY 0 | ผ่าน | ac303-review-redirect-375.png |
| AC-303 เปิด `/th/account?notice=session_expired` ตรง 1280/1024/375: scrollY 0, ไม่มี scroll event | ผ่าน | ac303-direct-1280.png, ac303-direct-375.png |
| e2e `core-118-login-notice-under-header.spec.ts` 4/4 (develop ล้ม 1 ที่ 1280) | ผ่าน | ผล e2e |
| resize หลังเข้าหน้า (1280→375→1024×600→1280×400, 375→1280) | ผ่าน | ผล e2e qa |
| notice `payment_received` | ผ่าน | ผล e2e qa |
| back/forward ที่ผู้ใช้ไม่ได้เลื่อนเอง | ผ่าน | ผล e2e qa |
| reload ตอนเลื่อนลงสุด: develop 847 (notice นอกจอ) → PR 80 top 112 | ดีขึ้น | ผล e2e qa |
| no-JS 1280/375: SSR notice + ฟอร์ม | ผ่าน | ผล e2e qa |
| focus ยังอยู่ที่ BODY | ผ่าน | ผล e2e qa |
| `prefers-reduced-motion: reduce` | ผ่าน | ผล e2e qa |
| ไม่ scroll ซ้ำ / ไม่ดึงกลับเมื่อผู้ใช้เลื่อนเอง | ผ่าน | ผล e2e qa |
| login ต่อได้ → กลับ `/th/checkout?step=review` | ผ่าน | ผล e2e qa |
| regression core-102, core-103, core-76, core-95, pay-12, pay-29-place-order (34 test) | ผ่าน | ผล e2e |

## ข้อสังเกต (ไม่ใช่ defect)
- ผู้ใช้เลื่อนเองก่อน back แล้ว forward → browser คืนตำแหน่งของผู้ใช้ notice อยู่นอกจอ (develop ก็เป็น) — ไม่ขัดกฎ 179
- `payment_received` ได้ scrollY 0 จาก Next เองทั้ง develop/PR
- core-102 timeout 1 ครั้งตอนรันหลาย worker พร้อมกัน รันเดี่ยวผ่าน 8/8 ×2
- `pay-29-promptpay-session-expired` ไม่ได้รันใน qa (ไม่มี stripe listen) — builder รันพร้อม Stripe ผ่าน
