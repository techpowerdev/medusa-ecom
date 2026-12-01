# QA — CORE-113 (PR #714) ป้ายตะกร้าใน nav บนหน้า dynamic อ่าน cart แบบไม่ cache

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 174, AC-245
- ตรวจที่ `9c7f0d23` บน production build (`NODE_ENV=production medusa build` + `next build/start`), DB/Redis แยกของ qa, Stripe test mode
- ฉากหลัก (ทดสอบมือด้วย script Playwright หลาย phase): login มี cart 2 ชิ้น (ทุกหน้า "ตะกร้า (2)" — data cache ของ token เดิมมีข้อมูลค้าง) → restart backend ด้วย `JWT_SECRET` ใหม่ (`/store/customers/me`, `/store/carts/:id` ตอบ 401 จริง)
- control: ใส่บรรทัดเดิมของ develop กลับชั่วคราว (ไม่ commit) แล้ว build ใหม่ → ฉากเดียวกันได้ "ตะกร้า (2)" ค้างบน `/th/store` = ฉากนี้จับ bug ได้จริง

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-245 | `/th/store` token ถูกปฏิเสธ → "ตะกร้า" ไม่มี "(2)", `busy=true` → ไม่ busy, hover `nav-cart-dropdown-error` "ยังโหลดตะกร้าไม่ได้", ไม่มี `cart-item`, JWT ไม่ถูกล้าง | pass | ac245-02-store-token-rejected.png |
| AC-245 | `/th/account`, `/th/cart` token ถูกปฏิเสธ → flow session_expired (กฎ 164b ล้าง JWT + cookie cart) → "ตะกร้า (0)" ไม่มี "(2)" ไม่ busy | pass | log ของ script (O-1) |
| AC-245 | หน้า static (`/th`, PDP) → "ตะกร้า" + hover error เหมือน CORE-97 | pass | ac245-03-pdp-token-rejected.png |
| AC-245 | login ใหม่ → "ตะกร้า (2)" กลับมาครบ 5 หน้า | pass | ac245-04-store-relogin.png |
| AC-245 | ไม่กระพริบ "(0)" ระหว่างโหลดปกติ (AC-194 (d)) — MutationObserver: dynamic `["ตะกร้า (2)"]`, static `["ตะกร้า"(busy), "ตะกร้า (2)"]` | pass | log + core-72 |
| AC-245 | control บน develop: "ตะกร้า (2)" ค้าง | ยืนยัน bug บน develop | ac245-01-store-before-restart.png, ac245-05-control-develop-stale.png |
| AC-245 | e2e `core-97-nav-cart` 2/2, `core-72-cart-count-no-flash` 4/4, `core-91-cart-dropdown-known` 5/5, `core-77-cart-label-error` 1/1, `core-19a-nav-cart-search` 8/8 | pass (20/20) | prod build |

## Edge case
| กรณี | ผล |
|------|----|
| cookie cart ชี้ cart ที่ไม่มี (404) + token ใช้ได้ บน `/th/store` → "ตะกร้า (0)" (ไม่มี cart ไม่ใช่ error) | pass |
| backend ล่มแล้วเปิด `/th/store` → หน้า 200, ป้าย "ตะกร้า" ไม่ค้าง `aria-busy` | pass |
| token ถูกปฏิเสธแล้วเปิดหน้า dynamic ต่อ (`/th/store?page=1`) → "ตะกร้า", nav ไม่ล้าง JWT (กฎ 153c) | pass |

## ข้อสังเกต (ไม่ใช่ defect)
- O-1: `/account` และ `/cart` เข้า flow กฎ 164 ที่ล้าง JWT และ cookie cart ก่อน ป้ายจึงเป็น "(0)" ตามกฎ 153b (เหมือนหลัง logout) ไม่ใช่จำนวนเก่าค้าง
- O-2: login ผ่านฟอร์มหลัง session_expired ได้ "(0)" เพราะ cart ของ fixture สร้างผ่าน API ไม่มี `metadata.active_cart_id` (CORE-29) — ข้อจำกัดของ test; `core-29-restore-cart` ครอบเรื่องนี้แล้ว

## Defects
ไม่พบ

## Screenshot
`ac245-01-store-before-restart.png` (PR build ก่อน restart), `ac245-02-store-token-rejected.png`, `ac245-03-pdp-token-rejected.png`, `ac245-04-store-relogin.png`, `ac245-05-control-develop-stale.png` (develop หลัง restart) — ตรวจแล้วไม่มีอีเมล/ชื่อลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #714
