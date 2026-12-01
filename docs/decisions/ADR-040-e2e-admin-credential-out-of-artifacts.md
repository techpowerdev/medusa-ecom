# ADR-040 รหัส admin ของ e2e ไม่ลง artifact ของ Playwright (trace / HTML report) + สแกน secret ก่อนอัปโหลด

Status: accepted (owner 2026-12-01 — Q-R55-1 = ก; SEC-2 รอบ 55)
วันที่: 2026-12-01 · spec: `docs/spec/07-scaling-ops.md` หัวข้อ "รอบ 55 — SEC-2" (กฎข้อ 30, AC-210–AC-214)
ตรวจบน develop `790c93bd`, Playwright 1.64.1 (`node_modules/.pnpm/playwright-core@1.64.1`, `playwright@1.64.1`)

## Context
- repo เป็น public และ CI อัปโหลด `apps/storefront/playwright-report/` + `test-results/` เป็น artifact `e2e-evidence-<i>` ทุก shard 14 วัน (`ci.yml` ~:417–424, `if: always()`) และ trace เก็บเฉพาะ test ที่ล้ม (ADR-037 `retain-on-failure`)
- รหัส admin ของ e2e มาจาก `E2E_ADMIN_PASSWORD` (รหัสถาวร — ในเครื่อง/staging) หรือ `SEED_ADMIN_PASSWORD` (CI สุ่มใหม่ทุก run + `::add-mask::` — `ci.yml` ~:314–315)
- จุดที่ส่งรหัสผ่าน Playwright (ตรวจจาก source ของ 1.64.1):
  1. `e2e/support/medusa.ts:21–25` `request.post(..., { data: { email, password } })` — HAR ของ `APIRequestContext` บันทึก `postData` และ header ลง trace (`coreBundle.js` `_onAPIRequest` ~:26179–26193) ส่วน response (มี JWT) บันทึกใน `_onAPIRequestFinished`
  2. `e2e/support/admin.ts:108–109` `locator.fill(password)` — metainfo ของ `Frame.fill` คือ `title: 'Fill "{value}"'` (`coreBundle.js:4275`) และ `renderTitleForCall` แทน `{value}` ด้วยค่าจริง (~:4534) → **ชื่อ step ใน HTML report มีรหัสทุก test ที่เรียก `loginAdmin` ทุก run** (HTML reporter เก็บทุก step รวม `pw:api` — `playwright/lib/runner/index.js` `_createTestStep` ~:4058) ไม่ใช่แค่ trace;
     trace ก็มี params ของ action และ DOM snapshot ด้วย ส่วน JSON reporter เก็บเฉพาะ `test.step` (~:4371) จึงไม่มี
- Playwright ไม่มี option ปิดบังค่าใน `fill`/`type`/`APIRequestContext` (ไม่มี mask ของ secret ใน trace/report) — ทุกค่าที่ส่งเข้า API ของ Playwright ถือว่าลง artifact
- SEC-1 (#660) แก้ Stripe secret ด้วยวิธี "ไม่ผ่าน Playwright เลย" (`e2e/support/stripe-api.ts` ใช้ Node `fetch` + unit guard `sec-1-stripe-key-out-of-trace.unit.spec.ts`)
- admin dashboard ของ Medusa ใช้ auth แบบ session: js-sdk เรียก `POST /auth/session` ด้วย Bearer หลัง login (`@medusajs/js-sdk@2.23.1` `dist/esm/auth/index.js` ~:600–603 ใน `setToken_` — `POST` พร้อม `Authorization: Bearer`; ส่วน ~:466 คือ `DELETE` ของ `logout`) → cookie session ของ backend ใช้เปิด `/app` ได้โดยไม่ต้องกรอกฟอร์ม

## Options

### 1. ให้รหัสไม่ลง artifact
| ตัวเลือก | ข้อดี | ข้อเสีย |
|---|---|---|
| **A. helper Node `fetch` (แบบ SEC-1) ขอ JWT + cookie session แล้ว `loginAdmin` ใส่ cookie ด้วย `context.addCookies` ไม่กรอกฟอร์ม (เลือก)** | รหัสไม่เข้า API ของ Playwright เลย — ไม่ลงทั้ง trace, HTML report และ DOM snapshot; รูปแบบเดียวกับ SEC-1; `adminHeaders(request)` คง signature (ผู้เรียกไม่ต้องแก้) | JWT/cookie session (มีอายุ) ยังอยู่ใน header ของ HAR / params ของ `addCookies` ใน trace; e2e ไม่ผ่านฟอร์ม login ของ dashboard อีก (หน้าของ Medusa ไม่ใช่โค้ดเรา); ต้องคัด attribute ของ cookie (`secure`/`sameSite`) ให้ตรงกับที่ backend ตั้ง |
| B. คงการกรอกฟอร์ม แต่ห้ามรหัสถาวร: e2e ใช้ admin สุ่มต่อ run เสมอ (ตัด `E2E_ADMIN_PASSWORD`) | แก้ code น้อย | รหัสยังลง report/trace (แค่ใช้ไม่ได้หลังจบ run); ในเครื่อง/staging ที่ DB คงอยู่ต้องสร้าง admin ใหม่ทุก run (ต้องมีช่องทางสร้าง user ที่ไม่ผ่าน Playwright อยู่ดี) — ไม่ตรงเป้า "ต้องไม่ลง" |
| C. ตัดค่าออกจาก artifact หลังรัน (แก้ zip ของ trace และ base64 zip ใน `index.html`) | ครอบทุก secret ทุกจุด | ต้องเขียน zip ใหม่ เสี่ยง report เสีย; report ในเครื่องยังมีรหัส; ซ่อนต้นเหตุแทนแก้ |
| D. `setup` project ของ Playwright (trace off) login ครั้งเดียวแล้วใช้ `storageState` | login ครั้งเดียวต่อ run | ถ้ากรอกฟอร์ม ชื่อ step ใน HTML report ยังมีรหัส → ต้องใช้ Node fetch แบบ A อยู่ดี; เพิ่ม project dependency + ไฟล์ state ที่มี cookie บนดิสก์; test ที่ logout/เปลี่ยน session กระทบกัน |

### 2. กันถอยหลัง (regression)
| ตัวเลือก | ผล |
|---|---|
| static guard อย่างเดียว (แบบ SEC-1) | จับรูปที่รู้จัก แต่วิธีใหม่ที่ส่ง secret เข้า Playwright (เช่น helper ใหม่, `evaluate`) อาจหลุด |
| **static guard + สแกนค่า secret จริงใน artifact ของทุก shard ก่อนอัปโหลด และไม่อัปโหลดเมื่อพบ (เลือก)** | จับจากผลจริง ไม่พึ่งรูปแบบโค้ด; ครอบ Stripe secret / webhook secret / อีเมลคืนเงินพร้อมเพย์ด้วย; script node stdlib ไม่มี dependency ใหม่ |
| สแกนแต่ยังอัปโหลด | job แดงแต่ secret หลุดไปแล้ว — ไม่ได้กันจริง |

## Decision
1. ตัวเลือก 1A: `e2e/support/admin-auth.ts` (ใหม่) เป็นที่เดียวที่อ่าน `E2E_ADMIN_*`/`SEED_ADMIN_*` และเรียก backend ด้วย Node `fetch`; `adminHeaders` ได้ token จาก helper; `loginAdmin` ใส่ cookie session จาก helper แล้วเปิด `/app` (spec 07 กฎข้อ 30a–c)
2. ตัวเลือก 2 แบบที่เลือก: static guard (กฎข้อ 30d) + `tools/ci/e2e-secret-scan.mjs` ในทุก shard ของ `storefront-e2e` หลังรัน test; พบค่า → step ล้ม และ**ไม่อัปโหลด** `e2e-evidence-<i>`/`e2e-results-<i>` ของ shard นั้น (กฎข้อ 30e–f)
   — **แก้ ADR-037 บางส่วน**: artifact ของ shard ไม่ได้อัปโหลด "เสมอ" อีกต่อไป (อัปโหลดเมื่อสแกนผ่าน; test ล้มแต่สแกนผ่าน → ยังอัปโหลดตามเดิม)
3. JWT / cookie session ของ admin และ customer ที่ยังอยู่ใน trace: **ไม่อยู่ใน scope** ของ ADR นี้ (มีอายุ; backend ของ CI สร้างใหม่ทุก run) — owner ยืนยันแล้ว (Q-R55-2 = ก owner 2026-12-01: ไม่ครอบ)

## Consequences
- รหัส admin ไม่ลง trace/HTML report/JSON report ทั้งใน CI และในเครื่อง; artifact ของ CI มีการตรวจค่า secret จริงทุก run
- e2e ไม่ทดสอบฟอร์ม login ของ dashboard (หน้าของ Medusa) อีก — ถ้าภายหลังต้องทดสอบ ให้ใช้ admin ชั่วคราวรหัสสุ่มที่สร้างผ่าน helper (ไม่ใช่ `E2E_ADMIN_PASSWORD`)
- เพิ่ม test ใหม่ 1 ไฟล์ที่ `trace: "on"` (ให้มี trace ให้สแกนแม้ test ผ่าน) — artifact โตขึ้นเล็กน้อย
- secret ใหม่ที่ e2e ใช้ในอนาคตต้องเพิ่มชื่อ env ใน `--secret-env` ของ step สแกน (เช็กใน review)
- CLAUDE.md ข้อ 6 ("Playwright HTML report … เก็บเป็น CI artifact ต่อ shard") — session หลักเพิ่มคำว่า "เมื่อสแกน secret ผ่าน" หลัง SEC-2b merge
