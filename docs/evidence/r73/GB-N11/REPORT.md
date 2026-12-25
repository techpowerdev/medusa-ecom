# QA GB-N11 — แถวคำสั่งซื้อแบบกลุ่มแสดงชื่อและรูปสินค้าใต้ชื่อแคมเปญ (spec 04 กฎข้อ 64, AC-586–587)
PR #1084 · head 3cab03f1 · prod build (backend NODE_ENV=production, storefront next build/start) · ภาพก่อนจาก develop a594972b (มี CORE-N27 แล้ว) · ก่อน/หลังใช้ DB ชุดเดียวกัน สลับเฉพาะ server

| AC | Result | Evidence |
|----|--------|----------|
| AC-586 | pass | ยิง GB-8 จริงบน backend ของ PR: ทั้ง 3 แถวมี `order.items` ยาว 1, key = `id,quantity,thumbnail,title`, `quantity` เป็น number, ไม่มีรูป → `thumbnail: null`; key ของ `order` = เดิม + `items`; `Cache-Control: private, no-store`; ไม่ login → 401 (integration `group-buy-store-memberships.spec.ts` ให้ CI รัน) |
| AC-587 | pass | vitest `group-buy-orders.test.ts` 34/34; `e2e/gb-n11-group-order-product.spec.ts` ผ่าน (390/1280); after-group-orders-390.png, after-group-orders-1280.png |

## ก่อน/หลัง (ข้อมูลชุดเดียวกัน: ลูกค้า 1 คน — ยกเลิก (สินค้าไม่มีรูป ชื่อยาว), รอจ่าย ×2 ชิ้น (รูปจาก seed S3), รอกลุ่ม (รูปจาก seed S3) + คำสั่งซื้อปกติ 1 ใบ)
| ขนาดจอ | ก่อน (develop) | หลัง (PR) |
|--------|----------------|-----------|
| 390 | before-group-orders-390.png — มีแค่ชื่อแคมเปญ ไม่มีสินค้า | after-group-orders-390.png |
| 1280 | before-group-orders-1280.png | after-group-orders-1280.png |

## ตรวจจากมุมผู้ใช้ (หลังแก้ ที่ 390 และ 1280)
| กรณี | Result |
|------|--------|
| ชื่อแคมเปญยังเป็นหัวแถว ส่วนสินค้าอยู่ใต้หัวและเหนือแถว meta ทุกแถว | pass |
| รูปสินค้า 64×64 (±0.5) ทุกแถว มีรูปจริงสำหรับสินค้าที่มีรูป | pass |
| สินค้าไม่มีรูป → placeholder ไม่มี `img` | pass |
| จำนวน `x2` ตรงกับ units ของแถวรอจ่าย | pass |
| สถานะ, "ชำระภายใน", ปุ่ม "ชำระเงิน" และ "ออกจากกลุ่ม" ยังอยู่ | pass |
| ชื่อสินค้ายาวตัดบรรทัด ไม่ล้นแถว และหน้าไม่ล้นจอ (`scrollWidth − innerWidth = 0`) | pass |
| คำสั่งซื้อปกติอยู่ใต้ส่วนกลุ่มและเหมือนเดิม | pass |
| ข้อความคืนเงิน (ยกเลิกหลังได้รับเงิน) ยังแสดงใต้ preview | pass |
| e2e ที่อ้างแถวกลุ่ม: `gb-n10-paid-group-order-once`, `group-buy-account-orders`, `group-buy-ui-polish`, `sfui-9e-font` | pass 12, ข้าม 2 (Stripe — รอ CI) |

## Negative/edge
- เปลี่ยนชื่อสินค้าและลบรูปหลัง join → แถวยังแสดงชื่อและรูปตอน join (snapshot ของ line item) — pass
- ลบสินค้าหลัง join → หน้าไม่พัง แถวยังมีชื่อสินค้าและปุ่มชำระเงิน — pass
- ลูกค้าอื่นเรียก GB-8 → ไม่เห็นแถวของลูกค้านี้; ไม่ login → 401 — pass

CI artifact: `e2e-evidence-<i>`
