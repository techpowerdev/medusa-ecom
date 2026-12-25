# QA CORE-N31 — widget "แสดงในรายการโค้ดของร้าน" + ลิงก์แชร์ (spec 01 กฎ 212, AC-644)

PR #1107 · head `a9432657` · backend production build (`NODE_ENV=production` build → `medusa start` จาก `.medusa/server`),
`STOREFRONT_URL=http://localhost:8113` · admin login ผ่าน `loginAdmin` (cookie) · ภาพ lng=th ปิดอีเมลแอดมินด้วย `mask`

| AC | Result | Evidence |
|----|--------|----------|
| AC-644 | pass | `e2e/core-n31-promotion-storefront-public.spec.ts` 1 passed (prod build, lng=en) · ac644-th-1-off-link-1280.png · ac644-th-2-on-toast-1280.png · ac644-th-3-code-format-hint-1280.png · ac644-th-4-guard-toast-1280.png · ac644-th-5-on-390.png |

## ตรวจเพิ่มจากมุมแอดมิน (lng=th, spec QA ชั่วคราวไม่ commit — ผ่านทั้งหมด)
| กรณี | ผล |
|------|----|
| ข้อความ widget เป็นไทย (title/label/ลิงก์แชร์/aria-label ปุ่มคัดลอก ตรง `th/ecom-common`) | pass |
| ลิงก์ = `http://localhost:8113/th/promo/<code>` และปุ่มคัดลอก → clipboard ได้ค่าตรงตัว | pass |
| เปิดสวิตช์ → toast สำเร็จไทย, `GET /store/promotion-codes` มีโค้ด; ปิด → หาย | pass |
| metadata อื่น (`note`, `other`) คงเดิมหลังเปิด/ปิด | pass |
| ดับเบิลคลิก (ไม่หน่วง) → POST 1 ครั้ง; คลิก 3 ครั้งห่าง 30ms → คลิกที่โดนระหว่างส่ง/refetch ถูกกัน (disabled) POST ใหม่เกิดหลัง refetch เสร็จเท่านั้น | pass |
| automatic / buy-get / code มีช่องว่าง / `GBT-*` → สวิตช์ disabled + hint ไทยตรงเหตุผล; ยิง API ตรง → 400 ข้อความสองภาษา | pass |
| code มีช่องว่าง → ไม่มีลิงก์แชร์ | pass |
| rule `customer.groups.id` → toast error สองภาษา (ไทย/อังกฤษ) และสวิตช์กลับไม่ checked | pass |
| draft → hint "แสดงเมื่อเปิดใช้งาน" (สวิตช์ยังใช้ได้); campaign หมดเวลา → hint "หมดเวลาแล้ว ไม่แสดง", เปิดได้แต่ไม่ขึ้นใน store list | pass |
| เปิดธงแล้วเพิ่ม rule ลูกค้าผ่าน `rules/batch` → store list ตัดทิ้ง, สวิตช์ยังกดปิดได้ | pass |
| `GET /admin/storefront-url` ไม่มี token → 401; มี → `{"storefront_url":"http://localhost:8113"}` | pass |
| 390px: `scrollWidth` = `clientWidth` = 390, widget อยู่ในจอ | pass |

## ข้อจำกัด
- ส่วนลดค่าส่งแบบบาทสร้างผ่าน API ไม่ได้ (guard VAT เดิมตอบ 400) → hint `fixed_shipping` มีแค่ unit test ครอบ
- `GB-*` ของกลุ่มจริงไม่ได้สร้าง (ทดสอบ `GBT-*` ซึ่งใช้ regex เดียวกัน)
- ไม่ได้เปิดการ์ดในตะกร้าบน storefront (CORE-N32 qa แยก) — ตรวจระดับ API `/store/promotion-codes`

## Defect
ไม่พบ · ข้อสังเกต: ที่ 1280 โค้ดยาวทำให้ลิงก์ตัดบรรทัดกลางตัวเลข (`break-all`) — เรื่องหน้าตา

Playwright HTML report/trace: CI artifact `e2e-evidence-<i>` (trace เฉพาะ test ที่ล้ม)
