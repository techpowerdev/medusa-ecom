# ADR-038 Flash sale: สิทธิ์ไม่พอ → ส่วนที่เกินคิดราคาปกติ (แบ่งราคาในแถวเดียว) ด้วย "มุมมองหน่วยที่มีสิทธิ์" ใน `setPromotionContext`

Status: accepted (owner 2026-11-30 — ยอมรับทาง A/R1/S1 และการแสดงสองบรรทัดย่อย "ราคาแฟลชเซล × k / ราคาปกติ × (n−k)" ในแถวเดียว; Q-R52-1 = ก, Q-R52-2 = ก, Q-R52-3 = ก, Q-R52-4 = ก — v0.4.0 release แล้ว 2026-11-30)
วันที่: 2026-11-30 · spec: `docs/spec/03-flash-sale.md` หัวข้อ "Follow-up รอบ 52" (กฎข้อ 34–40, AC-36–AC-42, FS-29–FS-35)
ตรวจบน develop `eebc0497` · Medusa `2.22.1` (source ใน `node_modules`)
เกี่ยวข้อง: ADR-003 (flash sale บน Promotion module — **ขยายความ** ข้อ "โค้ดของเราไม่คำนวณจำนวนส่วนลดเอง" ดูหัวข้อ Decision ข้อ 2), ADR-009 (code ชนะ flash — คงเดิม)

## Context
- owner (2026-11-30): "ตอนนี้ไม่สามารถซื้อสินค้าได้อีกเลย กรณีที่สินค้านั้นอยู่ใน flashsale และลูกค้าคนนั้นซื้อครบสิทธิ์ไปแล้ว จริงๆควรซื้ออีกได้ แต่แค่ไม่ได้ราคา flashsale เฉยๆ"
- คำตัดสิน owner 2026-11-30: (1) ใช้สิทธิ์ครบ → ซื้อได้ราคาปกติ (2) สิทธิ์เหลือไม่พอ (เหลือ 1 สั่ง 3) → 1 ชิ้นราคา flash + 2 ชิ้นราคาปกติ แถวสินค้าบอกชัดว่ากี่ชิ้นได้ราคาพิเศษ
  (3) total cap ครบ → ซื้อราคาปกติได้ ป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" (4) ออกเป็น hotfix v0.4.1
- พฤติกรรมปัจจุบัน: ส่วนลด flash เป็น automatic promotion ที่ Medusa ใส่ให้ **ทุกหน่วยของ line** (จำกัดด้วย `max_quantity` ของ promotion เท่านั้น); hook ตอน complete
  (`complete-cart-validate.ts` → `reserveFlashSaleForCart`) นับ quantity เต็ม (spec 03 กฎข้อ 9) แล้ว `FLASH_LIMIT_EXCEEDED`/`FLASH_SOLD_OUT`; storefront ปิดปุ่ม (กฎข้อ 18, 20, 26)
  → ลูกค้าที่ใช้สิทธิ์ครบซื้อสินค้านั้นไม่ได้เลยจนแคมเปญจบ
- ข้อจำกัดที่ต้องคง: Medusa เป็นผู้คำนวณเงินส่วนลด (ADR-003, spec 03 กฎข้อ 2); ตัวนับจริงยังเป็น SQL atomic ตอน complete (`reserveForCart`); ไม่มี guest (cart มี customer เสมอ)

### สิ่งที่ Medusa 2.22.1 มี (ตรวจจาก source)
| กลไก | หลักฐาน | ใช้ได้ไหม |
|---|---|---|
| `application_method.max_quantity` จำกัดหน่วยที่ลดต่อ line | `@medusajs/promotion/dist/utils/compute-actions/line-items.js:38, 65–79`; `@medusajs/utils/dist/totals/promotion/index.js:117–129` (allocation `each`: ฐาน = `subtotal ÷ quantity × max_quantity`), `:25–27` (fixed) | เป็นค่า**ของ promotion** (เท่ากันทุกลูกค้า/cart) — ตั้งต่อลูกค้าไม่ได้ |
| allocation `once` (quota `max_quantity` รวมทุก line เรียงราคาต่ำก่อน) | `line-items.js:32–34, 57–67, 92–96` | quota ยังเป็นค่าของ promotion — ตั้งต่อลูกค้าไม่ได้ |
| campaign budget `use_by_attribute` (เช่น `customer_id`) | `usage.js:22–42`; `services/promotion-module.js:243–261` (`registerCampaignBudgetUsageByAttribute_(…, 1, …)` = **1 ต่อ order**), `:519–545` (ครบแล้ว **ข้ามทั้ง promotion**; automatic ที่ไม่มีค่า attribute ถูกข้าม) | นับต่อ order ไม่ใช่ต่อหน่วย และไม่มีการลดบางส่วน — ไม่ตรงกับ "1 ชิ้นราคา flash + 2 ชิ้นราคาปกติ" |
| `promotion.limit`/`used` | `promotion-module.js:547–555` | ทั้งระบบ ไม่ใช่ต่อลูกค้า |
| hook `setPromotionContext` ของ `updateCartPromotionsWorkflow` — "The returned object is merged on top of the cart context, allowing you to override existing context" | `@medusajs/core-flows/dist/cart/workflows/update-cart-promotions.js:37, 76–93`; `steps/get-actions-to-compute-from-promotions.js:28–32` (`{ ...computeActionContext, ...result }` — shallow); `utils/schemas.js:7` (result = record ใดก็ได้) | **ใช้** — override `items` ของ context ได้ทางการ |
| hook ทำงานทุกเส้นทางที่ Medusa คำนวณ promotion ของ cart | `refresh-cart-items.js:166–173` และ `create-carts.js:216` เรียก `updateCartPromotionsWorkflow.runAsStep` (add/update/delete line, `POST /store/carts/:id`, `POST /store/carts/:id/promotions`) | ใช้ — PROMO-1 พึ่งพฤติกรรมเดียวกันอยู่แล้ว (spec 03 กฎข้อ 6b) |
| item ที่ `subtotal ≤ 0` ถูกข้าม | `line-items.js:119–136` | ใช้กับ line ที่สิทธิ์ = 0 |
| adjustment เดิมถูกลบจาก `items[].adjustments` ของ context | `promotion-module.js:415–426, 485–502` | มุมมองต้องคง `adjustments` ของ item เดิม |
| cart ใน hook มี `customer.*`, `items.*`, `items.product.*`, `items.adjustments.*` | `utils/fields.js:10–61` (`cartFieldsForRefreshSteps`) | พอสำหรับหา customer/line |
| complete ไม่คำนวณ promotion ใหม่ (ใช้ adjustment ที่บันทึกไว้) และสร้าง order item ใหม่จาก cart item (id ใหม่, คง `variant_id`) | `complete-cart.js:342–345, 385–397` | race ตอน complete ต้องปฏิเสธ (ไม่ใช่แก้ cart ใน `validate`); หน้า order จับคู่ด้วย `variant_id` |
| ไม่มีที่เก็บ "จำนวนหน่วยที่ได้ส่วนลด" ต่อ adjustment | action `addItemAdjustment` มีแค่ `item_id`, `amount`, `code`, `is_tax_inclusive` (`line-items.js:97–104`) | ต้องเก็บเอง (ข้อ 3 ด้านล่าง) |

ตรวจ https://medusajs.com/integrations แล้ว: ไม่มี plugin สำหรับ per-customer unit cap ของ promotion ที่รองรับ 2.22.1

## Options

### ก. วิธีให้ส่วนลดเฉพาะ k หน่วยของ line
| ตัวเลือก | ข้อดี | ข้อเสีย |
|---|---|---|
| **A. "มุมมองหน่วยที่มีสิทธิ์"** — `setPromotionContext` คืน `items` ที่ line ของ flash campaign ซึ่งสิทธิ์เหลือ k < หน่วยที่จะลด ถูกแทนด้วย item เดิมที่ `quantity = k`, `subtotal`/`original_total` = (ค่าเดิม ÷ quantity) × k; k = 0 → 0 (Medusa ข้าม) | ใช้ hook ทางการที่ "override existing context" ได้; Medusa คำนวณเงินส่วนลดเองทุกแบบ (percentage/fixed/tax-inclusive) เหมือน line ที่มี k ชิ้น; แถวเดียว adjustment เดียว; ไม่มี infra ใหม่; ใช้ handler เดิมของ PROMO-1 | ต้องรู้ก่อนว่า line ใดได้ flash → `computeActions` ครั้งแรกแบบอ่านอย่างเดียว (dry run) ต่อการคำนวณ cart; automatic promotion อื่นที่ไม่ใช่ flash ซึ่ง target line เดียวกันเห็นมุมมองเดียวกัน (ข้อจำกัด Q-R52-3); เราคูณ/หารฐาน (unit × k) ด้วย `MathBN` |
| B. แตก line เป็น 2 line (flash k + ปกติ n−k) แยกด้วย metadata + target rule | Medusa ทำทุกอย่างตามปกติ | owner ต้องการแถวเดียว; ต้องเขียน cart เบื้องหลังทุกครั้งที่สิทธิ์เปลี่ยน (ชน PAY-28 guard/ลบ payment session); `addToCart` รวม line ตาม variant+metadata; store API แก้ metadata ของ line ได้ (ลูกค้าปลอมได้) |
| C. promotion หลายชั้น (`max_quantity` = 1..L) + rule บน context ที่ hook ตั้ง | Medusa คำนวณตรง | admin/ระบบต้องสร้าง L promotion ต่อ flash promotion และ sync เมื่อแก้; หลาย line ในแคมเปญเดียวทำไม่ได้ |
| D. ปรับ `amount` ของ adjustment เอง (× k/n) หลัง Medusa คำนวณ | ตรงไปตรงมา | เราคำนวณเงินส่วนลดเอง (ฝ่า ADR-003); `updateCartPromotionsWorkflow` ไม่มี hook หลังคำนวณ; ต้องจัดการ tax-inclusive เอง |
| E. campaign budget `use_by_attribute` (`customer_id`) | ของ Medusa ล้วน | นับ 1 ต่อ order และข้ามทั้ง promotion เมื่อครบ — ไม่มีการลดบางส่วน (ตาราง Context) |
| F. คงเดิม (ปิดปุ่ม/ปฏิเสธ) | ไม่มีงาน | owner ปฏิเสธ (2026-11-30) |

### ข. race ตอน complete (สิทธิ์/cap ลดลงหลังคำนวณราคา cart)
| ตัวเลือก | ข้อดี | ข้อเสีย |
|---|---|---|
| **R1. ปฏิเสธด้วย code เดิม** (`FLASH_LIMIT_EXCEEDED`/`FLASH_SOLD_OUT`) เมื่อหน่วยราคา flash ที่ cart ถูกคำนวณไว้ > ที่เหลือจริงใต้ lock → storefront ให้ Medusa คำนวณใหม่แล้วให้ลูกค้ายืนยัน (กลไกเดียวกับ `PROMOTION_ENDED` ของ FS-28); ตัดเงินแล้ว → Medusa คืนเงินเต็มจำนวนตามเส้นทางเดิม (กฎข้อ 27/29) | ไม่มีทางตัดเงินผิดยอด: ยอดที่จ่าย = ยอดของ cart ที่ลูกค้าเห็น และหน่วยที่จอง = หน่วยที่ได้ส่วนลด; ใช้ SQL atomic + allow-list + ข้อความเดิม | ลูกค้าที่แพ้ race ต้องยืนยันใหม่ (บัตร: เห็นการตัด + คืนเงิน — เหมือน FS-22 เดิม) |
| R2. จองเท่าที่เหลือแล้ว complete ต่อ | ไม่ต้องยืนยันใหม่ | ส่วนลดใน order มากกว่าหน่วยที่จอง → ร้านเสียเงิน / เกิน limit |
| R3. คำนวณ promotion ใหม่ใน hook `validate` ของ complete | ไม่ต้องยืนยันใหม่ | docs ของ workflow ห้าม mutate cart ใน `validate`; ยอดที่ authorize/capture แล้วไม่ตรงยอดใหม่ |

### ค. ที่เก็บ "หน่วยราคา flash" ของแต่ละ line (ให้ complete จองถูกและ storefront แสดงได้)
| ตัวเลือก | ข้อดี | ข้อเสีย |
|---|---|---|
| **S1. model ใหม่ `FlashSaleCartAllocation` ใน module `flash_sale`** เขียนโดย hook เดียวกัน (พร้อม compensation) | ลูกค้าแก้ไม่ได้; complete อ่านตรง; route แสดงผลอ่านตรง | ตาราง + migration ใหม่ |
| S2. `cart.metadata` / `line_item.metadata` | ไม่มีตารางใหม่ | store API (`POST /store/carts/:id`, `POST …/line-items/:id`) แก้ metadata ได้ → ลูกค้าลดหน่วยที่ถูกจองได้ (เสียเงิน) |
| S3. ไม่เก็บ — complete คำนวณซ้ำ (dry run อีกครั้ง) แล้วเทียบ `amount` | ไม่มีตาราง | ต้องดึง cart ใหม่ด้วย field ของ refresh (`completeCartFields` ไม่มี `items.product.*`); เทียบเงินไม่บอกจำนวนหน่วยเมื่อ `max_quantity` ตัด; storefront ยังต้องรู้ k ต่อแถว |

## Decision
1. **ก = A, ข = R1, ค = S1** (spec 03 กฎข้อ 34–37)
2. **ขยายความ ADR-003 / spec 03 กฎข้อ 2**: Medusa ยังเป็นผู้คำนวณ**จำนวนเงินส่วนลด** (action `addItemAdjustment` จาก `computeActions`) — โค้ดของเราคำนวณเพียง
   "ฐานของหน่วยที่มีสิทธิ์" ที่ส่งเข้า context (`subtotal ÷ quantity × k` และ `original_total ÷ quantity × k` ด้วย `MathBN` — สูตรเดียวกับที่ Medusa ใช้หาราคาต่อหน่วยเอง
   `totals/promotion/index.js:41–46, 118`) และ**ห้าม**แก้ `amount` ของ adjustment; integration test เทียบ adjustment ของ line qty n ที่ได้สิทธิ์ k กับ adjustment ที่ Medusa ให้ line qty k ของลูกค้าที่มีสิทธิ์เต็ม (ค่าที่คาดมาจาก Medusa ไม่คำนวณใน test)
3. จัดสรรสิทธิ์: R = min(`per_customer_limit` − usage, `total_cap` − `units_sold`) ตัดที่ 0 (ไม่มีทั้งคู่ = ไม่จำกัด) แจกให้ line ของแคมเปญตามลำดับที่เพิ่มลงตะกร้า (Q-R52-1) ต่อ line ไม่เกิน min(quantity, `max_quantity`)
4. หน่วยที่นับ/จอง/คืน = หน่วยราคา flash เท่านั้น (แทน "quantity เต็ม" ของกฎข้อ 9) — คืนสิทธิ์ (กฎข้อ 10) คืนตาม reservation จึงคืนเฉพาะหน่วยราคา flash อัตโนมัติ
5. cart ที่มี adjustment flash แต่ไม่มี allocation ตรง (cart ก่อน deploy หรือ quantity ไม่ตรง) → complete นับ quantity เต็มแบบเดิม (ทิศที่ร้านไม่เสียเงิน; ล้ม → storefront ให้ Medusa คำนวณใหม่)
6. ไม่เพิ่ม infra/dependency; ไม่เปลี่ยน allow-list ของ PROMO-2 (code เดิม ความหมายใหม่ = "สิทธิ์ลดลงหลังคำนวณราคา cart")

## Consequences
+ ลูกค้าซื้อได้เสมอ (ราคาปกติส่วนที่เกิน) ตามคำตัดสิน owner; ยอดเงินมาจาก Medusa; ตัวนับจริงยังเป็น SQL atomic ใต้ lock เดิม
+ แถวเดียว adjustment เดียว — สรุปยอด SFUI-24a ไม่เปลี่ยน; แถวสินค้าแสดงสองบรรทัดย่อยจากข้อมูล allocation (spec 03 กฎข้อ 39)
+ แก้ข้อบกพร่องเดิมไปด้วย: line ที่ `max_quantity` ตัด (qty 3, max 1) ไม่ถูกนับ 3 หน่วยอีก (AC-2b เดิม)
− `computeActions` 2 ครั้งต่อการคำนวณ cart ที่มีลูกค้า (ครั้งแรกอ่านอย่างเดียว) + เขียน allocation ไม่กี่แถว — ข้ามทั้งหมดเมื่อมีโค้ด (ADR-009) หรือระบบไม่มี `FlashSaleConfig` เลย
− ข้อจำกัด: automatic promotion ที่ไม่ใช่ flash และ target line เดียวกันถูกคำนวณบนมุมมองหน่วยที่มีสิทธิ์ด้วย (Q-R52-3); promotion flash แบบ allocation `once`/`across`
  หรือ target `order` นับหน่วยตาม allocation ซึ่งอาจมากกว่าหน่วยที่ Medusa ลดจริง (ทิศที่ร้านไม่เสียเงิน — กฎข้อ 14 เดิมกำหนด flash เป็น target `items` อยู่แล้ว)
− ลูกค้าที่แพ้ race ต้องยืนยันใหม่ (เหมือน `PROMOTION_ENDED`); บัตรที่ตัดแล้วถูกคืนเงิน (เหมือน FS-22/FS-24)
− bump Medusa: ต้องตรวจซ้ำว่า `setPromotionContext` ยัง merge แบบ shallow, item `subtotal ≤ 0` ยังถูกข้าม และฐาน `each` ยังเป็น `subtotal ÷ quantity` (เพิ่มในเช็กลิสต์ bump ของ spec 07 ใน FS-31)
