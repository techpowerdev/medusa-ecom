# QA — AF-28 ลิงก์แนะนำในหน้า Profile ของ portal (PR #650)

Spec: `docs/spec/05-affiliate.md` "Follow-up รอบ 51" กฎ 52 · commit ที่ตรวจ `6f049bbf`
สภาพแวดล้อม: storefront prod build (`pnpm --filter storefront build` + `next start`) build สามแบบ ได้แก่ (A) `NEXT_PUBLIC_BASE_URL=https://shop.example.test` (B) ไม่ตั้งค่า (C) `https://shop.example.test/` (มี `/` ท้าย) · backend prod build · Chromium 1280×800 และ 390×844 · affiliate ทดสอบสร้างด้วยอีเมล `<code>@example.com` (ไม่ใช่อีเมลจริง)

| AC | Result | Evidence |
|----|--------|----------|
| AC-61 (A) ตั้งค่า @1280: `affiliate-default-link` = `https://shop.example.test/th/r/<code>` ไม่มี `localhost`, คัดลอกได้ค่าเดียวกัน, ไม่ล้นแนวนอน | pass | 01-profile-link-base-url-set-1280.png |
| AC-61 (A) ตั้งค่า @390: เงื่อนไขเดียวกัน ลิงก์ตัดบรรทัดในจอ | pass | 02-profile-link-base-url-set-390.png |
| AC-61 (B) ไม่ตั้งค่า @1280: ลิงก์ = `${origin}/th/r/<code>` แบบ absolute, คัดลอกได้ค่าเดียวกัน, เปิดแล้วได้ cookie `aff` และไปหน้า `/th` | pass | 03-profile-link-base-url-unset-1280.png |
| AC-61 (B) ไม่ตั้งค่า @390 เปิดผ่าน `http://127.0.0.1:8661`: ลิงก์ = `http://127.0.0.1:8661/th/r/<code>` (ตาม origin ของหน้า ไม่ใช่ `localhost`) | pass | 04-profile-link-base-url-unset-390-origin-127.png |
| AC-61 e2e ของ builder `e2e/af-28-profile-link.spec.ts` (กรณีไม่ตั้งค่า) | pass | 1 passed (บน build B; บน build A test skip ตามที่ออกแบบไว้) |
| AC-61 e2e เดิมที่อ้าง `affiliate-default-link`: `affiliate-portal-pages.spec.ts` (AC-40 ×2), `affiliate-profile-overflow.spec.ts` (AC-50 ×2) | pass | 4 passed ทั้ง build A และ B |
| AC-61 static `e2e/af-28-base-url.unit.spec.ts` (Dockerfile, compose, production.md, env.ts) | pass | 4 passed |
| ไม่มี hydration error | pass | console error/warning และ pageerror = 0 ทั้ง 1280/390 ใน build A, B และ C (รวมตอน reload) |

## Negative / edge
- `NEXT_PUBLIC_BASE_URL` มี `/` ท้าย (build C): ลิงก์ = `https://shop.example.test/th/r/<code>` (ไม่มี `//`) ทั้ง 1280/390 — pass
- กดปุ่มคัดลอกสองครั้งติดกัน (dblclick): ค่าที่คัดลอกยังเท่าข้อความ แสดงสถานะ "คัดลอกลิงก์แล้ว" — pass (A, B, C)
- เปิดลิงก์ที่คัดลอก: (B) ได้ 302 แล้วไป `/th` พร้อม cookie `aff` · (A/C) path เดียวกันบน origin ทดสอบได้ 302 `location: https://shop.example.test/th` + `Set-Cookie: aff` (โดเมนทดสอบ resolve ในเครื่องไม่ได้ จึงไม่ตาม redirect)
- guard ของ Dockerfile (รันเฉพาะชิ้น `case` ด้วย `sh`): ค่าว่าง, `shop.example.com`, `http://`, `" https://x"` → exit 1 · `https://shop.example.test`, `.../` → ผ่าน · `http://localhost:8000` → ผ่าน (spec 52c ตรวจแค่ว่าขึ้นต้นด้วย http(s) — ข้อสังเกต ไม่ใช่ defect) ส่วน `docker build` จริงดูผลจาก builder ใน `AF-28-tests.txt`
- ข้อสังเกต (ไม่ใช่ defect): build B ตอนปิด JavaScript ข้อความที่ server render เป็น path `/th/r/<code>` (absolute หลัง hydrate) ใน prod ตั้ง `NEXT_PUBLIC_BASE_URL` ตาม Dockerfile เสมอ จึงเป็น absolute ตั้งแต่ server

## Screenshots
- 01-profile-link-base-url-set-1280.png — ตั้ง `NEXT_PUBLIC_BASE_URL` @1280 หลังกดคัดลอก
- 02-profile-link-base-url-set-390.png — ตั้งค่า @390
- 03-profile-link-base-url-unset-1280.png — ไม่ตั้งค่า @1280 (origin ของหน้า)
- 04-profile-link-base-url-unset-390-origin-127.png — ไม่ตั้งค่า @390 เปิดผ่าน 127.0.0.1

Playwright report และ trace ฉบับเต็มอยู่ใน CI artifact ของ PR #650 (14 วัน)
