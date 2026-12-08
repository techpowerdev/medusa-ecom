# QA — CORE-120 (PR #781) vouchers `?page=` เกินหน้าสุดท้าย → หน้าสุดท้าย

Spec: `docs/spec/01-core-medusa.md` กฎข้อ 181 / AC-305 (เทียบ AC-167 ของ orders) · prod build commit `d5850104` · หา element ด้วย `data-testid`
e2e `ev-7e-vouchers-partner` ผ่าน (รวม step `?page=99` → `?page=2`), unit `core-120-vouchers-page-clamp` + `ev-7e-vouchers-page` 11/11, spec edge ของ qa 6/6

**ผล: AC-305 ผ่าน** · defect ระดับต่ำ 1 ข้อที่มีอยู่แล้วบน develop (D1) → follow-up

| AC / เคส | ผล | หลักฐาน |
|---|---|---|
| AC-305 ลูกค้า 25 ใบ `?page=99` → `?page=2` (307) 5 การ์ด ไม่มี `vouchers-empty` | ผ่าน | ac305-page99-to-page2-1280.png |
| AC-305 unit (21/`?page=99`, 5/`?page=3`, 0/`?page=2`, 21/`?page=2`, `?page=abc`) | ผ่าน | Vitest 11/11 |
| ปุ่ม prev/next หลัง redirect | ผ่าน | e2e qa |
| ไม่มีบัตร: `?page=2`/`?page=99` → `/th/account/vouchers` มี `vouchers-empty` | ผ่าน | e2e qa |
| 20 ใบพอดี: `?page=2` → ไม่มี query 20 การ์ด; `?page=1` คงเดิม | ผ่าน | e2e qa |
| 21 ใบ: `?page=3` → `?page=2` 1 การ์ด; `?page=2` 200 ไม่ redirect | ผ่าน | e2e qa |
| `page` = `-1`, `0`, `1.5`, `abc`, `02`, `1e3`, `%202` → หน้า 1 URL คงเดิม | ผ่าน | e2e qa |
| `?page=99&page=2` → หน้า 1 | ผ่าน | e2e qa |
| ค่าใหญ่ถึง `450359962737050` → `?page=2` | ผ่าน | e2e qa |
| ค่าตั้งแต่ `450359962737051` (offset > MAX_SAFE_INTEGER) → HTTP 500 | **ไม่ผ่าน (D1 — มีบน develop)** | edge-huge-page-500-1280.png |
| เทียบ orders (AC-167) `?page=99`/ค่า 20 หลัก → 307 | ผ่าน | e2e qa |
| ไม่มี redirect loop | ผ่าน | e2e qa |
| ยังไม่ login `?page=99` → ฟอร์ม login ไม่ error | ผ่าน | edge-anon-page99-1280.png |

## Defect
- **D1 (ต่ำ — มีอยู่แล้วบน develop, follow-up)** `?page=` ที่ทำให้ offset เกิน `Number.MAX_SAFE_INTEGER` → backend validator `StoreListMyEvouchers` ตอบ 400 → `medusaError` throw ก่อนถึง redirect → หน้า 500; orders ไม่เป็น

## ข้อสังเกต
- country code อื่น (`us`, `xx`) → middleware ส่งไป `/th/us/...` 404 — พฤติกรรมเดิม ไม่เกี่ยวกับ PR
- step ใหม่ใน ev-7e ไม่เรียก `evidence()` เพราะ EV-7e ใช้งบ 5 รูปครบแล้ว
