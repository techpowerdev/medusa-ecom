# QA — CORE-97 ตะกร้าใน nav (PR #703, spec 01 กฎข้อ 153, AC-194)

ทดสอบบน production build (`NODE_ENV=production` backend build + `medusa start`; storefront `next build` + `next start`) commit `b3e4f18a`
Stripe test mode + `stripe listen` ของ qa · e2e: `e2e/core-97-nav-cart.spec.ts` (ของ PR) + spec ตรวจเพิ่มของ qa ในเครื่อง
· ตัวแทน nav เดิม `core-72-cart-count-no-flash`, `core-91-cart-dropdown-known`, `core-77-cart-label-error`, `sfui-3c-select` ผ่าน 16/16
· unit Vitest (`core-97-nav-cart`, `core-97-retrieve-cart`, `core-91-cart-dropdown-known`, `core-77-cart-label-error`) ผ่าน 32/32
· 5xx/ตัดสายจำลองด้วย reverse proxy หน้า backend ให้ `GET /store/carts/:id` ตอบ 500/503/401 จริงหรือตัดการเชื่อมต่อ (server action อ่าน backend ฝั่ง server จึงใช้ route ใน browser ไม่ได้)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-194 | (a) Tab ผ่าน nav หยุดที่ "ตะกร้า" 1 ครั้ง (`cart:A`) + hover เปิด `nav-cart-dropdown` เห็น `cart-item` | pass | 01-tab-cart-link.png |
| AC-194 | (b) login มีของ 1 ชิ้น → ไปหน้าบัญชี (client navigation) → logout → ป้าย "ตะกร้า (0)" ไม่ค้าง "(1)" | pass | 02-after-logout.png |
| AC-194 | (c) อ่าน cart ได้ 500 (หน้า static `/th`), 503 (หน้า dynamic `/th/store`) และตัดการเชื่อมต่อ → ป้าย "ตะกร้า" ไม่มีตัวเลข ไม่ค้าง `aria-busy`, hover เห็น `nav-cart-dropdown-error` ไม่มีข้อความตะกร้าว่าง และไม่เคยแสดง "(n)" | pass | 03-backend-500-error.png |
| AC-194 | (c) cookie ชี้ cart ที่ไม่มีจริง (404) ทั้ง `/th` และ `/th/store` → "ตะกร้า (0)" + แผงตะกร้าว่าง ไม่มี `nav-cart-dropdown-error` | pass | 04-not-found-empty.png |
| AC-194 | (d) login ผ่านฟอร์ม (ตะกร้าเดิมคืนจาก `active_cart_id` ตาม CORE-29) → ลำดับป้าย `ตะกร้า (busy)` → `ตะกร้า (2)` ไม่มี "(0)"/ค่าค้างแทรก ทั้งหน้าบัญชี → หน้าแรก (client) → โหลดหน้าแรกใหม่ | pass | 05-login-no-flicker.png |

## Negative / edge case (นอก spec)
| กรณี | ผล |
|------|----|
| 500 → backend กลับมา แล้วเปลี่ยนหน้า | ได้ "ตะกร้า (2)" (อ่านใหม่ตามกฎข้อ 135) |
| logout → login เป็นลูกค้าอีกคนที่ไม่มี cart | "ตะกร้า (0)" ไม่เห็นจำนวนของคนเดิม |
| ไม่ login แต่มี cookie cart | "ตะกร้า (0)" ไม่ใช่ error (middleware ล้าง cookie ตาม AC-43) |
| 401 ตอนอ่าน cart (session หมด แต่ cookie ยังอยู่) | ป้าย "ตะกร้า" + `nav-cart-dropdown-error` — ตรงกับ JSDoc ของ PR (401 = อ่านไม่ได้); reviewer ยืนยันว่าไม่ขัดกฎ 153/164 — PR ปิดรอบ 55 เพิ่มคำว่า 401 ลงถ้อยคำกฎข้อ 153c |
| หลัง logout แผงตะกร้าเปิดเอง | **พบที่ `b3e4f18a` แล้วแก้ใน PR นี้**: หลังกด logout โดยเมาส์ไม่ได้ชี้ตะกร้า แผง `nav-cart-dropdown` "ตะกร้าของคุณยังว่างอยู่" เปิดเองประมาณ 5 วินาที (เห็นในรูป 02) เพราะจำนวนเปลี่ยน 1 → 0 ไปเข้า effect "เปิดแผงเมื่อจำนวนเปลี่ยน" — แก้ใน commit ถัดไปของ PR (ตั้ง `itemRef` ตามจำนวนใหม่ตอนล้าง client cart + test) |

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>`
