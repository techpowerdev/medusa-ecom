# QA — CORE-99 (PR #708) a11y ลิงก์/ปุ่ม

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 155, AC-196 — ข้อ (b) แทนด้วย SFUI-6 และข้อ (d) แทนด้วย SFUI-23 (ไม่ต้องทำ)
- commit ที่ตรวจ: `fcbef16e` (branch `feat/CORE-99-a11y-link-button`)
- สภาพแวดล้อม: production build (`NODE_ENV=production medusa build` + `medusa start`, `next build` + `next start`), DB และ Redis แยกของ qa, Stripe test mode + `stripe listen`, viewport 1280×720 (บาง test ใช้ 375)
- QA spec ในเครื่องผ่าน 4/4 (ไม่ commit เพราะต้องใช้ reverse proxy ของ qa)

## ตาราง AC

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-196 | (a) static ครอบ `<button`/`<Button` ทุกระดับภายใน `<a>`/`LocalizedClientLink`/`AccountLink`/`Link` ของ `next/link` + mutation | pass | `core-90-link-button.unit.spec.ts` 13/13; qa ใส่ `<span><button>` ใน `AccountLink` ของ `sign-in-prompt` → static ล้มที่ `sign-in-prompt/index.tsx:16` |
| AC-196 | (a) DOM จริงไม่มี interactive ซ้อนกัน (`a button`, `a [role=button]`, `a a`, `button a` ฯลฯ) และ Tab ไม่หยุดที่ element ข้างในลิงก์/ปุ่ม: หน้าแรก, `/store`, PDP, login, `/cart`, `/account`, `/account/orders`, order details, `/g/<token>`, side menu ที่ 375 | pass | `qa-ac196-nav-tab.png`, `qa-ac196-cart-logged-in.png`, `qa-ac196-account-group-pay-focus.png` |
| AC-196 | (c) `expectSingleTabStop` ล้มเมื่อ focus หลุดไป `BODY` | pass | `core-99-link-button.spec.ts` (setContent 3 กรณี); ใช้กับ `nav-store-link`, `nav-account-link`, `group-order-pay-link`, `cart-sign-in-link` บนหน้าจริงผ่าน |
| AC-196 | (e) prompt ในหน้า cart ใช้ testid `cart-sign-in-link` (`<a>` href `/th/account?return_to=…cart`), หน้า cart ไม่มี `sign-in-button`, หน้า login มี 1 ตัว (`type=submit`) | pass | Vitest `core-99-sign-in-prompt.test.tsx` 1/1; e2e ของ PR; qa ทำให้ prompt แสดงจริงบน `/cart`; `qa-ac196-cart-sign-in-link-focus.png` |
| AC-196 | Tab ผ่านหน้า cart ที่มี prompt: หยุดที่ `cart-sign-in-link` ครั้งเดียว ลำดับ nav → ลิงก์ → ปุ่มลบ → … → `checkout-button` | pass | QA spec (ลำดับ focus ใน log) |
| AC-196 | (b) `buttonClassName` ไม่ใส่ `disabled:*` | ไม่ต้องทำ (แทนด้วย SFUI-6) | — |
| AC-196 | (d) "." ของปุ่มสลับ login/register | ไม่ต้องทำ (แทนด้วย SFUI-23) | — |

วิธีทำให้ prompt แสดง: prompt ขึ้นเมื่อ `retrieveCustomer()` คืน null แต่ยังอ่าน cart ได้ (หลัง CORE-6 การอ่าน cart ต้อง login) qa วาง reverse proxy หน้า backend ให้ `GET /store/customers/me` ตอบ 500 ส่วน cart อ่านได้ตามปกติ

## spec อื่นที่อ้างหน้าเดียวกัน (path เต็ม, production build)
`e2e/core-99-link-button.spec.ts` 4/4, `e2e/core-90-link-button.unit.spec.ts` 13/13,
`e2e/sfui-19-button-size.spec.ts` 5, `e2e/core-103-login-return-to.spec.ts` 15, `e2e/group-buy-account-orders.spec.ts` 6 (Stripe),
`e2e/pay-15-promptpay-go-to-cart.spec.ts` 1 (Stripe), `e2e/thai-ui-account.spec.ts` 3, `e2e/core-14d-cart-after-login.spec.ts` 5,
`e2e/core-79-login-link-mobile.spec.ts` 1 — รวม 36 passed, 0 skipped, 0 failed

## Negative / edge case
| กรณี | ผล |
|------|----|
| customer กลับมาอ่านได้แล้วโหลด `/cart` ใหม่ → prompt หาย | pass |
| Enter ที่ `cart-sign-in-link` → `/th/account?return_to=…` | pass |
| 375px ลิงก์อยู่ในจอ ไม่มี scroll แนวนอน | pass (`qa-ac196-cart-prompt-375.png`) |
| double-click ที่ลิงก์ → หน้า login 1 หน้า มี `sign-in-button` 1 ตัว | pass |
| ข้อสังเกต: ระหว่าง stream `/cart` มี `cart-sign-in-link` 2 ตัวชั่วครู่ (fallback ของ Suspense ใน `AccountLink` กับตัวที่มี `return_to` — ตั้งแต่ CORE-103) หลัง hydrate เหลือ 1 | ไม่ใช่ defect; test ที่ใช้ locator strict ควรรอ element ที่โหลดเสร็จก่อน |
| ข้อสังเกต: ปุ่ม shadcn มี `transition-all` — screenshot ทันทีหลัง Tab ring ยังจาง รอ 500ms ได้ ring 3px | ไม่ใช่ defect |

## Defects
ไม่พบ

## Screenshot
- `qa-ac196-nav-tab.png` — focus คีย์บอร์ดที่ลิงก์ "บัญชี" ใน nav (`/store`)
- `qa-ac196-cart-sign-in-link-focus.png` — prompt บน `/cart` focus ที่ `cart-sign-in-link`
- `qa-ac196-cart-prompt-375.png` — prompt ที่ 375px
- `qa-ac196-cart-logged-in.png` — `/cart` ตอน login ไม่มี prompt/`sign-in-button`
- `qa-ac196-account-group-pay-focus.png` — focus ที่ลิงก์ "ชำระเงิน" ของคำสั่งซื้อแบบกลุ่ม

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #708
