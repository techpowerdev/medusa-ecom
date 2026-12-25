# QA CORE-N28 — ข้อความ VAT ขึ้นบนสุดของหน้า list/detail promotion (PR #1083)

spec: `docs/spec/01-core-medusa.md` กฎข้อ 208, AC-588–589 · head `5f9e5df5` · prod build (`NODE_ENV=production` build + `medusa start`) · viewport 1280×800 · admin `lng=en` และ `lng=th`

| AC | Result | Evidence |
|----|--------|----------|
| AC-588 | pass | log ของ `db:migrate` บน DB ใหม่ตั้ง widget ขึ้นก่อนใน default "promotion.list"/"promotion.details"; ใน DB ทั้งสอง zone เป็น `{"widget:promotion-tax-inclusive-note":{"order":-1}}`; default ที่มี entry อยู่แล้ว (`{hidden:true}`, `core:PromotionGeneralSection {order:2}`) ยังอยู่ครบและเพิ่ม key ของ widget; log เฉพาะ zone ที่ตั้งจริง; รันซ้ำแล้ว configuration ไม่เปลี่ยน; unit `withWidgetFirst` + `order-refund-blocked` ผ่าน 12/12 |
| AC-589 | pass | `e2e/core-n26-promotion-tax-note.spec.ts` ผ่าน 1/1; list: note y=65 < ตาราง y=245, scrollY=0, อยู่ในจอเต็ม (en/th) — `after-promotion-list-1280.png`; detail fixed: note y=65 < heading ของ section แรก — `after-promotion-detail-1280.png` |
| กฎ 206b (ค่าส่ง) | pass | กล่องเตือน `promotion-fixed-shipping-note` y=65 < heading และไม่มี note VAT — `after-promotion-detail-shipping-1280-th.png` |

## ก่อน/หลัง
- before (default layout ไม่มี key ของ widget = develop + #1080): list note อยู่ใต้ตาราง (y=407 > 187), detail note อยู่ที่ y=1009 ต่ำกว่าจอ — `before-promotion-list-1280.png`, `before-promotion-detail-1280.png`

## การกระโดดของ layout ตอนโหลด
ตอนเรนเดอร์แรก note อยู่ที่ y≈1100–1153 (ต่ำกว่าขอบจอ) แล้วย้ายขึ้นบนสุดเมื่อ layout configuration โหลดเสร็จ (list 58–108ms, detail 48–195ms, ค่าส่ง 41–49ms) — ผู้ใช้เห็นแค่เนื้อหาขยับลง ~60px หนึ่งครั้ง; ภาพทุกภาพถ่ายหลังหน้าโหลดเสร็จ

## Customize layout (แอดมินปรับเอง)
- "Customize layout" เปิดโหมดแก้ไขได้ note เป็น entry ที่จัดได้ และ Cancel ได้
- layout ส่วนตัว (`is_default:false`) ซ่อน/ย้าย note ได้; default ไม่ถูกแตะ; ลบ layout ส่วนตัวแล้ว note กลับขึ้นบนสุด

## negative/edge
- รัน `db:migrate` ซ้ำ: Medusa ไม่รัน script ซ้ำ (`script_migrations`); ลบแถวแล้วรันใหม่: ไม่ทับค่าเดิม
- detail ของ percentage: ไม่มี note ใดๆ

Playwright HTML report อยู่ใน CI artifact `e2e-evidence-<i>`
