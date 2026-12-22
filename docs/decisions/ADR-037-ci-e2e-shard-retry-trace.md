# ADR-037 CI e2e: แบ่ง shard, retry 1 ครั้งพร้อมรายงาน flaky, trace เฉพาะ test ที่ล้ม

Status: accepted (owner อนุมัติทั้ง 4 ข้อ 2026-11-29 — "ทำทั้งหมดตามที่คุณเสนอได้เลย") · **หมายเหตุ: owner ตัดสิน Q-R51-CI-1 (2026-11-30): 6 shard** (4 shard ได้ median 22.8 นาที เกินเป้า 20 — AC-57c; แก้ใน OPS-43 #665)
— **แก้บางส่วน (amended) โดย [ADR-040](ADR-040-e2e-admin-credential-out-of-artifacts.md) (owner, 2026-12-01)**: อัปโหลด artifact e2e (`e2e-evidence-<i>`) เมื่อสแกน secret ผ่านเท่านั้น (เดิมอัปโหลดเสมอ) — ข้ออื่นคงเดิม
วันที่: 2026-11-30 · spec: `docs/spec/07-scaling-ops.md` "Follow-up รอบ 51 (CI)" (OPS-42, OPS-43), `docs/spec/01-core-medusa.md` "Follow-up รอบ 51 CI" (CORE-101)
ตรวจบน develop `35451b94`

## Context
- owner (2026-11-29): "การทำงานตอนนี้ส่วนใหญ่จะเสียเวลากับการรอ ci ไปเยอะมาก" อนุมัติให้ทำทันที ไม่ต้องรอ release
- job `storefront-e2e` (`.github/workflows/ci.yml` ~:252–394) เป็นทางยาวที่สุดของ CI ราว 45–55 นาที รัน `pnpm --filter storefront test:e2e --project=chromium`
  ราว 650 test ใน 208 ไฟล์ ด้วย backend/Postgres/Redis/`stripe listen` ชุดเดียว (ค่า ณ วันที่เขียน ADR — ตั้งแต่ XP-N36 คำสั่งใน CI รวม `--project=chromium-affiliate-settings` ด้วย; ดู Decision ข้อ 1)
- `apps/storefront/playwright.config.ts`: `fullyParallel: false`, `workers: isCI ? 1 : undefined`, `retries: 0`, `trace: "on"`, `screenshot: "on"`
  และ fixture `step` (`e2e/support/fixtures.ts`) แนบ screenshot ทุก step ลง HTML report (CORE-5)
- artifact `e2e-evidence` (14 วัน) เคยรวมกันถึง 512 GB และ trace เคยมี Stripe secret (SEC-1 #660 แก้แล้ว) repo เป็น public
- test ที่ flaky ตอนนี้ทำให้ทั้ง run แดง แล้วต้องรันใหม่ทั้ง job ~50 นาที เช่น `e2e/core-14g-action-stale-jwt.spec.ts:102` (AC-120) ใน CI ของ #651 และ #660
- ด่าน merge (CLAUDE.md): ทุก job ต้อง `SUCCESS`/`SKIPPED` ตามที่ `tools/ci/classify-changes.sh` ตัดสิน โดยอ้างชื่อ job `storefront-e2e`
- รูปแบบที่ใช้อยู่แล้ว: `backend-suites` (matrix 4 ตัว, `fail-fast: false`) + `backend-tests` (job รวม `if: !cancelled() && …`
  ที่ `exit 1` เมื่อ `needs.backend-suites.result != success`) — OPS-14

## Options

### 1. ทำให้ e2e เร็วขึ้น
| ตัวเลือก | ข้อดี | ข้อเสีย |
|---|---|---|
| A. คงเดิม | ไม่มีงาน | 45–55 นาทีต่อ PR |
| B. `workers` > 1 / `fullyParallel` บน backend ตัวเดียว | job เดียว ไม่เพิ่ม runner | test พึ่ง DB และสถานะร่วม (แคมเปญ flash อัตโนมัติ, stock ของสินค้า seed, ตั้งค่า admin) และเคยล้มเมื่อโหลดสูง (spec 01 รอบ 33 ที่ 4 workers) — ต้องไล่ตรวจ 208 ไฟล์ และ CPU ของ runner เดียวใช้ร่วมกับ backend/Next |
| **C. `--shard=i/4` ใน matrix โดยแต่ละ shard มี stack ของตัวเองบน runner แยก + job รวมที่ใช้ชื่อเดิม (เลือก)** | แยกกันจริง (DB ต่อ shard ทำให้ข้อมูลไม่ปนข้ามไฟล์น้อยลงกว่าเดิม), ใช้ของที่ Playwright/Actions มีอยู่แล้ว, เป็นรูปแบบเดียวกับ `backend-suites` | setup (~2.5 นาทีต่อ job ใน run 46289811059: install, build backend/storefront, migrate/seed) ซ้ำ 4 ครั้ง, job ต่อ PR เพิ่มจาก 9 เป็น 13, test ที่พึ่งไฟล์ก่อนหน้าจะโผล่ออกมา |
| D. C + build backend/storefront ครั้งเดียวแล้วส่งเป็น artifact | ลด runner-minute | storefront build ฝัง `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` ที่ได้จาก seed ของ DB แต่ละ shard จึงใช้ร่วมกันไม่ได้ถ้า key ไม่คงที่, ต้องมี job build ต่อหน้าแบบลำดับ ขณะที่ setup ทั้งก้อนใช้แค่ ~2.5 นาที (run 46289811059) จึงแทบไม่ได้อะไร หรืออาจช้าลงเพราะต้องโอน artifact, repo public ไม่เสีย runner-minute — ทบทวนอีกทีถ้าคิว runner กลายเป็นคอขวด |
| E. รันเฉพาะ e2e ที่เกี่ยวกับไฟล์ที่เปลี่ยน | เร็วที่สุด | ขัดบทเรียน CORE-85 (ต้องรันทุก spec ที่อ้างหน้านั้น), ต้องมี mapping ที่ดูแลยาก, พลาด regression ข้ามหน้า |
| F. larger runner | ไม่ต้องแก้ test | เสียเงิน (repo public ใช้ runner ฟรี) และ backend ยังเป็นตัวเดียว |

### 2. test ที่ flaky
| ตัวเลือก | ผล |
|---|---|
| `retries: 0` (เดิม) | flaky 1 ตัวทำให้ทั้ง run แดง ต้องรันใหม่ทั้ง job |
| **`retries: 1` เฉพาะ CI + รายงาน flaky ใน job summary + flaky ในไฟล์ที่ PR แตะทำให้ล้ม (เลือก)** | ไม่ต้องรันใหม่ทั้ง job และยังเห็น flaky ทุกตัว ส่วน test ใหม่ของ PR ที่ flaky จะซ่อนด้วย retry ไม่ได้ |
| `retries: 2` | ซ่อนปัญหาได้มากขึ้น และเสียเวลาเมื่อ test ล้มจริง |
| `failOnFlakyTests: true` | flaky ทุกตัวทำให้ล้ม ซึ่งเท่ากับไม่มี retry |
| action สรุปผลของ third-party | เพิ่ม dependency จากภายนอก (supply chain) ในขณะที่ script node stdlib ~60 LOC ทำได้เหมือนกัน และ Playwright ไม่มี reporter ที่เขียน `$GITHUB_STEP_SUMMARY` |

### 3. trace
| ตัวเลือก | ผล |
|---|---|
| `"on"` (เดิม) | artifact ใหญ่ (เคยรวม 512 GB) และเปิดช่องให้ข้อมูลลับหลุดเข้า trace ของทุก test |
| **`"retain-on-failure"` (เลือก — owner)** | อัด trace ทุก attempt แต่เก็บไว้เฉพาะ attempt ที่ล้ม จึงยังได้ trace ของรอบแรกของ test ที่ flaky |
| `"on-first-retry"` | ไม่มี trace ของรอบแรกที่ล้ม ซึ่งเป็นรอบที่ต้องใช้วิเคราะห์ flaky |

## Decision
1. **shard 6 ชุด (OPS-42 เริ่มที่ 4; เพิ่มเป็น 6 ตาม Q-R51-CI-1 ใน OPS-43)**: job `storefront-e2e-shard` (matrix `shard: [1,2,3,4,5,6]`, `fail-fast: false`) คือ job `storefront-e2e` เดิมทั้งก้อน
   (services, env, `stripe listen`, migrate/seed, build/start backend + storefront) และรัน
   `pnpm --filter storefront test:e2e --project=chromium --project=chromium-affiliate-settings --shard=${{ matrix.shard }}/6`
   (`--project=chromium-affiliate-settings` เพิ่มโดย XP-N36 #980 — spec 12 AC-477: spec ที่เขียน `affiliate_setting` อยู่ใน project แยก `workers: 1`
   ที่ `chromium` ข้าม (`testIgnore`) — เป็นการเพิ่ม project ไม่เปลี่ยนการตัดสินใจข้อนี้) ส่วน `workers: 1` กับ
   `fullyParallel: false` ของแต่ละ shard คงเดิม · job **`storefront-e2e`** (id เดิม ไม่ตั้ง `name:`) เป็นตัวรวมผล
   `if: ${{ !cancelled() && needs.changes.outputs.code == 'true' }}` และ `exit 1` เมื่อ `needs.storefront-e2e-shard.result != 'success'` แบบเดียวกับ `backend-tests`
   · artifact ตั้งชื่อต่อ shard (`e2e-evidence-<i>`) · build ทุก shard (ไม่ใช้ตัวเลือก D)
2. **ตรวจ webhook Stripe (spec 06 AC-10) ย้ายไปที่ job รวม**: `stripe listen` ทุกตัวได้รับ event ของทั้งบัญชี test (มีอยู่แล้วเมื่อหลาย PR รัน CI พร้อมกัน) แต่ shard ที่ไม่มี test Stripe
   อาจไม่เห็น `payment_intent.succeeded` ในช่วงเวลาของตัวเอง → shard ส่งเฉพาะบรรทัด forward/response ของ event (ไม่ส่ง log ทั้งไฟล์ เพราะบรรทัด Ready มี signing secret)
   แล้ว job รวมตรวจว่าไม่มี `whsec_`/`sk_test_` ก่อนเรียก `tools/ci/check-stripe-webhooks.sh` ตัวเดิม
3. **retry (OPS-43)**: `retries: isCI ? 1 : 0` · shard ส่ง JSON report เป็น artifact · job รวมรัน `tools/ci/e2e-flaky-summary.mjs` (node stdlib)
   ซึ่งเขียนรายชื่อ test ที่ flaky (ล้มรอบแรก ผ่านเมื่อ retry) และ test ที่ล้มจริงลง `$GITHUB_STEP_SUMMARY` พร้อม `::warning` ต่อ test ที่ flaky
   · **test ที่ flaky ในไฟล์ e2e ที่ PR เพิ่มหรือแก้ทำให้ job รวมล้ม** (test ใหม่ซ่อนด้วย retry ไม่ได้) ส่วน flaky ในไฟล์อื่นไม่ทำให้ล้ม แต่แสดงทุกครั้ง
   · summary มีแค่ path/บรรทัด/ชื่อ test ไม่ใส่ข้อความ error (repo public)
4. **trace (OPS-43)**: `"retain-on-failure"` · `screenshot: "on"` และ fixture `step` (CORE-5) คงเดิม · spec ที่ตั้ง `trace: "off"` เอง (`pay-19`) คงเดิม
5. **flaky ที่รู้แล้ว**: `core-14g` AC-120 แก้ที่ต้นเหตุใน CORE-101 (spec 01 กฎข้อ 163) ไม่พึ่ง retry
6. ไม่มี dependency/infra ใหม่ (`actions/download-artifact@v4` เป็น action ทางการรุ่นเดียวกับ `upload-artifact@v4` ที่ใช้อยู่)

## Consequences
- **ด่าน merge**: ชื่อ check `storefront-e2e` ไม่เปลี่ยน (ทั้ง CLAUDE.md และ branch protection ถ้ามี — builder ตรวจด้วย `gh api` แล้วรายงานใน PR) และผลออกมาเป็นดังนี้
  - PR เอกสารล้วน (`code=false`) → `SKIPPED` (เหมือนเดิม)
  - shard ใดล้ม/ถูก cancel → `FAILURE`
  - `lint-typecheck` ล้มจน shard ถูกข้าม → `FAILURE` (เดิมคือ `SKIPPED` — แบบเดียวกับ `backend-tests`)
  - run ถูก cancel → `CANCELLED`
  - `SUCCESS` อาจมี flaky อยู่ข้างใน → session หลักต้องอ่าน job summary ก่อน merge และแจ้งรายชื่อ flaky ให้ owner
- check ใหม่ 6 ตัว `storefront-e2e (shard i/6)` ต้องเป็น SUCCESS ตามกฎ "ทุก job" ด้วย (ถ้าตัวรวม SUCCESS ตัว shard ก็ SUCCESS อยู่แล้ว)
- ตัวเลขเวลา (run 46289811059, `storefront-e2e` success 2026-11-29): setup ~2.5 นาที + test 44m48s + upload ~1 นาที → แบ่ง 4 shard ≈ 2.5 + 45/4 + 1 ≈ **15 นาที**
  (ขึ้นกับว่าไฟล์กระจายสม่ำเสมอแค่ไหน — `--list` แบ่งได้ 154/154/178/150 test) — AC-57c วัด median ของ 3 run เทียบเป้า ≤ 20 นาที; ไม่ถึงก็ยัง merge OPS-42 ได้ แล้วให้ owner ตัดสินผ่าน Q-R51-CI-1
- test ที่พึ่งข้อมูลหรือลำดับจากไฟล์อื่นจะล้มเมื่อแบ่ง shard → แก้ test (spec 07 กฎข้อ 23e) โดยไม่ pin ไฟล์ให้ shard
- retry รันซ้ำบน DB ที่มีข้อมูลจากรอบแรก: test ที่ใช้ id คงที่จะล้มซ้ำ (ซึ่งเห็นเป็น failure ตามปกติ) ส่วน "ผ่านเท็จ" จากข้อมูลของรอบแรกจะอยู่ในรายการ flaky เสมอ
  (attempt แรกล้มแล้ว) จึงไม่ถูกซ่อน · helper `createCustomer` สร้างอีเมลไม่ซ้ำต่อ attempt
  · **`pay-19` ตั้ง `retries: 0` ระดับไฟล์** (session หลักตัดสิน — review #661): ถ้า retry จะคืนเงินพร้อมเพย์จริงซ้ำ และ Stripe จะส่งอีเมลขอบัญชีไปที่อีเมลบัญชีอีกฉบับ ซึ่งเป็น side effect ภายนอกจริง
    ส่วน spec อื่นที่มี side effect ภายนอกแบบเดียวกัน OPS-43 ต้องไล่หาและตั้งแบบเดียวกัน (spec 07 กฎข้อ 24a)
- Stripe test account ใช้ร่วมกัน:
  - webhook จาก shard/PR อื่นทำให้ `payment-webhook-orphan` log `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` และส่งอีเมล ops ผ่าน provider local ใน DB ของ shard
    (มีอยู่แล้ว ตอนนี้มากขึ้นราว 4 เท่า) — ไม่มี e2e ที่นับ alert แบบไม่กรองผู้รับ (assertion ของ notification กรองด้วย `to=` ของลูกค้าที่สร้างเอง) และห้ามกรอง alert ทิ้งเพื่อให้ test ผ่าน
  - `E2E_PROMPTPAY_REFUND_EMAIL` มีผู้ใช้ไฟล์เดียว (`pay-19`) จึงอยู่ shard เดียวต่อ run และ DB ของ shard แยกกัน · rate limit ของ Stripe test เป็นต่อบัญชี แต่ test ในแต่ละ shard รันทีละตัว
    (≤ 4 test พร้อมกันต่อ PR) จึงไม่เพิ่ม retry ของ SDK — ถ้าโดน rate limit จะเห็นเป็น test ล้ม
- visual baseline `e2e/support/sfui-baseline.json` ใช้ใน project `unit` (`lint-typecheck`) จึงไม่เกี่ยวกับ shard
- job ต่อ PR 9 → 15 (6 shard + ตัวรวม; 13 เมื่อ 4 shard): concurrency ของบัญชี (Free 20 job) อาจทำให้ PR/train ที่รันพร้อมกัน ≥ 2 ตัวต้องรอคิว
- artifact เล็กลงมาก (trace เฉพาะ test ที่ล้ม) และโอกาสที่ข้อมูลลับหลุดเข้า trace ของ test ที่ผ่านหมดไป · qa ที่อยากได้ trace ของ test ที่ผ่านให้รันในเครื่องด้วย `--trace on`
- OPS-37 (☐ หลัง go-live) ที่เก็บ log backend เป็น artifact ต้องทำต่อ shard
- **เอกสารที่ต้องแก้หลัง merge** (session หลักแก้ CLAUDE.md/`.claude/agents/qa.md` เอง — planner ไม่แตะ):
  - CLAUDE.md ข้อ 6: "Playwright report และ trace ฉบับเต็มเก็บเป็น CI artifact (14 วัน) ไม่เก็บใน git" →
    "Playwright HTML report (screenshot ทุก step) และ trace เฉพาะ test ที่ล้ม (`retain-on-failure` — ADR-037) เก็บเป็น CI artifact ต่อ shard `e2e-evidence-<i>` (14 วัน) ไม่เก็บใน git" (หลัง OPS-43)
  - CLAUDE.md "การ merge และ CI" เพิ่ม: "`storefront-e2e` เป็น job รวมของ 6 shard (ADR-037 — ชื่อ check เดิม) และ CI retry test ที่ล้ม 1 ครั้ง: ก่อน merge อ่าน job summary ของ
    `storefront-e2e` — flaky ในไฟล์ e2e ที่ PR แตะทำให้ job ล้มเอง ส่วน flaky อื่นให้ระบุในข้อความแจ้ง owner ตอน merge และเพิ่มลง backlog follow-up ห้ามถือว่าผ่านโดยไม่บันทึก" (หลัง OPS-43)
  - `.claude/agents/qa.md` บรรทัด "ลิงก์ CI artifact สำหรับ report/trace ฉบับเต็ม" → "ลิงก์ CI artifact `e2e-evidence-<i>` (report ทุก test, trace เฉพาะ test ที่ล้ม — ถ้าต้องการ trace ของ test ที่ผ่านให้รันในเครื่องด้วย `--trace on`)"
  - `docs/evidence/README.md` + comment ของ `playwright.config.ts` — แก้ใน OPS-43 (spec 07 กฎข้อ 24g)
