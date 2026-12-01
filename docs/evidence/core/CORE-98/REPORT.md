# QA — CORE-98 (PR #698) · spec 01 AC-195 (กฎข้อ 154)

ทดสอบบน production build: backend `NODE_ENV=production medusa build` + `medusa start` (:9360), storefront `next build` + `next start` (:8360)
HEAD `6264be80` (branch `feat/CORE-98-overview-pagination-toggle`), DB ของ qa แยก, Stripe test mode เท่านั้น, viewport 1280×800

| AC | Result | Evidence |
|----|--------|----------|
| AC-195 (a) GB-8 อ่านล้ม + ไม่มี order → overview ไม่แสดง "ยังไม่มีคำสั่งซื้อ" | pass | qa-overview-gb8-failed-1280.png |
| AC-195 (b) มีแต่ membership กลุ่ม → ไม่มี `<ul data-testid="orders-wrapper">` ว่าง และมีลิงก์ "ดูทั้งหมด" | pass | qa-overview-group-only-1280.png |
| AC-195 (c) /store ≥ 2 หน้า: Tab ถึงลิงก์ `aria-current="page"`, Enter ที่หน้า 2 → focus อยู่ที่ลิงก์หน้า 2 (`--repeat-each=3`) | pass (3/3) | store-pagination-focus-page-2-1280.png |
| AC-195 (d) toggle "เฉพาะสินค้าลดราคา" แสดงจำนวนของสถานะเปิด และตรงกับผลจริงหลังกด | pass | qa-on-sale-toggle-on-1280.png |

## วิธีตรวจ (มุมผู้ใช้)
- (a) ทำให้ GB-8 ล้มจริงฝั่ง server (เปลี่ยนชื่อตาราง `group_buy_membership` ใน DB ของ qa ชั่วคราว จนได้ 500 จาก `/store/customers/me/group-buy/memberships`) แล้วตั้งชื่อคืนเมื่อจบ
  ขั้น control ตอน GB-8 ปกติ: ลูกค้าที่ไม่มี order เห็น `no-orders-message` และไม่มี `orders-wrapper` เมื่อ GB-8 ล้ม: ไม่มี `no-orders-message`, ไม่มี `orders-wrapper` และไม่มี `ul` ที่ไม่มี `li` ใน `overview-page-wrapper`
- (b) ลูกค้าที่มีแต่ membership กลุ่ม (`groupBuyOrder`): เห็น `overview-orders-view-all`, ไม่มี `no-orders-message`, ไม่มี `orders-wrapper` และไม่มี `ul` ว่าง
- (c) `e2e/core-98-search-pagination-focus.spec.ts` ของ PR (route mock แบบ AC-189 → 4 หน้า): Tab จากต้นหน้าหยุดที่ "หน้า 1" (`aria-current=page`), Tab แล้ว Enter ที่ "หน้า 2" → `aria-current` ย้ายไปหน้า 2 และ `document.activeElement` คือลิงก์หน้า 2 ทั้งหลังผลโหลดนิ่ง ตรวจด้วยตาว่ามี focus ring ที่ลิงก์หน้า 2
  (ผลบนหน้า 2 ขึ้น "ไม่พบสินค้า…" เพราะ mock ขยายแค่ `count` ไม่ใช่ defect)
- (d) สร้างสินค้า 3 ชิ้นที่ติด tag ของ run โดยลดราคา 2 ชิ้นด้วย price list แบบ sale: ตอนปิด toggle แสดง "(2)" → กดเปิดเหลือ 2 ชิ้น และป้ายยังเป็น "(2)" ไม่ใช่ "(3)" → กดปิดกลับเป็น 3 ชิ้น ป้ายยัง "(2)"

## Mutation (ย้อน 3 ไฟล์แอปเป็น `origin/develop` แล้ว build ใหม่)
- (b) ล้ม: `orders-wrapper` นับได้ 1 (`ul` ที่ไม่มี `li`)
- (d) ล้ม: ป้ายแสดง "เฉพาะสินค้าลดราคา(3)" ตอนเปิด
- (a) ล้มที่ขั้น control เพราะเจอ `ul` ว่างแบบเดียวกับ (b) ก่อนจะไปถึงขั้นที่ทำให้ GB-8 ล้ม จึงยืนยันเฉพาะ (a) บน develop ไม่ได้ ส่วนนี้ใช้ unit ของ PR ที่แจ้งว่าล้มบน develop ประกอบ
- ทั้งหมดผ่านอีกครั้งหลังคืนโค้ด PR

## Regression
- e2e ที่อ้าง overview และ /store ผ่าน 30/30: `core-102-stale-jwt-401`, `core-23b-account-progress`, `core-68-orders-pagination`, `core-73-register-existing-email`, `core-78-orders-page-cleanup`, `core-92-overview-pagination`, `core-79-login-link-mobile`, `sfui-19c-search-pagination`, `sfui-19d-refinements`, `sfui-9d-font`, `thai-ui-account`
- unit Vitest `core-98-overview-toggle` และ `core-92-overview-pagination` ผ่าน 12/12

## Negative / edge case
| กรณี | ผล |
|---|---|
| toggle ลดราคาเปิดอยู่ แล้ว reload (สถานะมาจาก URL `product[toggle][on_sale_thb]=true`) | pass — ยังเปิดอยู่, 2 ชิ้น, "(2)" |
| กด toggle ซ้ำเร็วสองครั้ง (dblclick) | pass — สถานะสุดท้ายถูกต้อง, 2 ชิ้น, "(2)" |
| Enter ที่หน้าสุดท้าย (หน้า 4) | pass — focus อยู่ที่ลิงก์หน้า 4 และ Shift+Tab กลับไปหน้า 3 ได้ |

## ข้อสังเกต (นอก AC ไม่ block)
- เมื่อ GB-8 ล้ม ใต้หัวข้อ "คำสั่งซื้อล่าสุด" ของ overview จะว่างเปล่า ไม่มีข้อความ error และไม่มีลิงก์ "ดูทั้งหมด" ต่างจากหน้า orders ที่แสดง `group-orders-error` (spec 04 กฎข้อ 32e1) อาจพิจารณาเพิ่มข้อความหรือลิงก์ไปหน้า orders ในรอบถัดไป
- URL ของ InstantSearch อัปเดตช้ากว่าการกรองเล็กน้อย (write delay) ถ้า reload ทันทีหลังกด toggle สถานะจะยังไม่อยู่ใน URL เป็นพฤติกรรมเดิมของ InstantSearch ไม่ใช่ defect ของ PR นี้
- qa ตรวจที่ `6264be80`; commit `39a17d28` (แก้ตาม review: export, fixture unit, รอ response แทน `networkidle` ใน e2e focus) ตามมาหลัง qa — ยืนยันด้วย CI

## รูป
- qa-overview-gb8-failed-1280.png
- qa-overview-group-only-1280.png
- store-pagination-focus-page-2-1280.png
- qa-on-sale-toggle-on-1280.png

Playwright HTML report และ trace ของ test ที่ล้มดูได้ใน CI artifact `e2e-evidence-<i>`
