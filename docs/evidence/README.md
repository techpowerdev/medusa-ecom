# Convention ของโฟลเดอร์ evidence (CORE-5, CORE-5b)

อ้างอิงกฎ CLAUDE.md ข้อ 6 "ไม่มี evidence เท่ากับไม่เคยเกิดขึ้น"

## โครงสร้าง
```
docs/evidence/
  <feature>/                    # kebab-case ตัวเล็ก เช่น core, group-buying, flash-sale
    <TASK-ID>-tests.txt         # builder: ผล test (unit/integration/e2e) ของ task
    <TASK-ID>/                  # เช่น CORE-5/, CORE-4a/
      REPORT.md                 # QA: ตาราง AC + อ้างอิง screenshot
      01-<ชื่อ-kebab>.png        # screenshot สำคัญ ≤ 5 รูป, PNG เท่านั้น, ≤ 300KB ต่อรูป
```
- `<TASK-ID>` มีรูปแบบ `^[A-Z][A-Z0-9]*-(\d+([a-z](\d[a-z]?)?)?|N\d+)$` (เช่น `CORE-5`, `GB-12`, `CORE-4a`, `CORE-5b`, `GB-6b1`, `GB-7a2a`, `AI18N-1` และงานเล็กรวม nit `GB-N1`)
- ระดับ `<feature>/` อนุญาตเฉพาะไฟล์ `<TASK-ID>-tests.txt` และโฟลเดอร์ `<TASK-ID>/` เท่านั้น
- ในโฟลเดอร์ `<TASK-ID>/` อนุญาตเฉพาะ `REPORT.md` และ `*.png` เท่านั้น — **ห้ามวาง `<TASK-ID>-tests.txt` ในนี้**
  (ให้วางที่ระดับ `<feature>/`)
- `e2e/evidence-budget.unit.spec.ts` ตรวจกฎทั้งหมดนี้ทุกโฟลเดอร์ และ CI รันใน job `lint-typecheck`

### hotfix / chore ที่ไม่มี task id ใน spec (2026-10-26, spec 01 กฎข้อ 27)
- ค่าเริ่มต้น: ผล test ใส่ใน **body ของ PR** เท่านั้น ไม่สร้างไฟล์ใน `docs/evidence/`
- ถ้าต้องเก็บไฟล์ (เช่น QA ต้องมี screenshot หรือผล test ยาวเกิน body) ใช้ feature `ops` และ id `HOTFIX-<เลข PR>` เช่น
  `docs/evidence/ops/HOTFIX-52-tests.txt`, `docs/evidence/ops/HOTFIX-52/REPORT.md` — ตรง `^[A-Z]+-\d+[a-z]?$` อยู่แล้ว จึงไม่ต้องแก้
  `TASK_ID_RE` หรือ budget test (เปิด PR ก่อนเพื่อได้เลข แล้ว push evidence ตาม); ห้ามยืม task id ของ task อื่น

## อะไรอยู่ใน git / อะไรอยู่ใน CI
| สิ่งที่เก็บ | ที่อยู่ | อายุ |
|-----------|--------|------|
| REPORT.md + screenshot สำคัญ ≤ 5 รูป | `docs/evidence/<feature>/<TASK-ID>/` (git) | ถาวร |
| HTML report + screenshot ทุก step ทุก test, trace เฉพาะ test ที่ล้ม (`retain-on-failure` — ADR-037; รวมรอบแรกของ test ที่ flaky) | `apps/storefront/playwright-report/`, `apps/storefront/test-results/` → CI artifact `e2e-evidence-<i>` ต่อ shard | 14 วัน |
| JSON report (สรุป flaky ใน job summary ของ `storefront-e2e`) | `apps/storefront/e2e-results/` → CI artifact `e2e-results-<i>` ต่อ shard | 14 วัน |

artifact ของ shard (`e2e-evidence-<i>`, `e2e-results-<i>`, `e2e-stripe-webhooks-<i>`) อัปโหลดเฉพาะเมื่อ step `secret-scan` (`tools/ci/e2e-secret-scan.mjs`) ไม่พบค่า secret — ADR-040 (SEC-2b)

## การเขียน e2e
- import `test`, `expect` จาก `apps/storefront/e2e/support/fixtures.ts` (ไม่ใช่จาก `@playwright/test` โดยตรง)
- ตั้งปลายทาง: `test.use({ evidenceTarget: { feature: "core", taskId: "CORE-5" } })`
- ห่อทุกขั้นด้วย `await step("ชื่อขั้น", async () => { ... })` → แนบ screenshot หลังจบ step เสมอ
  (รวมกรณี fail) ลงใน HTML report ข้ามเฉพาะ step ที่ยังไม่เปิดหน้าใด (`about:blank` เช่น step ที่เรียก API อย่างเดียว)
- เรียก `await evidence("01-ชื่อ-kebab")` ณ จุดสำคัญ → แนบใน report เสมอ และเขียน PNG ลง
  `docs/evidence/...` เฉพาะเมื่อรันด้วย `E2E_SAVE_EVIDENCE=1` — โฟลเดอร์ที่มี PNG ครบ 5 รูปแล้ว: ไม่เขียนไฟล์และ `console.warn` แทน throw
  ทั้งชื่อใหม่และชื่อซ้ำ (spec 01 กฎข้อ 77a — มีผลเมื่อ CORE-5d merge); นอกกรณีนี้ตรวจงบ (≤ 5 PNG, ≤ 300KB) กับชุดไฟล์หลังเขียน
  **ก่อน**เขียนจริง ถ้าเกินงบ (เช่น PNG เกิน 300KB) จะ throw และไม่เขียนไฟล์ใดเลย; เขียนทับชื่อเดิมในโฟลเดอร์ที่มี < 5 รูปไม่นับเป็นรูปใหม่
- CORE-5c (spec 01 กฎข้อ 67): `evidence()` เขียนได้เฉพาะ `docs/evidence/<feature>/<TASK-ID>/` ของ `evidenceTarget` ใน spec นั้น;
  spec ที่ไม่ตั้ง `evidenceTarget` ไม่เขียนไฟล์ (แนบใน report อย่างเดียว ไม่ throw); screenshot ของ `step()` แนบใน report เท่านั้น
  ไม่เคยลง `docs/evidence/` จึงไม่กินงบ 5 รูป
- ทุก test เก็บ screenshot ตอนจบ, trace เฉพาะ test ที่ล้ม (`retain-on-failure` — ต้องการ trace ของ test ที่ผ่านให้รันในเครื่องด้วย `--trace on`) (`playwright.config.ts`) viewport 1280×720; CI retry test ที่ล้ม 1 ครั้ง (ADR-037)

## คำสั่ง
```bash
pnpm --filter storefront test:e2e:unit                  # กฎ evidence + ตรวจ convention/งบทุกโฟลเดอร์ (ไม่ต้องมี server, CI รันทุก PR)
pnpm --filter storefront test:e2e                       # ทั้งหมด (ต้องมี storefront :8000 + backend :9000)
# บันทึก screenshot สำคัญลง docs/evidence/ — ระบุเฉพาะ spec ของ task ที่กำลังทำ (CORE-5c)
E2E_SAVE_EVIDENCE=1 pnpm --filter storefront test:e2e e2e/core-22-account-fixes.spec.ts
```
เปลี่ยน URL ได้ด้วย `E2E_BASE_URL` (storefront) และ `E2E_BACKEND_URL`
(ค่า default คือ `NEXT_PUBLIC_MEDUSA_BACKEND_URL` หรือ `http://localhost:9000`)

ห้ามรัน `E2E_SAVE_EVIDENCE=1` กับ e2e ทั้งชุด: แต่ละ spec จะเขียนโฟลเดอร์ของ task ตัวเอง โฟลเดอร์ที่มี < 5 รูปจึงถูกเพิ่มรูป หรือถูกเขียนทับ PNG ที่ commit แล้ว
เมื่อชื่อไฟล์ตรงกับที่ spec เรียก `evidence()` (spec 01 กฎข้อ 77b) ส่วนโฟลเดอร์ที่ QA ใช้งบครบ 5 รูปแล้วจะได้แค่ `console.warn` ไม่เขียนไฟล์ (กฎข้อ 77a; ก่อน CORE-5d merge ยัง throw — สาเหตุที่ qa #131 พบ)
