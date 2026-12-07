# ADR-045 cookie `_medusa_cart_id` ที่ชี้ cart ซึ่ง complete แล้ว

สถานะ: **accepted** (owner 2026-12-07: Q-R58-1 = ก — ทาง A + ข้อความ/ลิงก์คำสั่งซื้อใน `/cart`) · เสนอโดย planner รอบ 58 (2026-12-07)
เกี่ยวข้อง: spec 06 หัวข้อ "Follow-up รอบ 58" (กฎข้อ 34, AC-291/292, PAY-32) · ADR-019 (กู้ตะกร้าหลัง login ข้าม cart ที่ complete) · ADR-036

## บริบท
- cookie cart ถูกลบเฉพาะเมื่อ `placeOrder` ของ browser สำเร็จ (`lib/data/cart.ts` `removeCartId`) ถ้า webhook สร้าง order แต่ action ของ browser ไม่จบ
  (ปิดแท็บ/เน็ตหลุด/abort) cookie ยังชี้ cart ที่มี `completed_at` นาน 7 วัน
- ผลจากการอ่านโค้ด: `/cart` และ nav แสดงสินค้าเดิม + ปุ่มไปชำระเงิน, `/checkout` (ไม่มี `cart_id`) render ฟอร์มของ cart ที่จบแล้ว,
  และ `addToCart` เพิ่มลง cart เดิมซึ่ง Medusa ปฏิเสธ (`validateCartStep` ของ core-flows) → ลูกค้าเพิ่มสินค้าใหม่ไม่ได้
- `completed_at` ถูกตั้งก่อน `authorizePaymentSessionStep` ใน `completeCartWorkflow` (Medusa 2.23.1) และ step นั้นมี compensation —
  cart ที่ complete ไม่สำเร็จจะถูกตั้ง `completed_at` ชั่วขณะแล้วถูกถอนกลับ; storefront อ่านเห็นค่านี้ชั่วขณะได้ (หน้าต่างสั้น ไม่ได้มี order จริง)
  → ทาง A ไม่ลบ cookie จึงปลอดภัย (ถอนกลับแล้ว cart กลับมาใช้ได้) ซึ่งเป็นเหตุผลหนึ่งที่ไม่เลือกทาง B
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
- action ที่อ่าน cookie ตรง (แก้จำนวน/ลบ/โค้ด จากแท็บเก่า) ยังได้ข้อความ error เดิม — ยอมรับ; `updateRegion` และ `updateLocale`
  (`lib/data/locale-actions.ts:39`) กับ cart ที่จบแล้วยังล้มแบบเดียวกัน (ร้านมี region/locale เดียวที่ลูกค้าเปลี่ยนได้น้อย) — ยอมรับ ไม่แก้ในรอบนี้
- ทาง no-JS `cart/add/route.ts` ทำถูกอยู่แล้ว: เพิ่มลง cart เดิมล้ม → สร้าง cart ใหม่ + `activateCart` (ไม่แก้)
- `CartButton` (server) ได้ `null` ของ cart ที่จบแล้ว → ส่ง `undefined` ให้ `CartDropdown` อ่านซ้ำใน browser ทุกหน้าไม่เกิน 7 วัน
  **ยอมรับ**: ผลถูก (ไม่แสดงจำนวน), เกิดเฉพาะสภาวะหายาก, 1 GET ต่อหน้า; แยก "จบแล้ว" จาก "อ่านไม่ได้" ต้องเปลี่ยน return type ของ `retrieveCart` เพิ่ม
- การสร้าง cart ใหม่ (`getOrSetCart`) ทำเฉพาะเมื่อได้ `null` ที่ยืนยันแล้ว (ไม่มี cookie/404/จบแล้ว) — อ่านล้มแบบอื่นล้มการเพิ่มสินค้าโดยไม่แตะ cookie
- ข้อความใน `/cart` อยู่จนกว่าจะเพิ่มสินค้าใหม่/logout/cookie หมดอายุ (≤ 7 วัน)

## ภาคผนวก ก — ลบ cookie เมื่อลูกค้ากด "ดูคำสั่งซื้อ" (owner 2026-12-07 "ใส่")
สถานะ: accepted (owner 2026-12-07 ตอบ "ใส่" ต่อข้อเสนอของ planner/review #762 nit 3) · เนื้อหาเดิมด้านบนไม่แก้
- **เปลี่ยนจากเดิม**: ข้อ "`CartButton` อ่านซ้ำทุกหน้า — ยอมรับ" ไม่ใช่ "ยอมรับ" ทั้งหมดอีกต่อไป — เมื่อลูกค้ากดลิงก์คำสั่งซื้อใน notice ของ `/cart` cookie ที่ชี้ cart ที่จบแล้วถูกลบ
  (ทาง A ยังเป็นฐาน: ลูกค้าที่ไม่กดยังคงได้พฤติกรรมเดิมจนเพิ่มสินค้า/logout/หมดอายุ)
- **ทางที่เลือก**: server action (`<form action>` + ปุ่ม — ไม่ใช่ `<a>`) เพราะ cookie ลบได้เฉพาะใน action/route handler และ action ส่งได้แบบไม่มี JS โดยไม่เพิ่ม route
  ทางที่ไม่เลือก: route handler `GET` (เปลี่ยน state ด้วย GET, prefetch/loop — เหตุผลเดียวกับทาง B ด้านบน), ลบด้วย `useEffect` ฝั่ง client (ต้องมี JS + ต้องมี action อยู่ดี)
- **ความปลอดภัยของเงิน**: ลบเฉพาะเมื่อมี JWT, cookie ยังเท่ากับ `cart_id` ที่ฟอร์มส่ง, อ่าน cart สดได้ `completed_at` **และ `findOrderIdByCart` พบ order** (เงื่อนไข 4 — ดูด้านล่าง);
  อ่านล้ม/ไม่ complete/cookie ชี้ใบอื่น/ไม่พบ order → ไม่ลบ (ยังพาไปปลายทาง) —
  ไม่ลบ cookie ของตะกร้าที่ยังเปิดอยู่ — เพราะ `completed_at` ถูกตั้งก่อน authorize และอาจถูกถอนกลับ (compensation) การอ่านสดอย่างเดียวจึงไม่พอ
  จึงต้อง `findOrderIdByCart` พบ order ด้วย (เงื่อนไขข้อ 4 ของกฎข้อ 34g); complete แต่ยังไม่พบ order → ไม่ลบ ไปหน้ารายการคำสั่งซื้อ
- ข้อจำกัดที่ยอมรับ: "ตรวจ cookie แล้วลบ" ไม่ atomic — ถ้าแท็บสองตั้ง cookie ใหม่ในช่วงไม่กี่ ms นั้น cookie ใหม่อาจถูกลบ แต่ cart ใหม่ไม่หาย (กู้ได้จาก `active_cart_id` ตอน login — CORE-29)
- ปลายทาง: `findOrderIdByCart` (`GET /store/orders` + `cart.id` — `query-config.js:78` ของ `@medusajs/medusa` 2.23.1) → `/order/<id>/confirmed` ไม่พบ → `/account/orders`
- รายละเอียด: spec 06 กฎข้อ 34g, AC-296 (task PAY-33 ต่อจาก PAY-32)
- ข้อจำกัดที่ยอมรับเพิ่ม (review #767 nit 2): ช่วงที่ `completed_at` ถูกตั้งแล้วถอนกลับ (compensation) ถ้าลูกค้าเพิ่มสินค้าจากอีกแท็บพอดี `getOrSetCart` อาจเห็น cart เป็น "จบแล้ว"
  แล้วสร้าง cart ใหม่ทับ cookie — ไม่กระทบเงิน — cart เดิมยังอยู่ในระบบแต่ **ไม่ถูกกู้อัตโนมัติ** (`setCartCookie` → `rememberActiveCart` เขียน `active_cart_id` ทับเป็น cart ใหม่)

## ภาคผนวก ข — ทาง no-JS `cart/add/route.ts` ไม่ได้ "ถูกอยู่แล้ว" (owner 2026-12-07; qa #767 D-1, review #767 nit 1)
สถานะ: accepted (owner 2026-12-07 อนุมัติ task PAY-34) · เนื้อหาเดิมด้านบนไม่แก้
- **แก้ข้อความเดิม**: ผลที่ตามมาข้อ "ทาง no-JS `cart/add/route.ts` ทำถูกอยู่แล้ว … (ไม่แก้)" **ผิด** — `route.ts:117-139` เมื่อ `createLineItem` ลง cart เดิมล้มด้วย error ใดที่ไม่ใช่ 401
  (รวม 5xx/network) จะสร้าง cart ใหม่ + `activateCart` เขียน cookie ทับ cart เดิมที่ยังไม่ complete (ลูกค้าเสียตะกร้าเดิมจากความล้มชั่วคราว) ขัดหลัก "สร้างใหม่เฉพาะเมื่อยืนยันว่าใช้ไม่ได้" ของ `getOrSetCart`
- **ทางแก้**: route ใช้เกณฑ์เดียวกับ `getOrSetCart` (ไม่มี cookie/404/`completed_at` → สร้างใหม่; อ่านล้ม/เพิ่มล้ม → error ไทยโดยไม่แตะ cookie; 401 → login) — spec 06 กฎข้อ 35, AC-297, task PAY-34 (Depends PAY-32)
