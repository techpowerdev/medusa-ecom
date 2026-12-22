# QA CORE-N6 — PR #999 (spec 01 AC-493/494, กฎข้อ 187)

ตรวจที่ head `3fd5d3ea` บน prod build (backend `medusa start`, storefront `next start`, Stripe key ปลอม) ด้วยข้อมูลจาก seed
จำลอง 401 ด้วย `staleSession` (JWT เซ็นผิด) แบบเดียวกับ CORE-N4 เปิดหน้าที่ขนาด 375 และ 1280 ตั้งแต่ต้น (ไม่ได้ resize ทีหลัง)

| AC | Result | Evidence |
|----|--------|----------|
| AC-493 (ก) /th/cart ได้ 401 → ลิงก์สูง ≥ 24px ที่ 375/1280 | pass | ac493-cart-375-401-link-focus.png, ac493-cart-1280-401-link-focus.png, `e2e/core-n4-sign-in-again-link.spec.ts` (--repeat-each=2 ผ่าน 6/6) |
| AC-493 (ข) checkout step=payment ได้ 401 → ลิงก์สูง ≥ 24px ที่ 375/1280 | pass | ac493-checkout-375-401-link-focus.png, ac493-checkout-1280-401-link-focus.png, spec เดียวกัน |
| AC-494 (1) eslint `payment/index.tsx` ไม่มี `react-hooks/exhaustive-deps` | pass | eslint json: 0 รายการ (เหลือ `set-state-in-effect`:304 ตัวเดิมที่อยู่นอก scope) |
| AC-494 (2) unit ทาง renew → `unauthorized` มีลิงก์ / `failed` ไม่มีลิงก์ | pass | Vitest `core-n4-sign-in-again-link.test.tsx` ผ่าน 12/12 |
| AC-494 (3) regression | pass (บางส่วนรอ CI) | Vitest ทั้งชุด 3275/3275 (233 ไฟล์); e2e core-102, core-14g, core-48, core-115, core-47, core-105, sfui-21d-alert ผ่าน 24/24; core-114/pay-14 ต้องใช้ Stripe จริง → รอ CI |

## ตรวจจากมุมผู้ใช้ (375 / 1280) วัดด้วย getBoundingClientRect

- ความสูงของลิงก์เท่ากับ 24px ทั้ง 4 กรณี (เดิม 20px ตาม REPORT ของ CORE-N4) กว้าง 53.8px, font 14px, ยังขีดเส้นใต้
- ลิงก์อยู่ใต้ข้อความ error ทุกกรณี: /cart ต่อจากขอบล่างของข้อความพอดี (ระยะห่าง 0px) ส่วน checkout ห่าง 8px (mt-2) และชิดซ้ายตรงกับข้อความ
- ข้อความยังเป็น "เข้าสู่ระบบ" และ href ไม่เปลี่ยน: /cart = `/th/account?return_to=%2Fth%2Fcart`, checkout = `/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dpayment`
- layout ไม่แตก: `scrollWidth` เท่ากับ `clientWidth` ทั้งที่ 375 และ 1280 ไม่มี scroll แนวนอน
- คีย์บอร์ด: กด Tab ไปถึงลิงก์ได้ (6–9 ครั้ง) ลิงก์ตรงกับ `:focus-visible` และมี outline มองเห็นได้ (ดูภาพ)
- กลับหน้าเดิม: ที่ 375 กด Enter บนลิงก์ ที่ 1280 ดับเบิลคลิกลิงก์ ทั้งสองแบบไปหน้า login พร้อม `notice=session_expired` และหลัง login กลับ /th/cart หรือ /th/checkout?step=payment ได้ตะกร้าเดิม ลิงก์หายไป และแก้จำนวนต่อได้โดยไม่มี error

## Negative/edge

- เปลี่ยนจำนวนซ้ำ (2 แล้ว 3) ระหว่างที่ยังได้ 401: ข้อความยังเดิม ลิงก์มีอันเดียว จำนวนคงที่ 1 → pass
- ดับเบิลคลิก "ต่อ" ที่ checkout ตอนได้ 401: ลิงก์มีอันเดียว ปุ่มไม่ค้าง disabled → pass
- ดับเบิลคลิกลิงก์ "เข้าสู่ระบบ": ไปหน้า login ครั้งเดียว login แล้วกลับหน้าเดิมถูก → pass
- campaign หมดอายุ, จำนวนเกิน limit และ webhook replay ไม่เกี่ยวกับ feature นี้ (เปลี่ยนแค่ class ของลิงก์และ effect) จึงไม่ได้ทดสอบ

## ข้อสังเกต (ไม่ใช่ defect)

- focus ring เป็น outline สีเทาโปร่ง 50% (ค่า global ของ theme ไม่ได้มาจาก PR นี้) มองเห็นได้แต่ค่อนข้างจาง
- ที่ /cart ลิงก์ชิดข้อความโดยไม่มีระยะห่าง ตอน focus กรอบ outline จึงแตะท้ายข้อความ error เล็กน้อย

## Defects

ไม่พบ

CI artifact: `e2e-evidence-<i>` ของ PR #999 (HTML report ของทุก test, trace เฉพาะ test ที่ล้ม)
