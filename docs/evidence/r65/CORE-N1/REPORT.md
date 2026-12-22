# QA CORE-N1 (PR #981): `?page=` มหาศาลของ orders/vouchers ไม่ทำให้หน้าเป็น 500 — spec 01 กฎข้อ 182, AC-482

ทดสอบบน prod build (`medusa start` + `next start`) ที่ head `b12bf43e` (backend :9551, storefront :8551, DB `medusa_qa_coren1`, Redis db 14, Stripe key ปลอม)

| AC | Result | Evidence |
|----|--------|----------|
| AC-482 (unit) | pass | `vitest run src/lib/util/pagination.test.ts` ผ่าน 6/6 (`"99999999999999999999"` → page 10000, `"10001"`/`"10000"` → 10000, `"0"`/`"-1"`/`"abc"`/`undefined`/`["2"]` → 1) |
| AC-482 (e2e vouchers 25 ใบ) | pass | `e2e/core-108-pagination-chip.spec.ts` ผ่าน 3/3 (`--workers=1`) — `?page=99999999999999999999` ได้ status 200 แล้ว redirect ไป `?page=2` และ `aria-current` = "หน้า 2" · ac482-vouchers-huge-page.png |
| AC-482 (e2e orders หน้าเดียว) | pass | spec เดียวกัน — `?page=99999999999999999999` ได้ status 200 แล้วไป `/th/account/orders` (ไม่มี page) แสดง order-card 1 ใบ |
| AC-482 (orders 2 หน้า — qa เพิ่ม) | pass | ลูกค้า 11 order: `?page=99999999999999999999` ได้ status 200 แล้วไป `?page=2` เลขหน้า 2 เป็นหน้าปัจจุบัน · ac482-orders-huge-page.png |

## ผลตรวจจากมุมผู้ใช้ (spec ชั่วคราวของ qa ไม่ได้ commit)
ทุกกรณีได้ document status 200 แสดง wrapper ของหน้า (`vouchers-page-wrapper` หรือ `orders-page-wrapper`) ไม่มีหน้า error ของ Next และไม่มี not-found

| `?page=` | vouchers (25 ใบ = 2 หน้า) | orders (1 order) | orders (11 order = 2 หน้า) |
|---|---|---|---|
| `99999999999999999999` | ไป `?page=2` (หน้า 2) | ไป URL ที่ไม่มี page | ไป `?page=2` (หน้า 2) |
| `10001` / `10000` / `3` | ไป `?page=2` | ไป URL ที่ไม่มี page | ไป `?page=2` |
| `-5` / `0` / `abc` / `1e5` / `2.5` / `%20 2` | อยู่ URL เดิม แสดงหน้า 1 | อยู่ URL เดิม แสดงหน้าเดียว | อยู่ URL เดิม แสดงหน้า 1 |

ภาพ vouchers มีรหัส/รหัสลับของ voucher ที่ test สร้างเอง (ข้อมูลสังเคราะห์ใน DB ชั่วคราวของ qa ไม่ใช่ข้อมูลจริง)

## Defect
ไม่พบ

## ข้อสังเกต (นอก AC พฤติกรรมเดิมก่อน PR นี้ ไม่ block)
1. ค่า `?page=` ที่ไม่ใช่เลข (`-5`, `abc`, `0`, `2.5`) แสดงหน้า 1 ถูก แต่ URL ยังเป็นค่าเดิม ไม่ redirect ให้ URL สะอาด — ตรงกับกฎข้อ 136d ที่ให้ถือเป็นหน้า 1
2. ชื่อหน้าปัจจุบันที่ screen reader อ่านไม่เหมือนกัน: vouchers อ่าน "หน้า 2" แต่ orders อ่านแค่ "2" (มีก่อน PR นี้ — backlog)
3. qa ไม่ได้รัน baseline บน develop เพื่อยืนยันว่า AC ล้มบน develop — ใช้ผลของ builder ใน `docs/evidence/r65/CORE-N1-tests.txt`
