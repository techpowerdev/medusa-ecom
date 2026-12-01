# QA — CORE-104 (#694): เพิ่มลงตะกร้าหลัง login แล้วกลับหน้าที่กด

- Spec: `docs/spec/01-core-medusa.md` กฎข้อ 165a/d/f (แก้ใหม่โดย CORE-104), AC-209 + AC ที่เกี่ยว AC-6, AC-207, AC-208
- คำตัดสิน owner 2026-12-01: guest กดเพิ่มลงตะกร้า → login/สมัครสำเร็จ → กลับหน้าที่กด (หน้าสินค้าพร้อม query เดิม) พร้อมแจ้งว่าเพิ่มแล้ว
- Commit ที่ตรวจ: `21a3e8dc` (branch `feat/CORE-104-add-to-cart-return`) — worktree แยกของ qa
  - หลัง qa: session หลักแก้ nit 1 ของ review (`withCartAddedNotice` แยก query ด้วย `indexOf("?")` แทน `split("?")` — query ที่มี `?` ซ้อนไม่หาย) + unit ใหม่ใน `src/core-104-add-to-cart-return.test.ts` (red → green)
- สภาพแวดล้อม: production build ทั้งคู่ — backend `NODE_ENV=production medusa build` + `medusa start`, storefront `next build` + `next start`
  (port แยก), DB แยก (migrate + seed ใหม่), Redis db แยก, Chromium 1280×720 และ 390×844 (isMobile)
- Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #694

## ผลต่อ AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-209 (ก) PDP + query → login → กลับ PDP ตรงตัว + `cart-added-notice` + nav + cart, reload ไม่แจ้งซ้ำ | pass | `ac209a-pdp-return-notice.png`; e2e `core-104` (ก) ผ่าน; qa: เลือกไซซ์ M + จำนวน 3 + `ref`/`utm_source` → login URL มี `add_variant`/`add_quantity=3`/`return_to` ตรงตัว → login → กลับ URL เดิมตรงตัว (ไม่มี `notice`), ข้อความ = `CART_ADDED_NOTICE`, ลิงก์ → `/th/cart`, nav "(3)", cart 1 แถว qty 3; ไปตะกร้าแล้ว back / reload → ไม่แจ้งซ้ำ, cart ไม่เพิ่ม |
| AC-209 (ก) ทางสมัครสมาชิกใหม่ | pass | `ac209a-signup-return-notice.png`; qa: สลับเป็นฟอร์มสมัคร → สมัครสำเร็จ → กลับ PDP + notice + nav "(1)" + cart 1 แถว |
| AC-209 (ข) `return_to` ไม่ปลอดภัย/หน้า auth → `/cart` | pass | e2e `core-104` (ข) ผ่าน; qa 16 ค่า (`//evil`, `https://`, `javascript:`, `/\`, `%2F%2F`, `..%2F`, `%2e%2e`, `#`, `/th/account`, `/th/account/register`, `/th/account/login?x=1`, `/th/verify-account?token=`, `/th/affiliate/login`, query `…client_secret`, ยาว > 512, `/buy/…`) → host เดิม `/th/cart` ทุกค่า |
| AC-209 (ค) เพิ่มล้ม → `add-variant-error` ตามเดิม (CORE-14d) | pass | `ac209c-out-of-stock-add-error.png`; e2e `core-104` (ค) ผ่าน; qa: ตั้ง stock = 0 ระหว่างอยู่หน้า login → login → `/th/account?add_variant=…&add_error=1` + ข้อความไทย, ไม่มี `cart-added-notice`, ไม่กลับ PDP |
| AC-6 guest เพิ่มลงตะกร้า → login → สินค้าเข้า cart | pass | e2e `core-store` AC-6 ผ่าน (กลับ PDP แล้วตามลิงก์ไป `/cart`); ภาพเดียวกับ AC-209 (ก) |
| AC-207 JWT ใช้ไม่ได้ (401) ตอนกดเพิ่ม → login → กลับหน้าเดิม | pass | `ac207-401-return-notice.png`; e2e `core-102` 8/8 ผ่าน; qa: login URL มี `return_to` + `notice=session_expired` → login → กลับ PDP + `cart-added-notice`, ไม่มี notice หมดอายุค้าง, nav "(1)" |
| AC-208 login ปกติกลับหน้าเดิม (CORE-103) | pass | e2e `core-103` 15/15 ผ่าน; qa: PDP → ลิงก์บัญชีใน nav → login → กลับ PDP ไม่มี `cart-added-notice` |

## regression และ edge case

| รายการ | ผล |
|--------|----|
| e2e ที่เกี่ยว (prod build): `core-104` 3, `core-102` 8, `core-103` 15, `core-store` 3, `core-14b` 3, `core-14d` 5, `core-14f` 4, `core-14g` 1, `core-24` 3, `core-27` 2, `core-30` 3 | 50/50 ผ่าน |
| unit ที่เกี่ยว (`core-104`, `cart-added-notice`, `core-103`, `core-102`, `login-return`) | 67/67 ผ่าน |
| `payment_received` ชนะ `add_variant` + `return_to` | ผ่าน — ไป `/th/account/orders`, cart ว่าง |
| ลูกค้าที่ login แล้วกดเพิ่มลงตะกร้า | ผ่าน — อยู่ PDP เดิม, nav "(1)", ไม่มี `cart-added-notice` |
| กด sign-in สองครั้งติด | ผ่าน — cart 1 แถว qty 2 (ไม่ซ้ำ); back กลับหน้า login ที่มี `add_variant` แสดงการ์ดยืนยัน (CORE-14d) ไม่เพิ่มเอง |
| มือถือ 390px ผ่าน `mobile-cart-button` | ผ่าน — `return_to` ของ PDP, notice กว้าง 342px อยู่ใน 390px, `scrollWidth` = 390, ไม่ทับ `add-product-button` (`elementFromPoint` = ปุ่ม) — `ac209-390-notice.png` |
| no-JS (`/<cc>/cart/add`) คงไป `/cart` | ผ่าน (core-14b AC-44, core-24 AC-94, core-102 ค) |

## Defect

ไม่พบ

## ข้อสังเกต (ไม่บล็อก)

- O-1: `return_to` ที่ปลอดภัยแต่อยู่นอก layout `(main)` (เช่น `/th/checkout?step=address` ที่ใส่ใน URL เอง) → ไป `/th/checkout?step=address&notice=cart_added`
  ไม่มีข้อความแจ้งและ `notice=cart_added` ค้างใน URL — ทางปกติเกิดไม่ได้ (ปุ่มเพิ่มลงตะกร้ามีแค่บน PDP)
- O-2: query ถูก serialize ใหม่ด้วย `URLSearchParams` (`withCartAddedNotice` และตอนลบ `notice`) เช่น `~` → `%7E` — ความหมายเท่าเดิมแต่ไม่ตรงตัวระดับ byte; URL ของ PDP จริงไม่กระทบ
- O-3: `/th/store` ตัด query ทิ้งเองอยู่แล้ว (เปิดตรง `/th/store?sortBy=price_desc` ก็ได้ `/th/store`) — พฤติกรรมเดิมของหน้า store ไม่ใช่ของ PR นี้
- O-4: desktop หลังกลับ PDP `nav-cart-dropdown` เปิดเอง 5 วินาที (event เดิม `notifyCartUpdated`) บังส่วนขวาของ notice และตัวเลือกไซซ์/ราคาชั่วคราว — เหมือนการกดเพิ่มตอน login อยู่
- O-5: จำนวนที่เลือกบน PDP (เช่น 3) ไม่คงใน dropdown จำนวนหลังกลับ (แสดง 1 ค่าเริ่มต้น) — จำนวนใน cart ถูกต้อง
