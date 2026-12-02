# QA — FS-44 (PR #729) การ์ดแคมเปญ flash บนหน้าแรกแสดงสินค้า

- spec: `docs/spec/03-flash-sale.md` "Follow-up รอบ 56" กฎข้อ 49–52, AC-220–223; ADR-041
- production build ที่ `c3a472a20` (`NODE_ENV=production medusa start` + `next build && next start`), DB/Redis แยกของ qa, จ่ายด้วย `pp_system_default`
- e2e 13/13: `fs-44-flash-campaign-card` 3, `flash-sale-fs14` 5, `group-buy-home-campaigns` 5; edge spec ของ qa 6/6 (ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-220 (a–c) | 49a–e: F1 มี 4 ชิ้นเรียงตาม `product_ids` ของ route มีรูป/ชื่อ/ลิงก์ PDP ราคา flash 800 คู่ราคาปกติขีดฆ่า 1,000 และ "ดูทั้งหมด" ไปหน้า FS-43; F2 1 ชิ้นไม่มีลิงก์; F3 (`ne` คู่ `in`) การ์ดเดิมมีนับถอยหลัง | pass | 01-home-flash-card-1280.png |
| AC-220 (d) | 49f: 1280 แถวเดียว การ์ดกว้างเท่า ul (1232px); 375 เป็น 2×2 ในกรอบการ์ด `scrollWidth`=375 | pass | 02-home-flash-card-375.png |
| AC-221 | 49b, 52: `total_cap: 1` ขายครบ → `flash-campaign-sold-out` "สิทธิ์ราคาพิเศษหมดแล้ว" สี muted (ไม่ใช่ destructive), ชิ้นสินค้าราคาปกติ ไม่มี `flash-price`/`flash-card-sold-out` | pass | 03-home-flash-card-sold-out.png |
| AC-222 | unit Vitest | ใช้ผลของ builder + reviewer (Red บน develop 8/9) | `docs/evidence/r56/FS-44-tests.txt` |
| AC-223 | ไม่ถอยหลัง: `flash-sale-fs14` 5/5, `group-buy-home-campaigns` 5/5 | pass | ผล test; `fs-41`, `fs-43`, `core-109`, `sfui-*` ใช้ผลของ builder |

## Edge case
| กรณี | ผล |
|------|----|
| count = 4 พอดี → 4 ชิ้นไม่มี "ดูทั้งหมด" | pass |
| การ์ด group buy ข้างกัน — flash กว้าง 1232 (เต็มแถว), group buy 400 เหมือนเดิม | pass |
| ราคา flash ทั้งส่วนแคมเปญยิง server action 1 ครั้งรวม 4 variant (rail สินค้ายิงแยกตามเดิม) | pass |
| 375/390/768 เป็น 2×2 `scrollWidth` = ความกว้างจอ; ชื่อยาว (ไทยต่อเนื่อง + คำอังกฤษยาว) ตัดบรรทัดในช่อง | pass (04-edge-long-title-375.png) |
| กดชิ้นสินค้า → `/th/products/<handle>` ถูกตัว | pass |
| ราคาบนการ์ดเทียบตะกร้าจริง: `unit_price` 1000, `total` 800 ตรงการ์ด | pass |
| แคมเปญหมดอายุ → การ์ดหายภายในรอบ ISR (≤ 90 วินาที), `/th/flash-sales/<id>` ขึ้น `flash-campaign-page-ended` | pass |

## ข้อสังเกตนอกขอบเขต (ไม่ block)
1. สินค้าที่อยู่ทั้ง flash (ลด 20%) และ group buy (ลด 10%): การ์ด group buy แสดง ฿900 ขณะการ์ด flash แสดง ฿800 — การ์ด group buy อยู่นอกขอบเขต FS-44 (backlog)
2. `discount_total` ของ line item จาก Medusa = 199.99999999999997 (float ของ Medusa core) แต่ `total` ถูก (800)
3. 768px ใช้ 2 คอลัมน์ตามกฎ 49f (breakpoint `small` = 1024px) รูปค่อนข้างใหญ่ (~335px) — ตาม spec

## Defects
ไม่พบ

## Screenshot
`01-home-flash-card-1280.png`, `02-home-flash-card-375.png`, `03-home-flash-card-sold-out.png` (จาก e2e ของ PR), `04-edge-long-title-375.png` — ไม่มีข้อมูลลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #729
