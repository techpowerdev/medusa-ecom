# QA — PAY-32 (PR #767) cart ที่ complete แล้วไม่ใช่ตะกร้าของลูกค้า

Spec: `docs/spec/06-payments-stripe.md` กฎ 34a–f / AC-291, AC-292 · ADR-045 · prod build (backend `.medusa/server`, `next start`) · Stripe test mode + `stripe listen` ของ qa
Playwright 1.64.1 + chrome-headless-shell 1243 (executablePath ชั่วคราว — เครื่องไม่มี build 1248) · จำลอง 5xx ด้วย proxy หน้า backend ตอบ 500/502/503 ราย cart id · หา element ด้วย `data-testid`

**ผล: AC-291 และ AC-292 ผ่าน** — defect 1 ข้อ (D-1) มาจาก route no-JS ที่ PR ไม่ได้แตะ ไม่ block AC

| AC | ข้อ | ผล | หลักฐาน |
|----|-----|--------|----------|
| AC-291 | unit `src/pay-32-completed-cart.test.tsx` | ผ่าน | `docs/evidence/r58/PAY-32-tests.txt` |
| AC-292 | e2e `pay-32-completed-cart-cookie.spec.ts` | ผ่าน | 1 passed |
| AC-292 (ก) | Stripe 4242: abort POST ของ placeOrder ด้วย `page.route` → webhook complete → cookie ยังชี้ cart เดิม; แท็บ `/th/cart` ที่เปิดก่อนจ่าย (ฉาก qa #716) reload → `cart-completed-notice` ภาษาไทย, nav "ตะกร้า (0)", ไม่มี `checkout-button`/`product-row` | ผ่าน | stripe-cart-tab-reload-notice.png |
| AC-292 (ก) | manual: `POST /store/carts/:id/complete` ด้วย token ลูกค้า → notice ขึ้น, `cart-completed-orders-link` href `/th/account/orders` คลิกไปจริง, 375px ไม่มี scroll แนวนอน | ผ่าน | ac292a-cart-completed-notice-375.png |
| AC-292 (ข) | `/th/checkout?step=review` และ `/th/checkout` → `/th/order/<id>/confirmed` (manual + Stripe) | ผ่าน | ac292b-checkout-to-confirmed.png (ปิดทับอีเมล) |
| AC-292 (ค) | เพิ่มสินค้าจาก PDP → cookie ใหม่, nav (1), `/th/cart` 1 แถว ไม่มี notice, order ยัง 1 ใบ | ผ่าน | ac292c-new-cart-after-add.png |
| กฎ 34b | backend 5xx ตอนเพิ่มสินค้า (cart complete) → เพิ่มล้ม, `add-to-cart-error`, cookie ไม่เปลี่ยน, ไม่มี cart ใหม่ | ผ่าน | edge-5xx-add-error.png |

## edge / negative
| กรณี | ผล |
|------|----|
| cart ยังไม่ complete: GET cart 500/502/503 และ POST line-items 500 | ผ่าน — ล้มทุกครั้ง cookie เดิม ไม่มี cart ใหม่ cart เดิม qty 1; backend กลับมาแล้วเพิ่มลง cart เดิมได้ (qty 2) |
| 401 ระหว่างเพิ่ม ขณะ cookie ชี้ cart complete | ผ่าน — ไปหน้า login + `login-session-expired-notice` ไม่สร้าง cart ใหม่ |
| สองแท็บ: แท็บ B เพิ่ม 2 ครั้ง | ผ่าน — cart ใหม่ใบเดียว qty 2; แท็บ A reload เห็น cart ใหม่ ไม่มี notice |
| double click ปุ่มเพิ่ม | ผ่าน — cart ใหม่ 1 ใบ qty 1 |
| no-JS (`cart/add/route.ts`) ขณะ cookie ชี้ cart complete | ผ่าน — cart ใหม่ 1 แถว ไม่มี notice order ยัง 1 ใบ |
| no-JS + POST line-items 500 กับ cart ที่ยังไม่ complete | **ล้ม — D-1** |
| `/us/cart`, `/en/cart` | ร้านมีแค่ region `th` → 404 (พฤติกรรมเดิม) cookie ไม่เปลี่ยน |
| webhook `payment_intent.succeeded` ซ้ำ 2 ครั้ง | 200 ทั้งคู่ order 1 ใบ capture 1 ครั้ง |
| regression `core-102-stale-jwt-401`, `pay-30-cart-edit-paid-message`, `core-14b-add-variant` | 12 passed |

## Defects
**D-1 (มีก่อน PR — ขัดเจตนากฎ 34b)** `apps/storefront/src/app/[countryCode]/(main)/cart/add/route.ts`: เมื่อ `createLineItem` ลง cart เดิมล้มด้วยเหตุใดก็ตาม (รวม 5xx) route สร้าง cart ใหม่แล้ว `activateCart` ทับ cookie
ทำซ้ำ: ปิด JS + login → cookie ชี้ cart ที่ยังไม่ complete → backend ตอบ 500 ที่ `POST /store/carts/<id>/line-items` → กดเพิ่มลงตะกร้า
คาด: เพิ่มล้ม cookie ไม่เปลี่ยน ไม่มี cart ใหม่ · จริง: redirect `/th/cart` 200, cookie เป็น cart ใหม่ — cart เดิมหลุดจาก cookie → task แยก

## ข้อสังเกต (ไม่ block)
1. backend 5xx → `add-to-cart-error` ขึ้นข้อความสำรอง "…อาจเกินสินค้าคงเหลือหรือสินค้าหมดแล้ว" (`ADD_TO_CART_FAILED`) ลูกค้าอาจเข้าใจว่าสินค้าหมด
2. ที่ 375px notice อยู่บนสุด มีช่องว่างแนวตั้งกว้างก่อน "ตะกร้าสินค้า" (layout เดิมของ empty cart)
