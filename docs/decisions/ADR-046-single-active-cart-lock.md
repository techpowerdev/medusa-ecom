# ADR-046 กันสร้างตะกร้าหลักซ้อนเมื่อเพิ่มสินค้าพร้อมกัน (ยังไม่มี cart)

สถานะ: **proposed** (planner รอบ 59 2026-12-08 — รอ owner: Q-R59-1)
เกี่ยวข้อง: spec 06 หัวข้อ "Follow-up รอบ 59" (กฎข้อ 36, AC-308/309, PAY-35a/35b) · ADR-019 (`customer.metadata.active_cart_id`) · ADR-045 (+ ภาคผนวก ข) ·
spec 04 กฎข้อ 14c (cart ของ group buy ไม่ใช่ตะกร้าหลัก)

## บริบท
- `getOrSetCart` (`apps/storefront/src/lib/data/cart.ts:121-172`) อ่าน cookie `_medusa_cart_id` สด → ได้ `null` ที่ยืนยันแล้ว (ไม่มี cookie / 404 / `completed_at`) → `sdk.store.cart.create`
  → `setCartCookie` ทั้งทาง JS (`addToCart`) และ no-JS (`app/[countryCode]/(main)/cart/add/route.ts` — PAY-34)
- request สองตัวที่มาพร้อมกันขณะยังไม่มี cart (2 แท็บ, กดซ้ำแบบ no-JS, ฟอร์มส่งซ้ำ) ต่างได้ `null` แล้วต่างสร้าง cart → cookie ชี้ใบหลังสุด
  สินค้าที่เพิ่มลงใบแรกอยู่ใน cart กำพร้า (ลูกค้าเห็นของหายจากตะกร้า) — qa #770 O-3 ยืนยันทาง no-JS; ADR-019 บันทึกไว้ว่า "สองแท็บสร้าง cart พร้อมกันแล้วค่าหลังสุดชนะ"
- Medusa 2.23.1 Store API มีแค่ `POST /store/carts` (สร้างใหม่ทุกครั้ง — `@medusajs/medusa/dist/api/store/carts/route.js`) ไม่มี "get or create" ของลูกค้า และไม่รับ idempotency key
- เรามี Locking module (`@medusajs/medusa/locking-redis` — `apps/backend/src/lib/infra-modules.ts:66`) และใช้ `acquireLockStep`/`releaseLockStep` ของ `@medusajs/medusa/core-flows`
  ใน workflow อยู่แล้ว (`src/workflows/affiliate/affiliate-payout.ts`, `attribute-order.ts`) — ไม่ต้องเพิ่ม infra
- storefront อาจรันหลาย instance (spec 07) → lock ในหน่วยความจำของ Next กันข้าม instance ไม่ได้

## ทางเลือก
| | ทาง | ข้อดี | ข้อเสีย |
|---|---|---|---|
| A | **[แนะนำ]** route ใหม่ `POST /store/customers/me/active-cart` (ใต้ `/store/customers/me*` ที่ Medusa `authenticate("customer")` อยู่แล้ว) → workflow: `acquireLockStep("active-cart:<customer_id>")` → อ่าน `metadata.active_cart_id` + cart นั้น (`query.graph`) → ใช้ได้ (เป็นของลูกค้า, `completed_at` null) = คืนใบนั้น; ไม่งั้น `createCartWorkflow.runAsStep` + `updateCustomersWorkflow.runAsStep` (เขียน `active_cart_id`) → `releaseLockStep`; storefront เรียก route นี้แทน `cart.create` ใน `getOrSetCart` | ได้ cart ใบเดียวทุกกรณีข้าม instance/แท็บ/no-JS, ใช้ Locking module + workflow ของ Medusa (มี compensation), ADR-019 ได้ "เขียน `active_cart_id`" ที่ backend ในจังหวะเดียวกับสร้าง (ไม่มีช่วงที่ค่าหลังสุดชนะ) | route + workflow ใหม่ฝั่ง backend (~120 LOC + integration), `POST /store/customers/me` 1 ครั้งย้ายไป backend |
| B | storefront ล้วน: หลังสร้าง cart เขียน `active_cart_id` แล้วอ่านกลับ ถ้าค่าไม่ใช่ใบตัวเองให้ใช้ใบในค่า (converge) | ไม่แตะ backend | ยังมีจังหวะที่สองฝั่งอ่านค่าตัวเองก่อนอีกฝั่งเขียน (race เดิมแคบลงแต่ไม่หาย), สร้าง cart ทิ้งทุกครั้งที่ชน, `customer.metadata` ไม่มี compare-and-set |
| C | lock ในหน่วยความจำของ Next (mutex ต่อ customer) | ไม่แตะ backend | ไม่ครอบหลาย instance/หลาย process; ขัด "ห้ามเพิ่ม infra" ถ้าจะทำให้ครอบด้วย Redis ฝั่ง storefront |
| D | ไม่แก้ (คง backlog) | ไม่มีงาน | ลูกค้าที่เพิ่มสินค้าพร้อมกันตอนยังไม่มี cart เห็นสินค้าหาย (เกิดไม่บ่อย — ต้องยิงพร้อมกันระดับ ms) |

## ข้อตัดสิน (เสนอ)
**ทาง A** และ:
1. route อยู่ใต้ `/store/customers/me/` (`authenticate("customer", ["session", "bearer"])` ของ Medusa — CLAUDE.md ข้อ 5) body `{ region_id: string, locale?: string }` ตรวจด้วย
   `validateAndTransformBody` (zod) — response `{ cart: { id, region_id, metadata }, created: boolean }`
2. ใช้ cart ใน `active_cart_id` เฉพาะเมื่อ `cart.customer_id === auth_context.actor_id` และ `completed_at` null — ลูกค้าแก้ metadata เองได้ (ADR-019 ข้อ 5: เป็นแค่ hint) จึงต้องตรวจเจ้าของทุกครั้ง;
   cart ของคนอื่น/ไม่มี/ลบแล้ว/complete แล้ว → สร้างใหม่
3. lock key ต่อ customer (`active-cart:<customer_id>`), timeout 5 วินาที ttl 30 วินาที (แบบ `affiliate-payout.ts`) — ได้ lock ไม่ทัน → error (storefront ถือเป็น `CART_UNAVAILABLE` ไม่สร้าง cart เอง)
4. storefront `getOrSetCart` เรียก route นี้แทน `sdk.store.cart.create` **เฉพาะ**ทาง `null` ที่ยืนยันแล้ว (กฎข้อ 34b คงเดิม) แล้วตั้ง cookie ด้วย `setCartId` + revalidate (ไม่เรียก `rememberActiveCart` ซ้ำ —
   backend เขียนแล้ว); `/buy/...` (`createCartWithItems`) และ cart ของ group buy (`prepareGroupCart`) ยังใช้ `POST /store/carts` ตามเดิม (ไม่ใช่ตะกร้าหลัก — spec 04 กฎข้อ 14c)
5. ไม่แก้: การเพิ่มจำนวนซ้ำจากการส่งฟอร์มซ้ำ (CORE-14e ⏸), `activateCart` ทับ cookie ข้ามแท็บ, nav ไม่อัปเดตข้ามแท็บ (backlog ปิดรอบ 58)

## ผลที่ตามมา
- backend: route + workflow + integration test ใหม่ 1 ชุด (ไม่มี model/module/infra ใหม่); storefront เปลี่ยนจุดสร้าง cart จุดเดียว
- `active_cart_id` ถูกเขียนใน transaction ของ workflow เดียวกับการสร้าง cart — ADR-019 ข้อ 2 (เขียนจาก storefront) เหลือเฉพาะ `activateCart` และ payment-return
- ถ้าเลือก D: ปิดข้อ backlog และคงบันทึกใน ADR-019; ถ้าเลือก B/C: planner เขียนกฎใหม่แทนกฎข้อ 36
