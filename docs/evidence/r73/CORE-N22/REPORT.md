# QA CORE-N22 — เพดานตัวเลือกจำนวนตามสต็อก (spec 01 กฎข้อ 202, AC-572–573)

PR #1075 · head 02a07349 · prod build (backend `medusa start`, storefront `next build && next start`) · viewport 390×844 และ 1280×800

| AC | Result | Evidence |
|----|--------|----------|
| AC-572 | pass | unit `src/core-n22-stock-cap.test.ts` ผ่าน 23/23 (vitest) |
| AC-573 | pass | `e2e/core-n22-stock-cap.spec.ts` ผ่าน; qa spec 390/1280 ผ่าน 2/2 — 01-pdp-s-stock2-390.png, 02-pdp-m-stock50-1280.png, 03-cart-notice-left2-1280.png, 04-cart-soldout-disabled-390.png |
| กฎ 202d (ข้อความ INSUFFICIENT_INVENTORY_MESSAGE คงเดิม) | pass | 05-cart-backend-reject-1280.png |

## สิ่งที่ตรวจ (สินค้า 5 variant: S สต็อก 2, M สต็อก 50, L ไม่ manage, XL backorder สต็อก 0, XXL สต็อก 0) — ทั้ง 390 และ 1280
- PDP: S → ตัวเลือก 1..2; M → 1..10; L (ไม่ manage) → 1..10; XL (backorder) → 1..10 และกดเพิ่มได้; XXL (สต็อก 0) → ปุ่ม "สินค้าหมด" disabled + `product-availability` "สินค้าหมด" เหมือนเดิม
- สลับ variant: M เลือก 8 → สลับไป S → แสดง 2 → เพิ่มลงตะกร้า → line S = 2 ตาม Store API (ไม่เกินสต็อก); กลับไป M ค่าเดิม 8 กลับมา (ตั้งใจไว้ ไม่เกินเพดานของ M)
- /cart: S 1..2, M 1..10, L 1..10, ไม่มี notice
- admin ลด M เหลือ 2 (cart มี 3) → reload → `cart-item-stock-notice` "สินค้าเหลือ 2 ชิ้น กรุณาลดจำนวน" เฉพาะแถว M, ตัวเลือก 1,2,3; เลือก 2 → notice หาย และหลัง reload ไม่กลับมา
- admin ตั้ง S = 0 → reload → "สินค้าหมดแล้ว กรุณาลบออกจากตะกร้า", `product-select-button` disabled, `product-delete-button` ใช้ได้ → ลบแล้วแถวหาย
- backend: ลด M เหลือ 4 โดยไม่ reload แล้วเลือก 6 → `product-error-message` = INSUFFICIENT_INVENTORY_MESSAGE จำนวนคง 3; ยิง Store API ตรง → 400 `insufficient_inventory`

## Negative/edge
- PDP ไม่นับจำนวนที่อยู่ในตะกร้าแล้ว: S สต็อก 2 อยู่ในตะกร้า 2 → PDP ยังให้เลือก 1..2 → กดเพิ่ม 1 → backend ปฏิเสธ, ตะกร้าคง 2 (ตรงกฎ 202b — backend ตรวจซ้ำ; follow-up รอบถัดไป)
- PDP เปิดค้างแล้วสต็อกลดตัดหน้า: `core-24` qa D-1 + `sfui-21e` AC-71 ผ่าน
- regression: spec ที่อ้าง `product-select-button`/`product-quantity-select` + core-24/core-48/sfui-21d/sfui-21e ผ่าน 74 ข้าม 10 (pay-27/pay-30 ต้องใช้ Stripe — รอ CI)

## Observation (ไม่ใช่ defect)
- 1280: ข้อความ `product-error-message` ที่ยาว (ของเดิมจาก CORE-48) ทำให้คอลัมน์ "จำนวน" ขยายไปทางซ้าย (05) ส่วน notice ใหม่สั้นจึงไม่เลื่อน (03)
