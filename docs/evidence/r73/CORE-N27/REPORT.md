# QA — CORE-N27: thumbnail 64px ในการ์ดคำสั่งซื้อ (PR #1082)

Spec: `docs/spec/01-core-medusa.md` กฎข้อ 207, AC-584–585 · head `75c64621` เทียบ develop `bf1eb3f9` (prod build ทั้งสองฝั่ง ข้อมูลชุดเดียวกัน)
ข้อมูล: ลูกค้า 1 คน คำสั่งซื้อ 3 ใบ — #3 สินค้ามีรูป 1 รายการ, #2 5 รายการ (+2; มีสินค้าไม่มีรูปชื่อยาว x2), #1 คำสั่งซื้อกลุ่มจ่ายด้วย admin mark-as-paid (ป้าย "ซื้อกลุ่ม")

| AC | Result | Evidence |
|----|--------|----------|
| AC-584 | pass | unit `src/core-n27-order-items-preview.test.ts` + `order-preview.test.ts` + `gb-n10-order-card-group-buy.test.ts`: 3 ไฟล์ 18 test ผ่าน |
| AC-585 | pass | e2e `e2e/core-n27-order-card-thumbnail.spec.ts` ผ่าน (390×844, 1280×800); after-orders-390.png, after-orders-1280.png |

## ก่อน/หลัง (ความสูงของ `order-card` จาก boundingBox)
| ขนาดจอ | การ์ด | ก่อน (develop) | หลัง (PR) |
|---|---|---|---|
| 390 | การ์ดแรก (#3, 1 รายการ) | 433.8px | 182px |
| 1280 | การ์ดแรก (#3, 1 รายการ) | 449.8px | 182px |
| 390 | #2 (5 รายการ, +2) | 807.5px | 382px |
| 1280 | #2 (5 รายการ, +2) | 489.8px | 246px |

ภาพ: before-orders-390.png, before-orders-1280.png, after-orders-390.png, after-orders-1280.png (ส่วนรายการของ `/th/account/orders` ไม่มีข้อมูลลูกค้า)

## ตรวจบน branch PR
- thumbnail ทุกรูป กว้าง = สูง = 64px ที่ 360/390/768/1023/1024/1280
- "+ 2 รายการ" ยังแสดง และอยู่บรรทัดใต้ grid (กฎ 207c)
- ชื่อสินค้า, จำนวน, badge สถานะ, ป้าย "ซื้อกลุ่ม" (เฉพาะ #1) และปุ่ม "ดูรายละเอียด" อยู่ครบ ค่าเท่ากับก่อนแก้
- ไม่ล้นจอ: scrollWidth − innerWidth = 0 ทุกขนาด และไม่มีเนื้อหาล้นการ์ด
- สินค้าไม่มีรูปแสดง placeholder (svg) สินค้ามีรูปโหลดได้จริง (naturalWidth > 0)

## Regression (prod build ของ PR)
12 spec ที่อ้างถึง order-card/item-title: 31 passed, 2 skipped (`group-buy-account-orders` :185/:221 ต้องใช้ Stripe UI — รอ CI)

## Negative/edge case
- ชื่อสินค้ายาว ~100 ตัวอักษร: develop ข้อความทับชื่อสินค้าข้างเคียง (before-orders-1280.png) ส่วน PR ตัดบรรทัดได้ ไม่ทับ ไม่ล้นจอ
- ที่ ≥1024 (3 คอลัมน์) แถวที่มีชื่อยาวมากสูง 102px (ชื่อปกติ 66px) — ข้อสังเกต ไม่อยู่ในข้อมูลของ AC-585 (≤ 96px ใช้กับชื่อปกติ)
