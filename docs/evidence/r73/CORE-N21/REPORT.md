# QA CORE-N21 — ลิงก์ `/buy` ที่ใช้ไม่ได้ → `/cart?error=buy_*` (spec 01 กฎ 201, AC-571)

PR #1069 · head `5170f313` · prod build (Node 22) · Stripe key ปลอม (flow นี้ไม่ใช้ Stripe)
รอบ 1 (head `c575e906`): ผ่านทุกกรณีที่ login อยู่แล้ว แต่ fail D1 (กฎ 201c — หลัง login จากลิงก์ที่ใช้ไม่ได้ หน้าค้าง dashboard ไม่เห็นข้อความ) · รอบ 2 (รอบนี้): builder แก้ D1 แล้ว ตรวจซ้ำทั้งชุด ภาพทั้งหมดถ่ายใหม่ ไม่มีอีเมลหรือข้อมูลลูกค้า

| AC / กฎ | Result | Evidence |
|----|--------|----------|
| AC-571 / 201a–b: login อยู่แล้ว `/buy/variant_01NOTEXIST:1` → 303 `/th/cart?error=buy_not_found`, ไม่มี `text/plain`, `no-store`, `no-referrer`, notice ไทยไม่มี `variant_` | pass | ผล test QA (หน้าเดียวกับ ac571-1) |
| AC-571 / 201b: รูปแบบผิด 5 แบบ (`abc`, `:0`, `:101`, `{variant_id}:{quantity}`, `a:1,,b:2`) → `buy_invalid_link` | pass | ac571-4-logged-in-invalid-link.png |
| AC-571 / 201b: ประเทศที่ไม่จัดส่ง → 303 `/cart?error=buy_region` (middleware เลือก th) | pass | ac571-5-logged-in-region.png |
| AC-571 / 201a: variant ไม่มีราคาใน region → `buy_unavailable` ข้อความไทย | pass | ผล test QA-3 |
| 201a: code นอก allow-list → ไม่แสดง notice และไม่สะท้อนข้อความ | pass | ผล test QA-3 |
| 201c (ทาง login) — แก้ D1: ยังไม่ login → หน้า login + `return_to` → login → `/th/cart?error=buy_not_found` → เห็น `cart-error-notice` ไทย, URL ไม่มี `variant_`/`return_to` | pass (รอบ 1 fail) | ac571-1-d1-login-not-found.png |
| 201c (ทางสมัคร): ยังไม่ login → สมัครสมาชิก → `/th/cart?error=buy_not_found` ผลเดียวกับทาง login | pass | ผล test QA (หน้าเดียวกับ ac571-1) |
| 201c: ลิงก์ที่ใช้ได้ → login อยู่แล้ว / login / สมัคร → `/th/checkout` | pass | ผล test QA-3, QA-4 |
| 201d: `sfui-baseline.unit.spec.ts` | pass | 6/6 |
| e2e ของ PR `e2e/core-n21-buy-link-error.spec.ts` | pass | 2/2 |
| unit `core-n21-buy-errors.test.ts` + `buy-route-thai.test.ts` | pass | 18/18 |

## Negative / edge
| กรณี | ผล |
|------|----|
| ยังไม่ login `/buy/abc` → notice ทันที ไม่ต้อง login | pass |
| ยังไม่ login ประเทศผิด → `buy_region` | pass |
| ทาง D1 กดปุ่ม login สองครั้งติด → ส่ง action 1 ครั้ง ปลายทางเดียว | pass |
| login แล้วเปิด `/buy` ที่ใช้ไม่ได้ซ้ำ → ยังเป็น `buy_not_found` ไม่วนกลับหน้า login | pass |
| `return_to=//evil.example/...` → หลัง login ยังอยู่บนโดเมนเดิม | pass |

ข้อสังเกต (ไม่ใช่ defect): ถ้าแก้ `return_to` ด้วยมือให้ชี้ไปลิงก์ประเทศผิด URL สุดท้ายเป็น `/cart?error=buy_region` โดยไม่มี `/th` แต่ notice ยังแสดงถูกต้อง ทางปกติไม่เจอเพราะ route ตอบ `buy_region` ก่อนต้อง login

CI artifact: `e2e-evidence-<i>` ของ PR #1069
