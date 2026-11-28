# QA — SFUI-24a (#642) + SFUI-24c (#643) — สรุปยอดและแถวสินค้า (spec 01 กฎข้อ 158–160)

รายงานนี้ครอบทั้ง SFUI-24a และ SFUI-24c (qa ตรวจบนปลาย stack) — #643 อ้างมาที่ไฟล์นี้

- ตรวจบนปลาย stack `feat/SFUI-24c-line-item-price` @ `be266336` (รวม 24a และ 24c) วันที่ 2026-11-29
- สภาพแวดล้อม: backend `NODE_ENV=production` (`.medusa/server`) :9601, storefront `next build` + `next start` :8601, Postgres `medusa-ecom-postgres-1` DB ของ qa เอง, Redis db 9, Stripe test mode (`stripe listen` → `/hooks/payment/stripe_stripe`) จ่ายด้วยบัตร 4242 ผ่าน UI ทุกเคส
- อ้างอิง: spec 01 กฎข้อ 158–160, AC-200–203, Q-R51-1/2/3 (owner ตอบ (ก) ทุกข้อ)
- Playwright report และ trace ฉบับเต็มอยู่ใน CI artifact `e2e-evidence` ของ PR (เก็บ 14 วัน)

## ตาราง AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-200 (helper `price-breakdown` 12 เคส + เอกลักษณ์ 158d) | pass | vitest `src/lib/util/price-breakdown.test.ts` ผ่าน (5 ไฟล์ที่เกี่ยวข้องผ่านรวม 79 test) |
| AC-201 (`CartTotals` ตัวเดียวทุกหน้า, ป้ายใหม่, ไม่มี VAT/ภาษี, หน้ารายละเอียดคำสั่งซื้อใช้ `CartTotals`) | pass | e2e `sfui-24a-cart-totals.spec.ts` + qa flow A/B/C/D ที่ 1280 และ 390 touch · 01-cart-no-qty-suffix-1280.png, 03-flash-order-confirmed-390.png |
| AC-202 (แถวเป็นราคาต่อชิ้น × จำนวน, ไม่มียอดรวมต่อแถว, ขีดฆ่าเฉพาะส่วนลดอัตโนมัติ/sale/ซื้อกลุ่ม, Σ แถว = รวมค่าสินค้า, dropdown แสดงรวมค่าสินค้า) | pass | e2e `sfui-24c-line-rows.spec.ts` 3 test (รวมซื้อกลุ่ม) + qa flow · 02-dropdown-qty-duplicate-1280.png, 04-group-buy-order-details-1280.png |
| AC-203 ("โค้ดส่วนลดที่ใช้" แสดงเฉพาะโค้ดของลูกค้า) | pass | e2e `sfui-24c-line-rows.spec.ts` + qa flow A (flash ไม่มีแถวโค้ดทั้งใน /cart และ checkout) และ B/D (1 แถว) · 05-shipping-code-review-1280.png |

## ผลตรวจจากมุมผู้ใช้ (จ่ายบัตร Stripe จริง ทุกหน้า × 1280 และ 390 touch)

หน้าที่ตรวจ: dropdown ตะกร้า (1280 — จอเล็กกว่า small ซ่อน dropdown โดยตั้งใจ), `/cart`, checkout ขั้นที่อยู่/จัดส่ง/ชำระเงิน/review, หน้าสั่งซื้อสำเร็จ, หน้ารายละเอียดคำสั่งซื้อ, หน้าจ่าย order ของซื้อกลุ่ม

| ตะกร้า | แถว (ทุกหน้า) | รวมค่าสินค้า | ค่าจัดส่ง | ส่วนลด | ยอดรวมทั้งสิ้น | Stripe PI | ผล |
|---|---|---|---|---|---|---|---|
| (A) flash 20% qty 2 | ~~฿1,000~~ ฿800 × 2 | 1,600 | 10 | ไม่มีบรรทัด | 1,610 | 161000 สตางค์ succeeded | pass ทั้ง 2 viewport |
| (B) sale ฿990→฿590 qty 2 + โค้ด fixed ฿50 ที่ลูกค้าใส่เองใน /cart | ~~฿990~~ ฿590 × 2 | 1,180 | 10 | "ส่วนลด (โค้ด QASAVE…)" −50 บรรทัดเดียว | 1,140 | 114000 succeeded | pass ทั้ง 2 viewport |
| (C) ซื้อกลุ่ม GB 10% | ~~฿590~~ ฿531 × 1 | 531 | 0 | ไม่มีบรรทัด (GB- ไม่ขึ้นเป็นโค้ด) | 531 = "ยอดชำระ ฿531" ในหน้าจ่าย | 53100 succeeded | pass ทั้ง 2 viewport |
| (D) ฿300 × 3 + โค้ดค่าส่ง 100% (ใส่ใน checkout หลังเลือกวิธีจัดส่ง) | ฿300 × 3 ไม่มีขีดฆ่า | 900 | 10 | "ส่วนลด (โค้ด QASHIP…)" −10 | 900 | 90000 succeeded | pass ทั้ง 2 viewport |

เหมือนกันทุกหน้าของทุกเคส:
- Σ (ราคาต่อชิ้น × จำนวน) = รวมค่าสินค้า ต่างกัน 0
- รวมค่าสินค้า + ค่าจัดส่ง − ส่วนลด = ยอดรวมทั้งสิ้น = `total` ของ API = PI amount ÷ 100
- ตัวเลขตรงกันทุกหน้าของคำสั่งซื้อเดียวกัน (review = สั่งซื้อสำเร็จ = รายละเอียด)
- ไม่มี `cart-taxes` (line และ shipping method `is_tax_inclusive = true`) และไม่มีข้อความ "รวม VAT"/"(รวม VAT)"
- แถวไม่มี `product-price` และ `product-original-price`; `/cart` ไม่มี "× n" เพราะจำนวนอยู่ใน select
- `scrollWidth` เท่าความกว้างจอ (1280/390); ปุ่มสูง 36px ทุกตัว (`checkout-button`, `add-discount-button`, `discount-apply-button`, `submit-address-button`, `submit-delivery-option-button`, `submit-payment-button`, `submit-order-button`, `order-pay-card-button`)

ภาพที่ owner ใช้ตัดสิน (2026-11-29: /cart คงเดิม, dropdown ตัด "จำนวน: n" — แก้ใน #643):
- 01-cart-no-qty-suffix-1280.png — `/cart` ไม่มี "× n" คอลัมน์ "ราคา" เป็นราคาต่อชิ้น ~~฿990~~ ฿590 ข้าง select จำนวน 2
- 02-dropdown-qty-duplicate-1280.png — dropdown แสดง "จำนวน: 2" และ "฿590 × 2" ซ้ำในแถวเดียวกัน (ก่อนแก้)

## ผลรัน

| ชุด | ผล |
|---|---|
| e2e ใหม่ `sfui-24a-cart-totals`, `sfui-24c-line-rows` | 3 passed |
| regression 21 ไฟล์ (`core-57`, `core-60`, `core-64-promotion-fixed-vat`, `ev-7d`, `thai-ui-cart-order`, `sfui-9d-font`, `sfui-5d`, `sfui-6-parity`, `flash-sale-*` 8 ไฟล์, `core-65`, `core-66`, `core-67` + 2 ไฟล์ใหม่) | 43 passed (1.6m) |
| qa flow A/B/C/D × (1280, 390 touch) + edge E1–E4 (spec ชั่วคราวของ qa ไม่ commit) | 11 passed |
| vitest `price-breakdown`, `sfui-24a-cart-totals`, `sfui-24c-line-rows`, `core-26-cart-dropdown`, `ev-7d-digital-only-totals` | 79 passed |

## Edge / negative

| เคส | ผล |
|---|---|
| E1 แคมเปญ flash หมดอายุขณะสินค้าอยู่ในตะกร้า | adjustment เดิมยังอยู่ (~~฿1,000~~ ฿800 × 2 รวม 1,600 = ยอดรวม) ตัวเลขยังบวกลงตัว; เปลี่ยนจำนวนแล้ว Medusa คิดใหม่เป็น ฿1,000 × 1 ไม่มีขีดฆ่า — พฤติกรรมเดิม แก้ใน FS-27/28 |
| E2 เลือกจำนวน 5 เกิน stock 3 ใน `/cart` | error ไทย "สินค้ามีไม่พอตามจำนวนที่เลือก…", จำนวนคง 2, สรุปยอดไม่เปลี่ยน |
| E3 กด "ยืนยันคำสั่งซื้อ" สองครั้งติด | ได้ order เดียว captured |
| E4 replay webhook `payment_intent.succeeded` 2 ครั้ง | 200 ทั้งสองครั้ง, order 1, payment 1 / capture 1 |

## Defect
ไม่พบ defect ของ SFUI-24a/24c

ข้อสังเกตนอกขอบเขต (มีอยู่ก่อน — follow-up):
1. อีเมลยาวไม่มีช่องว่างในหน้าสั่งซื้อสำเร็จ ส่วน "การจัดส่ง" ล้นทับคอลัมน์ "วิธีจัดส่ง" ที่ 390 (ภาพ 03)
2. "ค่าจัดส่ง ฿0" ใน `/cart` และขั้นที่อยู่ ก่อนเลือกวิธีจัดส่ง (กฎ 115c เดิม) อาจเข้าใจว่าส่งฟรี
3. order ซื้อกลุ่มที่ยังไม่จ่าย (draft) เปิดหน้ารายละเอียดคำสั่งซื้อได้ 404 — ดูยอดได้ในหน้าจ่าย
4. โค้ดส่วนลดค่าส่งใส่ใน `/cart` ก่อนเลือกวิธีจัดส่งไม่ได้ — พฤติกรรมของ Medusa
