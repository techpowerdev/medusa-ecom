# ADR-009 GB membership หลายออเดอร์ต่อคน และ promotion exclusivity ผ่าน promotion context rule

สถานะ: accepted (เจ้าของโปรเจกต์, 2026-10-25) · ภาคผนวก 2026-12-01: rule exclusivity เป็น `eq "false"` (owner — OPS-47)
เกี่ยวข้อง: spec 04 (GB-1, GB-3), spec 03 (PROMO-1, FS-5, FS-6), ADR-003, ADR-004
ขยายความจาก ADR-003 ข้อ "กฎการซ้อน/exclusivity เป็นของ Medusa": Medusa ยังเป็นผู้ตัดสินว่าจะใช้ promotion ไหน
แต่เราป้อน context เพิ่มหนึ่ง attribute ให้ (ไม่ได้คำนวณส่วนลดเอง) — ไม่ขัด ADR-003

## เรื่องที่ 1 — GroupBuyMembership

### บริบท
spec 04 เดิมมี unique `(group_id, customer_id)` บน membership ซึ่งขัดกับ AC-12 (ลูกค้าคนเดียวมี 2 ออเดอร์
ในกลุ่มเดียว) และ AC-7 (ออกแล้วเข้าใหม่ — แถวเดิมที่ `cancelled` ยังชนกับ unique) กฎข้อ 3 และ Non-functional
อ้าง index `(campaign_id, customer_id)` แต่ membership ไม่มี `campaign_id` และ `order_id` เขียนไม่ตรงกันระหว่าง
spec ("unique") กับ data-model.md ("link → order")

### ทางเลือก
A. หนึ่ง membership ต่อคนต่อกลุ่ม (คง unique) แล้วแก้ AC-12 ให้ "1 คน = 1 ออเดอร์"
B. **หลายออเดอร์ต่อคนได้: 1 membership = 1 draft order, ลูกค้าเดียวมีได้หลายแถวในกลุ่มเดียว**
C. B + partial unique index `(campaign_id, customer_id) WHERE status <> 'cancelled'` — ใช้ไม่ได้ เพราะ
   คนเดียวมีหลายแถวที่ active ในกลุ่มเดียวได้ตาม B

### การตัดสินใจ
เลือก B (เจ้าของเลือก AC-12 เป็นหลัก)
1. เอา unique `(group_id, customer_id)` ออก
2. เพิ่ม `campaign_id` แบบ denormalized ใน membership (คัดลอกจากกลุ่มตอน join, ไม่เปลี่ยนภายหลัง) +
   index ธรรมดา `(campaign_id, customer_id)` และ `(group_id, status)` เพื่อให้ตรวจกฎต่อแคมเปญได้ใน query เดียว
3. กฎ "1 คน 1 กลุ่มต่อแคมเปญ" ตรวจใน `joinGroupWorkflow` ภายใต้ lock ไม่ใช้ unique index:
   ลูกค้ามี membership ที่ไม่ใช่ `cancelled` ในแคมเปญนี้อยู่ใน **กลุ่มอื่น** → 409 `GB_ALREADY_IN_OTHER_GROUP`
4. lock ของกลุ่มอย่างเดียวไม่พอสำหรับกฎข้ามกลุ่ม จึงกำหนด lock scope (ผ่าน Locking module ของ Medusa
   ที่ใช้ Redis อยู่แล้วตาม spec 07 — ไม่ใช่ infra ใหม่) ล็อกตามลำดับนี้เสมอเพื่อกัน deadlock:
   1. `group_buy:campaign:<campaign_id>` — เฉพาะเมื่อแคมเปญตั้ง `max_total_orders` (นับข้ามกลุ่ม)
   2. `group_buy:group:<group_id>` — ทุกครั้ง (status, `max_people_per_group`, ตัวนับ)
   3. `group_buy:customer:<campaign_id>:<customer_id>` — ทุกครั้ง (กฎข้อ 3 และ `max_units_per_person`
      เมื่อคนเดียวยิง join หลายกลุ่มพร้อมกัน)
5. ความหมายของข้อจำกัด/ตัวนับ (นับเฉพาะ membership ที่ไม่ใช่ `cancelled`):
   - `max_units_per_person`: ผลรวม `units` ของลูกค้าในแคมเปญ (ทุก membership) + จำนวนชิ้นใน cart ใหม่ ≤ ค่าที่ตั้ง
   - `max_people_per_group`: นับลูกค้าไม่ซ้ำ; สมาชิกเดิมสั่งเพิ่มได้แม้กลุ่มเต็มจำนวนคนแล้ว
   - `max_total_orders`: นับ membership ทั้งแคมเปญ
   - `progress_orders` = จำนวน membership, `progress_units` = ผลรวม units, `progress_people` = ลูกค้าไม่ซ้ำ
6. `order_id` เป็นคอลัมน์ `text` unique บน membership (1 membership = 1 draft order) และนิยาม
   **read-only module link** `group_buy_membership ↔ order` ด้วย `defineLink({ linkable, field: "order_id" },
   OrderModule.linkable.order, { readOnly: true })` — เป็น convention ของ Medusa (แบบเดียวกับ cart → customer)
   ไม่มี link table ไม่ต้องใช้ `link.create`; ใช้ `query.graph` อ่าน order จาก membership ได้

### ผลที่ตามมา
+ AC-7 และ AC-12 เป็นไปได้โดยไม่มี constraint ชน
+ query ต่อแคมเปญใช้ index เดียว ไม่ต้อง join กลุ่ม
− กฎข้อ 3 ไม่มี DB constraint คุ้มกัน — ความถูกต้องขึ้นกับ lock ใน workflow; ต้องมี concurrency test
  (spec 04 AC-18)
− การ leave ต้องคำนวณว่าเป็น membership สุดท้ายของลูกค้าในกลุ่มหรือไม่ก่อนลด `progress_people`
− เมื่อตั้ง `max_total_orders` การ join ทั้งแคมเปญถูก serialize; ยอมรับได้ในสเกล v1

## เรื่องที่ 2 — Promotion exclusivity (flash / group buy / code อื่น)

### บริบท
builder PROMO-1 ตรวจ source Medusa 2.22.1: Promotion module ไม่มี exclusivity แบบ native;
`updateCartPromotionsWorkflow` มี hook `validate` (ปฏิเสธได้อย่างเดียว) และ `setPromotionContext`
(เติม context ที่ใช้ประเมิน promotion rule); automatic promotion ที่ตรงเงื่อนไขถูกใส่เสมอ; add-to-cart วิ่งผ่าน
`refreshCartItemsWorkflow` ซึ่งเรียก `updateCartPromotionsWorkflow` ซ้ำ ดังนั้น hook `validate` อย่างเดียว
ทำให้ "code ชนะ flash" ไม่ได้ (ปฏิเสธ automatic promotion ไม่ได้ และจะทำให้ add-to-cart error)

### ทางเลือก
A. hook `validate` ปฏิเสธทุกกรณีที่ซ้อน — ทำไม่ได้กับ automatic promotion (ดูบริบท)
B. ลบ flash adjustment เองหลัง workflow — เท่ากับคำนวณส่วนลดเอง ขัด ADR-003
C. **hook `setPromotionContext` ใส่ flag ลง context; flash promotion มี rule ที่ต้องการ flag ≠ `"true"`
   แล้วให้ Medusa ตัดสินเอง**
D. ระบุ flash ด้วย link ไป module `flash_sale` — ผูก PROMO-1 กับ FS-1 และ promotion ที่ไม่ได้ตั้ง config จะหลุด

### การตัดสินใจ
เลือก C
1. constant `EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE = "exclusivity.code_applied"` และ helper
   `exclusiveAutomaticRule()` → `{ attribute: "exclusivity.code_applied", operator: "ne", values: ["true"] }`
   ส่งมอบใน PROMO-1 (pure, unit test ได้)
2. **exclusive automatic promotion** = promotion ที่ `is_automatic=true` และมี rule ข้างบน ไม่พึ่ง module `flash_sale`
3. hook `setPromotionContext` ตั้งค่า `exclusivity.code_applied` เป็น `"true"` หากชุด code **ผลลัพธ์**ของการเรียกนี้
   (คิดตาม `action` add/remove/replace จาก code เดิมของ cart + input) มี promotion ที่ `is_automatic=false`
   อย่างน้อยหนึ่งตัว (รวม `GB-*`) มิฉะนั้นตั้งเป็น `"false"` — ต้องตั้งค่าเสมอ ไม่ปล่อยว่าง
   (**หมายเหตุ 2026-12-26: นับเฉพาะ promotion ที่ active — ดูภาคผนวก CORE-N38 ท้ายเอกสาร; ข้อ 5 ใช้นิยามเดียวกัน · context ของข้อนี้เพิ่ม dry run `computeActions` — ภาคผนวก CORE-N39 (ข้อ 5 ไม่เปลี่ยน)**)
4. ผล: มี code ใดๆ → Medusa ไม่ใส่ flash ("code ชนะ"); ลบ code ออก → flash กลับมาเองในการคำนวณครั้งถัดไป;
   เข้าร่วม group buy (`GB-*` คือ code) → ส่วนลด GB ชนะ flash หลุดด้วยกลไกเดียวกัน
5. hook `validate`: ปฏิเสธ (`PROMOTION_NOT_COMBINABLE`) เมื่อชุด code ผลลัพธ์มี `GB-*` ร่วมกับ code อื่นที่
   `is_automatic=false` (spec 04 กฎข้อ 7) — ไม่ปฏิเสธกรณี flash + code
6. ด่านสำรอง: hook `validate` ของ `completeCartWorkflow` ปฏิเสธ (`PROMOTION_NOT_COMBINABLE`) หาก cart มี
   exclusive automatic promotion ร่วมกับ code ใดๆ หรือมี `GB-*` ร่วมกับ code อื่น
7. flow สร้าง/ตั้งค่า flash sale ต้องใส่ rule นี้ให้ทุก automatic promotion ของแคมเปญ (FS-5);
   promotion ที่ไม่มี rule = ไม่ exclusive ซ้อนกับ code ได้ตามปกติของ Medusa

### ผลที่ตามมา
+ ไม่มีการคำนวณส่วนลดเอง; ทำงานเหมือนกันทั้ง apply code, add-to-cart และ refresh
+ PROMO-1 ไม่ขึ้นกับ module `flash_sale`
− ถ้าลืมใส่ rule ให้ flash promotion มันจะซ้อนกับ code ได้ — บรรเทาด้วย FS-5 (ใส่ให้อัตโนมัติ + เตือนใน widget)
  และด่านสำรองตอน complete จะไม่จับกรณีนี้เพราะระบุ exclusive ด้วย rule
− rule attribute ที่ไม่อยู่ในรายการของ admin UI ต้องเพิ่มผ่าน admin API/workflow (`addPromotionRulesWorkflow`)
  ไม่ใช่ฟอร์ม promotion ของ Medusa
− พฤติกรรม spec 03 AC-8 เปลี่ยนจาก "ปฏิเสธ code เมื่อมี flash" เป็น "code ชนะ flash หลุด" เพื่อให้ผลลัพธ์ไม่ขึ้นกับลำดับการกระทำ

## ภาคผนวก 2026-12-01 — rule exclusivity เป็น `eq "false"` (OPS-47, Medusa 2.23.1)
ผู้ตัดสิน: owner 2026-12-01 (ทางเลือก ก) · เขียนโดย builder OPS-47 ใน PR #688 · spec: 03 กฎข้อ 6a/6g, 07 (OPS-47)

**บริบท** — ข้อ 1 ของการตัดสินใจเรื่องที่ 2 ใช้ rule `exclusivity.code_applied ne "true"` โดยอาศัยพฤติกรรม prefilter ของ
Promotion module ≤ 2.22.7: promotion ที่มี rule อ้าง attribute ที่ไม่มีใน context ถูกตัดทิ้ง**ทุก operator** flow ที่ไม่ส่ง
context ของเรา (draft order, order edit/exchange) จึงไม่ได้ flash เว้นแต่ส่ง code ของ flash ตรง
Medusa 2.23.1 (`@medusajs/promotion` `dist/utils/compute-actions/build-promotion-rule-query-filter-from-context.js:102–121`)
ตัดเฉพาะ rule ที่ operator **ไม่ใช่** `ne` → rule `ne "true"` ที่ไม่มี attribute ใน context ผ่าน → flash ซ้อนกับ code ใน
`createOrderWorkflow`/`refreshDraftOrderAdjustmentsWorkflow` (draft order ของ admin, draft order ของ `joinGroupWorkflow` —
CI #688 `group-buy-join.spec.ts` AC-14) และ `computeAdjustmentsForPreviewWorkflow` (order edit/exchange) = ส่วนลดเกินที่ไม่ตั้งใจ

**การตัดสินใจ** (แทนข้อ 1 ของเรื่องที่ 2; ข้ออื่นคงเดิม)
1. `exclusiveAutomaticRule()` → `{ attribute: "exclusivity.code_applied", operator: "eq", values: ["false"] }` — exclusive automatic
   ใช้ได้เฉพาะเมื่อ context บอกว่า "ไม่มี code"; ไม่มี context = ตัดทิ้งเหมือน 2.22.7 ทุก flow (operator ไม่ใช่ `ne`)
2. hook `setPromotionContext` ของ `updateCartPromotionsWorkflow` ยังตั้ง `"true"`/`"false"` **เสมอ** (ข้อ 3 เดิม) — cart ที่ไม่มี code
   ได้ flash ตามเดิม (`refreshCartPromotionAdjustmentsWorkflow` ถูกเรียกจาก `updateCartPromotionsWorkflow` เท่านั้นพร้อม context ของ hook)
3. เพิ่ม handler `computeAdjustmentsForPreviewWorkflow.hooks.setPromotionContext` (order edit/exchange ที่ carry over promotion — ส่ง code ของ
   `order.promotions` ตรง และค้นหา automatic เพิ่ม): ตั้ง `"false"` **เฉพาะเมื่อ `order.promotions` มี exclusive automatic อยู่แล้ว** ไม่งั้น `"true"`
   (owner 2026-12-01 ข้อ a, หลัง re-review #688 ที่วัด baseline จริง) ผลวัดบน develop 8c8441fe (2.22.7) เทียบ 2.23.1:

   | เคส (order edit + เพิ่ม item) | 2.22.7 | 2.23.1 + handler นี้ |
   |---|---|---|
   | 1 order ใช้ code + เพิ่มสินค้า flash | ไม่ได้ flash | เท่า |
   | 2 order flash A (ไม่มี code) + เพิ่มสินค้า flash A | flash A ทั้งสองชิ้น | เท่า |
   | 3 order มีแค่ automatic ที่ไม่ใช่ flash + เพิ่มสินค้า flash | ไม่ได้ flash | เท่า |
   | 4 order flash A + เพิ่มสินค้าของ flash B (แคมเปญอื่น) | ไม่ได้ flash B | **ได้ flash B** — owner ยอมรับ |
   | 5 order flash A + เพิ่มสินค้าของ automatic ที่ไม่ใช่ flash | ได้ทั้งคู่ | เท่า |
   | 6 order flash ครบ `per_customer_limit` + เพิ่มสินค้าเดิม | ได้ flash ทุกชิ้น (ไม่บังคับ limit) | เท่า |

   เคส 4 ต่างเพราะ context ค่าเดียวต่อการคำนวณแยก "flash ที่ order มีอยู่แล้ว" (ส่งเป็น code) กับ "flash แคมเปญอื่น" (ค้นหาอัตโนมัติ) ไม่ได้;
   ทางเลือกที่เอา handler ออกทำให้เคส 2, 4, 5 เสีย flash ของชิ้นเดิม (ยอดลูกค้าสูงขึ้น) จึงไม่เลือก — ทำให้เท่าทุกเคสต้องมีกลไกใหม่ (ADR แยก, backlog ใน ROADMAP)
   เคส 6: order edit ไม่ผ่าน allocation ของ FS-31 (hook อยู่ที่ cart) และ workflow ตั้ง `skip_usage_limit_checks` — เท่า 2.22.7 แต่แอดมินต้องตรวจยอด
   (คำเตือนใน `docs/guides/admin-promotions.md`)
4. draft order (`refresh-`/`compute-draft-order-adjustments`) ไม่ส่ง context → ไม่ได้ flash เหมือน 2.22.7 (FS-4 price preview ส่ง `"false"` เองตามเดิม)
5. `isExclusiveAutomatic` รู้จักทั้ง `eq "false"` และ `ne "true"` (เดิม) ระหว่าง migrate; migration script
   `src/migration-scripts/exclusivity-rule-eq-false.ts` แปลง rule เดิมตอน `medusa db:migrate` (รันครั้งเดียวตามกลไก migration script ของ
   Medusa และรันซ้ำได้) — runbook `docs/ops/production.md` หัวข้อ "อัปเกรด/ย้อนกลับ Medusa"

**ผลที่ตามมา**
+ draft order/order edit/exchange ไม่ได้ราคา flash ซ้อนกับ code เหมือนเดิม และไม่พึ่งพฤติกรรม prefilter ของ `ne` อีก
+ test: `ops-47-exclusivity-orders.spec.ts` (draft order ของ admin, order edit เคส 1–6 ตามตารางข้อ 3 — เคส 4/6 เป็น characterization, migration)
  และ `group-buy-join.spec.ts` AC-14
− order edit ที่ carry over promotion ของ order ที่มี flash แล้วเพิ่มสินค้าของ flash แคมเปญอื่นได้ราคา flash นั้น (ต่างจาก 2.22.7 — owner ยอมรับ 2026-12-01)
  และไม่บังคับ per_customer_limit/total_cap (เท่า 2.22.7) — แอดมินตรวจยอดใน preview ก่อนยืนยัน
− rule ที่สร้างผ่าน admin API เองต้องใช้ `eq "false"` (FS-5 ใส่ให้อัตโนมัติ) — rule `ne "true"` ที่เพิ่มหลัง migrate ยังนับเป็น exclusive ใน
  `isExclusiveAutomatic` (widget FS-5 ไม่เตือน) แต่จะซ้อนใน flow ที่ไม่มี context ได้ จนกว่ารัน migration script ซ้ำ
− ย้อนกลับไป image ก่อน OPS-47 (2.22.x): restore snapshot ได้ rule เดิมคืน; rule `eq "false"` ที่ค้างอยู่ทำงานกับ cart บน 2.22.x ได้ แต่ FS-5 ของโค้ดเก่า
  ไม่รู้จัก (เตือน/เพิ่ม rule `ne` ซ้อน) — runbook `production.md` ระบุวิธีจัดการ; downgrade ข้าม BullMQ ทำตาม runbook เดิม
− เช็กลิสต์ bump (spec 07) ต้องตรวจพฤติกรรม prefilter ของ Promotion module ทุกครั้ง

## ภาคผนวก r75 (2026-12-25) — กลุ่มครบเป้าแล้วปิดรับ join ใต้ lock
สถานะ: **accepted** (owner 2026-12-25 เลือกทาง ก) · spec 04 กฎ 70, GB-N17

**บริบท** — กลุ่มเปลี่ยนเป็น `succeeded` ผ่าน subscriber ของ `group_buy.group.succeeded` หลัง `joinGroupWorkflow` ปล่อย lock; `assertJoinAllowed` ไม่ตรวจครบเป้า
→ ระหว่างนั้น join ผ่านได้และคนเข้าเกินเป้า (เมื่อไม่ตั้ง `max_people_per_group` หรือตั้งเกินเป้า) owner สั่งตรวจครบเป้าใต้ lock และให้ตรวจว่าขัดข้อ 5 เรื่องที่ 1 ไหม
("สมาชิกเดิมสั่งเพิ่มได้แม้กลุ่มเต็มจำนวนคน") — ข้อ 5 พูดถึง `max_people_per_group` แต่ทับกันเมื่อเป้าเป็น people และ `max_people_per_group = target_value`

**ทางเลือก**
- ก. ครบเป้า → 409 `GB_GROUP_TARGET_REACHED` **ทุกคน** (รวมสมาชิกเดิม)
- ข. ครบเป้า → 409 เฉพาะคนใหม่ สมาชิกเดิมสั่งเพิ่มได้จนสถานะเปลี่ยน

**การตัดสินใจ** ก — ข้อ 5 ยังใช้ตามเดิมเมื่อกลุ่ม**ยังไม่ครบเป้า** (เต็มจำนวนคนแต่เป้าเป็น orders/units); ครบเป้า = สำเร็จตามดีไซน์หลัก
หลัง `succeeded` สมาชิกเดิมสั่งเพิ่มไม่ได้อยู่แล้ว (กฎ 10) ทาง ก ทำให้ผลไม่ขึ้นกับจังหวะของ subscriber · lock ลำดับเดิม ไม่มี lock ใหม่

**ผลที่ตามมา**
+ ความคืบหน้าไม่เกินเป้าจาก race · test พิสูจน์ได้โดยตั้ง progress ถึงเป้าขณะ `open`
− subscriber ที่ล้ม/ล่าช้าทำให้กลุ่มปิดรับจน job ตัดสินที่ `ends_at` (ผลเดิมคือ succeed — ถูกต้อง)


## ภาคผนวก 2026-12-26 — นับเฉพาะโค้ดที่ active ใน context exclusivity (CORE-N38)
สถานะ: **accepted** (owner 2026-12-26, Q-CORE-N38 = "ก แล้วค่อย ข") · เขียนโดย builder CORE-N38 · spec 01 กฎ 220, AC-665

**บริบท** — D-1 จาก qa #1120/#1124: ตะกร้ามีแฟลชแล้วใส่โค้ด `inactive`/`draft` → 200, `promotions` ว่าง และแฟลชหลุด (item_total 800 → 1000)
สาเหตุ: ข้อ 3 ของเรื่องที่ 2 นับ "promotion ที่ `is_automatic=false`" จาก query ด้วย `code` อย่างเดียว (ไม่ดู status/ช่วง campaign) →
context `"true"` ตัดแฟลช ส่วน Medusa 2.23.1 `computeActions` ใช้ `listActivePromotions_` (`status = active` + `starts_at`/`ends_at` ของ campaign)
จึงไม่ใส่โค้ดนั้น ผลคือไม่มีทั้งแฟลชและโค้ด (`getPromotionCodesToApply` ตรวจแค่ว่ามีโค้ดอยู่ จึงไม่ error)

**ทางเลือก**
- ก. นับเฉพาะโค้ดที่ active ตามนิยามเดียวกับ `listActivePromotions` — query เดียว ครอบ draft/inactive/campaign ไม่อยู่ในช่วง
- ข. dry run `computeActions` ด้วย context `"true"` ถ้าไม่มี action ของโค้ด manual ตัวใดให้ใช้ `"false"` — ครอบโค้ด active ที่ไม่ผ่าน rule/currency/limit/งบ
  แต่เพิ่ม `computeActions` หนึ่งครั้งต่อ call ที่มีโค้ด และต้องตัดสินว่าจะ dry run เฉพาะเมื่อมีแฟลช active หรือไม่ (ผูกกับ module `flash_sale` ขัดข้อ 2)

**การตัดสินใจ** ก ก่อน (CORE-N38) แล้วทำ ข ภายหลัง (CORE-N39)
1. ข้อ 3 ของเรื่องที่ 2 อ่านเป็น: `"true"` เมื่อชุด code ผลลัพธ์มี promotion `is_automatic=false` **ที่ active ตาม `listActivePromotions`** อย่างน้อยหนึ่งตัว
2. ข้อ 5 (hook `validate` — `GB-*` ห้ามซ้อน) ใช้นิยามเดียวกัน: `GB-*` + โค้ดที่ไม่ active ไม่ใช่การซ้อน (Medusa ไม่ใส่โค้ดนั้นอยู่แล้ว)
3. ข้อ 6 (ด่านสำรองตอน complete) และ handler ของ `computeAdjustmentsForPreviewWorkflow` (ภาคผนวก 2026-12-01 ข้อ 3) ไม่เปลี่ยน

**ผลที่ตามมา**
+ โค้ดที่ใช้ไม่ได้ไม่ทำให้ลูกค้าเสียราคาแฟลช; storefront ยังแสดง `PROMOTION_NOT_APPLICABLE` (โค้ดไม่อยู่ใน `cart.promotions`)
+ test: `integration-tests/http/core-n38-inactive-code-keeps-flash.spec.ts`
− โค้ด active ที่ไม่ผ่าน rule/limit/งบ ยังตัดแฟลชใน call นั้น (แฟลชกลับมาตอน refresh ครั้งถัดไป) จนกว่า CORE-N39

## ภาคผนวก 2026-12-26 — dry run `computeActions` ใน context exclusivity (CORE-N39)
สถานะ: **accepted** (owner 2026-12-26, Q-CORE-N38 = "ก แล้วค่อย ข" — นี่คือทาง ข; ขอบเขตการ dry run ตัดสินโดย session หลัก 2026-12-26) · เขียนโดย builder CORE-N39 ·
spec 01 กฎ 221, AC-666–667 · ไม่เขียนทับภาคผนวก CORE-N38 (ทาง ก ยังเป็นด่านแรก)

**บริบท** — หลัง CORE-N38 โค้ดที่ active ตาม `listActivePromotions` แต่ `computeActions` ไม่ให้ส่วนลด (rule ไม่ผ่าน เช่นยอดไม่ถึงขั้นต่ำ, currency ไม่ตรง,
`limit` ครบ, งบ campaign หมด, ไม่มี target) ยังตั้ง context `"true"` → แฟลชหลุดใน call นั้นทั้งที่ Medusa ไม่ใส่โค้ด

**การตัดสินใจ**
1. ข้อ 3 ของเรื่องที่ 2 อ่านเป็น: `"true"` เมื่อชุด code ผลลัพธ์มีโค้ด `is_automatic=false` ที่ active (ภาคผนวก CORE-N38) **และ** dry run `computeActions`
   ด้วยชุด code เดียวกันกับ context ของ cart + `exclusivity.code_applied = "true"` ได้ action `addItemAdjustment`/`addShippingMethodAdjustment` ของโค้ดนั้นอย่างน้อยหนึ่งตัว
2. **dry run ทุกครั้งที่มีโค้ด manual active** ไม่ตรวจว่ามีแฟลช active — การตรวจแฟลชต้องอ่าน module `flash_sale` ขัดข้อ 2 ของเรื่องที่ 2 (PROMO-1 ไม่ผูกกับ FS);
   ไม่มีโค้ด manual active → ไม่ dry run
3. ข้อ 5 (hook `validate`), ข้อ 6 (ด่านสำรองตอน complete) และ handler ของ `computeAdjustmentsForPreviewWorkflow` ไม่เปลี่ยน — `GB-*` + โค้ด active ที่ไม่ผ่าน rule ยัง 409

**ผลที่ตามมา**
+ ลูกค้าไม่เสียราคาแฟลชเพราะโค้ดที่ใช้ไม่ได้ทุกกรณีที่ `computeActions` ปฏิเสธ; Medusa ยังเป็นผู้ตัดสินส่วนลด (เราอ่าน action อย่างเดียว ไม่คำนวณเอง — ADR-003)
+ test: `integration-tests/http/core-n39-unusable-code-keeps-flash.spec.ts`
− `computeActions` เพิ่ม 1 ครั้งต่อ call ของ `updateCartPromotionsWorkflow` ที่มีโค้ด manual active (รวม refresh ตอน add-to-cart/แก้จำนวน/เลือก shipping ของ cart ที่มีโค้ด)
− dry run กับ call จริงของ Medusa ห่างกันระดับ ms (ดู CORE-N47) — ถ้าโค้ดเปลี่ยนสถานะในช่วงนั้น ผลเท่าก่อน CORE-N39 เฉพาะ call นั้น
− โค้ดที่ dry run ใน `"true"` ไม่ได้ action แต่ได้ action ใน `"false"` (ในทางปฏิบัติไม่เกิด: context ต่างกันแค่ flag exclusivity และมุมมอง `items` ของ FS-31 ที่มีหน่วยน้อยกว่า)
  จะซ้อนกับแฟลชได้ — ด่านสำรองข้อ 6 ตอน complete ยังปฏิเสธ
