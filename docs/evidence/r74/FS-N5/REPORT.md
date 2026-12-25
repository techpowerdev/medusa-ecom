# FS-N5 — ผล qa (PR #1100, head 65e2ca94)

ตรวจบน prod build (backend `medusa start`, storefront `next build/start`) ของ branch PR; ภาพก่อนจาก storefront ที่ build จาก develop ฐาน 52638220 (หลัง FS-N4)
แคมเปญแฟลช `total_cap: 1` ครอบ collection 5 สินค้า สั่งซื้อ 1 ชิ้นจนสิทธิ์หมด

| AC | Result | Evidence |
|----|--------|----------|
| AC-604 | pass | vitest 6 ไฟล์ 74/74 (`src/fs-n5-campaign-quota-full.test.tsx` + unit เดิมตาม AC-604 (5)); ไม่มี entry `{ sold_out: true }` ที่ขาด `price` |
| AC-605 | pass | `e2e/fs-n5-campaign-quota-full.spec.ts` 2/2 (positive control + (1)–(3) ที่ 390×844/1280×800); before-home-campaign-390.png, after-home-campaign-390.png, after-home-campaign-1280.png, after-campaign-page-390.png, after-campaign-page-1280.png |

e2e ที่เกี่ยวข้องผ่าน 24/24: fs-43-flash-campaign-page, fs-44-flash-campaign-card, flash-sale-fs14, group-buy-home-campaigns, fs-n4-card-sold-out-regular-price, gb-n14-group-card-flash
HTML report ทุก test และ trace เฉพาะ test ที่ล้ม: CI artifact `e2e-evidence-<i>`

## ตรวจเพิ่ม (negative/edge — นอก spec)
| กรณี | ผล |
|------|----|
| 320px: "สิทธิ์หมดแล้ว" บรรทัดเดียวทุกชิ้น (รวมชื่อสินค้ายาว 3 บรรทัด) หน้าแรก + ดูทั้งหมด, ไม่เลื่อนแนวนอน | pass |
| แคมเปญกลุ่ม active ครอบสินค้าในแฟลช → ไม่มีป้ายกลุ่มในการ์ดแฟลชหน้าแรก/หน้า ดูทั้งหมด | pass |
| ลิงก์ของการ์ดที่สิทธิ์หมดรับ focus จากคีย์บอร์ด | pass |
| คลิกการ์ดที่สิทธิ์หมด → PDP ราคาปกติ ฿1,000 + `flash-sold-out` "สิทธิ์ราคาพิเศษหมดแล้ว สั่งซื้อได้ในราคาปกติ", ไม่มีราคาแฟลช | pass |
| ซื้อซ้ำหลังสิทธิ์หมด → order ไม่มีส่วนลดแฟลช (`discount_total` 0) | pass |
| แคมเปญที่หมดทุกชิ้นยังแสดงจนนับถอยหลังจบ; เลย `ends_at` → หน้า ดูทั้งหมด "แคมเปญนี้สิ้นสุดแล้ว" ~1 วิ, การ์ดหน้าแรกหาย ~6 วิ | pass |
| contrast ≥ 4.5:1 ของชื่อ/ราคาแฟลช/"สิทธิ์หมดแล้ว" และไม่มี opacity บนข้อความ (วัดใน AC-605) | pass |

หมายเหตุ: backend ในเครื่องถูกหยุดโดย process ภายนอกตอน 23:48 ระหว่างรอบแรกของการตรวจข้อสุดท้าย → ไม่นับผลรอบนั้น รันการตรวจเพิ่มและถ่ายภาพหลังใหม่ทั้งชุดหลัง restart (ผลในตารางมาจากรอบที่รันซ้ำ)
ข้อสังเกต (ไม่ใช่ defect): หน้า ดูทั้งหมด ชื่อสินค้าใน `ProductPreview` เป็นสี muted อยู่แล้วทุกสถานะ ความต่างของการ์ดที่สิทธิ์หมดจึงเห็นที่รูปจาง + สีราคา (ตามกฎ 57i)
