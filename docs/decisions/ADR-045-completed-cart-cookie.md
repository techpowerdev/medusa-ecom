# ADR-045 cookie `_medusa_cart_id` ที่ชี้ cart ซึ่ง complete แล้ว

สถานะ: **proposed** · เสนอโดย planner รอบ 58 (2026-12-07)
เกี่ยวข้อง: spec 06 หัวข้อ "Follow-up รอบ 58" (กฎข้อ 34, AC-291/292, PAY-32) · ADR-019 (กู้ตะกร้าหลัง login ข้าม cart ที่ complete) · ADR-036

## บริบท
- cookie cart ถูกลบเฉพาะเมื่อ `placeOrder` ของ browser สำเร็จ (`lib/data/cart.ts` `removeCartId`) ถ้า webhook สร้าง order แต่ action ของ browser ไม่จบ
  (ปิดแท็บ/เน็ตหลุด/abort) cookie ยังชี้ cart ที่มี `completed_at` นาน 7 วัน
- ผลจากการอ่านโค้ด: `/cart` และ nav แสดงสินค้าเดิม + ปุ่มไปชำระเงิน, `/checkout` (ไม่มี `cart_id`) render ฟอร์มของ cart ที่จบแล้ว,
  และ `addToCart` เพิ่มลง cart เดิมซึ่ง Medusa ปฏิเสธ (`validateCartStep` ของ core-flows) → ลูกค้าเพิ่มสินค้าใหม่ไม่ได้
- Next ให้เขียน cookie ได้เฉพาะ server action / route handler / middleware ไม่ใช่ตอน render
- webhook ทำงานที่ backend จึงลบ cookie ของ browser และ revalidate data cache ของ storefront ไม่ได้

## ทางเลือก
| | ทาง | ข้อดี | ข้อเสีย |
|---|---|---|---|
| A | ฝั่งอ่านถือว่า cart ที่มี `completed_at` = ไม่มี cart; cookie ถูกเขียนทับเมื่อเพิ่มสินค้าครั้งถัดไป (`getOrSetCart` + `setCartCookie` เดิม) | ไม่มี route ใหม่, ไม่เขียน cookie ตอน render, ครอบ nav/cart/checkout/เพิ่มสินค้าจากจุดเดียว | cookie เก่าค้างจนเพิ่มสินค้า (ไม่มีผลต่อสิ่งที่ลูกค้าเห็น) |
| B | หน้าเจอ cart ที่จบแล้ว → redirect ไป route handler ใหม่ (แบบ `/api/session-expired`) เพื่อลบ cookie แล้วพาไปหน้า order | cookie สะอาด, ลูกค้าเห็นหน้า order ทันที | route GET ที่เปลี่ยน state, ต้องกัน prefetch/loop, ยังต้องแก้ทางเพิ่มสินค้าแยกอยู่ดี |
| C | middleware อ่าน cart ทุก request แล้วลบ cookie | ครอบทุกหน้า | เพิ่ม request ไป backend ทุกหน้า |

## ข้อตัดสิน (เสนอ)
**ทาง A** และ:
1. `/cart` ที่ cookie ชี้ cart ที่จบแล้ว แสดงตะกร้าว่าง **พร้อมข้อความว่าตะกร้าก่อนหน้าสั่งซื้อแล้ว + ลิงก์ไปรายการคำสั่งซื้อ** (Q-R58-1) —
   ลูกค้าที่เพิ่งจ่ายแล้วเห็นตะกร้าว่างเฉยๆ อาจคิดว่าคำสั่งซื้อหายแล้วสั่ง/จ่ายซ้ำ
2. `/checkout` ใช้ทางเดิมของ PAY-12/18 (`findOrderIdByCart` → หน้า confirmed / รายการคำสั่งซื้อ)

## ผลที่ตามมา
- `retrieveCart` คืน `null` สำหรับ cart ที่จบแล้ว ผู้เรียกที่ต้องรู้ (หน้า cart, หน้า checkout) ขอด้วย option
- จุดที่อ่าน cart ผ่าน data cache เพื่อตัดสิน (`getOrSetCart`, layout `(main)`) ต้องอ่านสด
- action ที่อ่าน cookie ตรง (แก้จำนวน/ลบ/โค้ด จากแท็บเก่า) ยังได้ข้อความ error เดิม — ยอมรับ; `updateRegion` กับ cart ที่จบแล้วยังล้ม
  (ร้านมี region เดียว) — ยอมรับ
- ข้อความใน `/cart` อยู่จนกว่าจะเพิ่มสินค้าใหม่/logout/cookie หมดอายุ (≤ 7 วัน)
