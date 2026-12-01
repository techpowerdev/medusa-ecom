# QA — FS-43 (PR #719) หน้า "ดูทั้งหมด" ของแคมเปญ flash

- spec: `docs/spec/03-flash-sale.md` "Follow-up รอบ 56" กฎข้อ 50–52, AC-218/219/223; ADR-041
- production build (`medusa start` + `next start`), commit `31435e7f3`, DB/Redis แยกของ qa
- e2e 10/10: `fs-43-flash-campaign-page` 4, `flash-sale-fs14` 5, `fs-41-card-sold-out-muted` 1; edge spec ของ qa 4/4 (ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-218 | h1 + countdown + ข้อความไทย, 12 การ์ด/หน้า + pagination, หน้า 2 มี 2 การ์ด, ราคา flash < ราคาปกติ, ไม่มีสินค้านอกแคมเปญ | pass | 01-flash-campaign-page-1.png, 02-flash-campaign-page-2.png |
| AC-219 a | id ที่ไม่มี + แคมเปญหมดเวลา → "แคมเปญนี้สิ้นสุดแล้ว", ลิงก์ /th/store, HTTP 200, meta robots noindex, ไม่มี products-list | pass | 03-flash-campaign-page-ended.png |
| AC-219 b | แคมเปญ active ที่ rule `ne` (0 ชิ้น) → `flash-campaign-page-empty` ไม่แสดงสินค้าทั้งร้าน | pass | ผล test (spec ไม่ถ่ายรูปข้อนี้) |
| AC-219 c | `total_cap: 1` ขายครบ → "สิทธิ์ราคาพิเศษหมดแล้ว" `text-muted-foreground` + การ์ดมี `flash-card-sold-out` | pass | 04-flash-campaign-page-sold-out.png |
| AC-223 (ส่วน FS-43) | e2e เดิม `flash-sale-fs14` (5) + `fs-41-card-sold-out-muted` (1) | pass | ผล test |

## Edge case
| กรณี | ผล |
|------|----|
| แคมเปญเป้าหมาย category (3 สินค้า 300/100/200) | แสดงเฉพาะ 3 ชิ้น เรียงใหม่ก่อน; `sortBy=price_asc/price_desc` ถูก; ราคาปกติขีดฆ่า |
| แคมเปญเป้าหมาย tag (2 จาก 3 ชิ้น) | แสดงเฉพาะ 2 ชิ้นที่มี tag; `show_countdown` ปิด → ไม่มี countdown |
| > 100 ชิ้น (collection 105) | เพดาน 100: pagination 1…9 หน้า 9 มี 4 การ์ด |
| `?page=10/99/abc/0/-1` | HTTP 200 ไม่ 500; logic เดียวกับหน้า collection/category เดิม |
| มือถือ 375 (ชื่อแคมเปญยาวมาก) | `scrollWidth` = 375 ไม่มี scroll แนวนอน (05-flash-campaign-page-mobile-375.png) |
| แคมเปญหมดเวลาขณะ cache รายการแคมเปญยังค้าง | reload หลัง `ends_at` → "สิ้นสุดแล้ว" ~0.1 วินาที |
| campaignId แปลก (`..%2F..%2Fadmin`, ยาว 300 ตัว, อักษรไทย) | HTTP 200 + หน้า ended ไม่ 500 |
| curl id ที่ไม่มี | 200, `<title>แคมเปญสิ้นสุดแล้ว …</title>`, `<meta name="robots" content="noindex, follow">` |

## ข้อสังเกต (ไม่ใช่ defect)
- 04-…sold-out.png: ช่องการ์ดยังเป็น skeleton ตอนถ่าย (หัวหน้าชัด และ test assert `flash-card-sold-out` ก่อนถ่ายแล้ว)
- สินค้าที่สร้างพร้อมกันจน `created_at` เท่ากัน — ไม่รู้ว่า 100 จาก 105 ชิ้นชุดไหนถูกตัด (ยอมรับตาม ADR-041)
- `?page=` ไม่ถูกต้องได้ grid ว่างไม่มีข้อความ — พฤติกรรมเดิมของ starter

## Defects
ไม่พบ

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #719
