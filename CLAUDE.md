# CLAUDE.md — กฎของโปรเจกต์ (อ่านก่อนเริ่มทุก session)

## Language (ภาษา)
- **ตอบและสนทนากับ owner เป็นภาษาไทยเสมอ** ทุก agent (planner, builder, qa, reviewer) ด้วย
- เขียน **เป็นภาษาไทย**: ชื่อและเนื้อหา PR, commit message (คง prefix แบบ Conventional Commits เป็นอังกฤษ
  เช่น `feat:`, `fix:`, `chore:` แล้วตามด้วยคำอธิบายภาษาไทย), review comment, evidence `REPORT.md`,
  และเอกสารทั้งหมดใน `docs/` (spec, ADR, design, ROADMAP) รวมถึง `.claude/agents/*.md`
- คง **ภาษาอังกฤษ** สำหรับ: โค้ด, ชื่อตัวแปร/ไฟล์/branch, คำสั่ง, ชื่อ API/module ของ Medusa และศัพท์เทคนิค
  ที่ไม่มีคำไทยที่ใช้กันทั่วไป (ใส่ทับศัพท์ได้ เช่น workflow, middleware)
- ข้อความ UI ของ storefront เป็น**ภาษาไทยเขียนตรงในโค้ด** (ADR-014; ยังไม่มี i18n) label อังกฤษในเครื่องหมายคำพูดใน spec
  เป็นเพียงชื่อเรียก element; test/screenshot หา element ด้วย `data-testid` เสมอ (ยกเว้น 4 ข้อใน admin — ADR-018: menuitem ของ `ActionMenu`, ปุ่มใน `action` และ searchbox ของ `DataTable` (`getByTestId("<wrapper>").getByRole("searchbox")`) ที่หาด้วย role ภายใน wrapper ที่มี testid และ element ในหน้าของ `@medusajs/dashboard` ที่ extension ใส่ testid ไม่ได้ ที่หาด้วย role + ชื่อภายใน container ที่แคบที่สุด) ไม่ match ด้วยข้อความ และตรวจความเป็นไทยด้วย
  regex อักษรไทย admin (`src/admin/`) ข้อความ UI ผ่าน i18n ของ Medusa admin (`useTranslation` + `src/admin/i18n/json/{en,th}`) — `en` = ข้อความเดิม, `th` = คำแปล; e2e admin ล็อก `lng=en` ชื่ออังกฤษในข้อยกเว้น 4 ข้อมาจาก `en` (ADR-031)

## โปรเจกต์นี้คืออะไร
ร้านค้า e-commerce ระดับ production ที่สร้าง **บน Medusa v2** (backend + admin) ร่วมกับ
storefront จาก **Medusa Next.js Starter** เราขยายความสามารถของ Medusa ไม่ได้สร้างขึ้นมาแทน

## ข้อห้ามที่ต่อรองไม่ได้ (จากเป้าหมายของ owner)
1. **ห้ามสร้างสิ่งที่ Medusa ทำได้ดีอยู่แล้วขึ้นมาใหม่** ก่อนเขียน module, service,
   workflow, API route หรือหน้า admin ให้ตรวจสอบ `docs/spec/01-core-medusa.md` และ
   Medusa docs ก่อน รวมถึง plugin/integration ของ Medusa, partner และ community ที่
   https://medusajs.com/integrations (ต้องรองรับ Medusa v2 เวอร์ชันที่ pin และเพิ่ม dependency ผ่าน spec/ADR) หาก Medusa มีให้แล้ว → ใช้/ขยายต่อ หากคิดว่าของ Medusa
   ไม่เพียงพอ → เขียน ADR ใน `docs/decisions/` ก่อน และต้องได้รับการอนุมัติ
   **หน้า admin (`src/admin/`) — ใช้ของ Medusa ตามลำดับนี้ก่อนเขียนเอง** (อ้างอิง https://docs.medusajs.com/resources/admin-components)
   1) `@medusajs/dashboard` (export ตั้งแต่ v2.21.0; เรา pin 2.23.1 — OPS-47): `@medusajs/dashboard/components` (เช่น `ActionMenu`,
      `SectionRow`, `JsonViewSection`, `DisplayId`, empty states, `Listicle`, `Thumbnail`, `Form`, `KeyboundForm`, `Combobox`,
      `CountrySelect`, `RouteDrawer`, `RouteFocusModal`, `StackedDrawer`, `StackedFocusModal`, `ConfigurableDataTable`,
      `DataGrid`, `LayoutComposer`), `@medusajs/dashboard/hooks` (hook ของ resource Medusa + query key factory,
      `useQueryParams`, `useDate`, `useDebouncedSearch`, `useComboboxData`, data-table helpers) และ `@medusajs/dashboard/lib`
      (เงิน/สกุลเงินเช่น `getStylizedAmount`, ที่อยู่, form validation, table utilities, `defineSearchEntity`)
   2) primitive ของ `@medusajs/ui` (เช่น `DataTable`/`useDataTable`/`createDataTableColumnHelper`, `usePrompt`, `toast`,
      `FocusModal`, `Drawer`, `Container`, `Heading`, `StatusBadge`)
   3) ของที่ dashboard ไม่ export (เช่น Header) → ทำตาม "Custom Component Guides" ของหน้าเดียวกัน; **ห้าม copy โค้ดจากหน้า
      archive** (ถูกแทนด้วย export แล้ว)
   ดึงข้อมูล: resource ของ Medusa ใช้ hook ของ dashboard; route ของเราเองใช้ JS SDK + Tanstack Query (query key + invalidate)
   ฟอร์ม: `Form` ของ dashboard + react-hook-form + zod (สร้าง = `FocusModal`, แก้ = `Drawer` แบบ state — ADR-018 Q5)
   ปุ่มต่อแถวใช้ `ActionMenu` (testid ที่ trigger; e2e หา menuitem ด้วย role + ชื่อ) ปุ่มใน `action` ของ `DataTable` (หาด้วย role + ชื่อ
   ภายใน wrapper ที่มี testid), searchbox ของ `DataTable` (`getByTestId("<wrapper>").getByRole("searchbox")`) และ element ในหน้าของ
   `@medusajs/dashboard` ที่ extension ใส่ testid ไม่ได้ (role + ชื่อภายใน container ที่แคบที่สุด) — ข้อยกเว้น 4 ข้อของการหาด้วย `data-testid`;
   วันเวลาใช้ `DatePicker` (`granularity="minute"`) + `useDate` ตาม timezone ของเครื่องแบบ Medusa (เครื่องแอดมินตั้งเวลาไทย);
   เงินใช้ `getLocaleAmount` — ดู ADR-018
   ห้ามเขียน component/hook/helper ซ้ำกับข้างบน (ตาราง, แบ่งหน้า, prompt, toast, client API, formatter เงิน/วันที่, form field)
   สร้างเองได้เฉพาะเมื่อไม่มีจริง พร้อมเหตุผลใน PR; shared component เก็บที่ `src/admin/components/common/` เมื่อมีผู้ใช้จริง ≥ 2 ที่;
   ของจาก Medusa ก็ยังต้องกันกดซ้ำตามกฎด้านล่าง — แผนปรับโค้ดเดิมดู ADR-018
2. **ทำตาม convention ของ Medusa**: module อยู่ใน `src/modules/`, workflow อยู่ใน
   `src/workflows/`, API route อยู่ใน `src/api/`, subscriber อยู่ใน `src/subscribers/`,
   scheduled job อยู่ใน `src/jobs/`, admin extension อยู่ใน `src/admin/`, link อยู่ใน
   `src/links/` service ต้อง extend `MedusaService` logic ที่ข้าม module ต้องอยู่ใน
   workflow (พร้อม compensation) ห้ามเรียก service ถึง service โดยตรง
3. **ห้าม over-engineering** ห้ามสร้าง abstraction จนกว่าจะมีการใช้งานจริงสองที่ ห้ามเพิ่ม
   infra ใหม่ (queue, cache, service) เว้นแต่ spec หรือ ADR กำหนดไว้
4. **TDD**: เขียน test ที่ fail ก่อน จากนั้นเขียนโค้ดให้น้อยที่สุดเพื่อให้ผ่าน แล้วจึง refactor
   unit test สำหรับ pure logic; integration test (`medusa-test-utils`) สำหรับ workflow
   และ API route; Playwright e2e สำหรับ flow ของ storefront
5. **ไม่มี guest** เฉพาะการดูเท่านั้นที่เป็นสาธารณะ ทุก store route ที่สร้างหรือเปลี่ยนแปลงสิ่งใด
   (รวมถึง cart) ต้องมี customer ที่ authenticate แล้ว store route ใหม่ต้องใช้ middleware
   `authenticate("customer", ...)` ของ Medusa route ของ affiliate portal ใช้ actor type
   `affiliate` แยกต่างหาก (`authenticate("affiliate", ...)`); affiliate ไม่ใช่ customer reviewer จะ block ทุก write route ที่ไม่มีการ authenticate
6. **ไม่มี evidence เท่ากับไม่เคยเกิดขึ้น** ทุก PR ต้องลิงก์ไปยัง spec และแสดงผลลัพธ์ของ test QA จัดทำเนื้อหา
   `docs/evidence/<feature>/<task-id>/REPORT.md` (session หลักเป็นผู้ commit ลง branch ของ PR — ดูบทเรียนด้านล่าง) (ตาราง AC + screenshot สำคัญ ≤ 5 รูป, PNG ≤ 300KB);
   Playwright HTML report (screenshot ทุก step) และ trace เฉพาะ test ที่ล้ม (`retain-on-failure` — ADR-037) เก็บเป็น CI artifact ต่อ shard `e2e-evidence-<i>` (14 วัน) **เฉพาะเมื่อสแกน secret ผ่าน** (step `secret-scan` — ADR-040, SEC-2b) ไม่เก็บใน git

## Medusa agent skills (ติดตั้งครั้งเดียวต่อเครื่อง)
skill ทางการของ Medusa ติดตั้งเป็น Claude Code plugin จาก marketplace `medusa`:
```bash
claude plugin marketplace add medusajs/medusa-agent-skills
claude plugin install medusa-dev@medusa            # building-with-medusa, admin customizations, storefronts, db-generate, db-migrate, new-user
claude plugin install ecommerce-storefront@medusa  # storefront-best-practices (UI/UX, SEO, mobile)
```
builder/planner ต้องโหลด `building-with-medusa` ก่อนทำงาน backend ใดๆ,
`building-admin-dashboard-customizations` สำหรับ `src/admin/` และ `building-storefronts` +
`storefront-best-practices` สำหรับ `apps/storefront` ใช้ `context7` (หรือ docs.medusajs.com) เพื่อตรวจสอบ
API แทนการเดา `learn-medusa` (tutorial) และ `medusa-cloud` (Medusa Cloud CLI) ตั้งใจ
ไม่ติดตั้ง เพราะเรา self-host ตาม `docs/spec/07-scaling-ops.md` MCP `MedusaDocs` ที่มาพร้อมกับ plugin
ต้อง login Medusa Cloud จึงถูกปิดไว้สำหรับโปรเจกต์นี้
(`disabledMcpServers` ใน `~/.claude.json`; ปิดผ่าน `/mcp` เมื่อใช้เครื่องใหม่)

## MCP servers (แชร์ผ่าน `.mcp.json` อนุมัติครั้งเดียวต่อเครื่องเมื่อรัน `claude` ครั้งแรก)
- `context7` — docs ล่าสุดของ Medusa v2, Next.js, Stripe, Playwright, Tailwind ฯลฯ ใช้ก่อนเดา API
- `playwright` — headless browser สำหรับ agent `qa` ใช้ควบคุม storefront และเก็บ evidence
- `stripe` — เครื่องมือ Stripe test mode (customers, payment intents, webhooks) อ่าน `STRIPE_SECRET_KEY` จาก shell ของคุณ ใช้ **test** key เท่านั้น
- `postgres` (dbhub) — อ่าน/query DB ของ Medusa ในเครื่อง ต่อ Postgres จาก Docker Compose ของโปรเจกต์นี้ (`postgres://medusa:medusa@localhost:5432/medusa` ระบุตรงใน `.mcp.json` ไม่อ่าน `DATABASE_URL` จาก shell) จะแสดง "failed" จนกว่า DB container จะทำงาน — ซึ่งเป็นเรื่องปกติ
GitHub ใช้งานผ่าน `gh` CLI ไม่ใช่ MCP server

## Stack
- Node.js 22+, TypeScript strict, pnpm workspaces (`apps/backend`, `apps/storefront`)
- Medusa v2 (pin เวอร์ชัน `@medusajs/*` แบบระบุแน่ชัดใน `package.json` ที่ root; bump ผ่าน ADR เท่านั้น)
- PostgreSQL 16, Redis 7 (event bus, workflow engine, cache, locking)
- Stripe (บัตรเครดิต + PromptPay ผ่าน `@medusajs/medusa/payment-stripe`)
- Next.js (Medusa starter — ชั้น commerce/data คงเดิม), Playwright
- storefront UI (ADR-030): Tailwind CSS v4 แบบ CSS-first (ไม่มี `tailwind.config.*`; theme/brand อยู่ใน `@theme` ของ `src/styles/globals.css`)
  + shadcn/ui (Radix ผ่าน package `radix-ui`; component อยู่ที่ `src/components/ui/*` เพิ่มด้วย `pnpm dlx shadcn@4.23.1 add` เท่านั้น) + icon `lucide-react`;
  ไม่ใช้ `@medusajs/ui-preset`/`@medusajs/icons`/`@headlessui/react`/`clsx` ใน storefront (admin ยังใช้ `@medusajs/ui` ตาม ADR-018)
  - Radix เข้าผ่าน `src/components/**` เท่านั้น ห้าม import `radix-ui`/`@radix-ui/*` ใน `src/modules`/`src/app` (ADR-030 ข้อ 4)
  - ห้ามแก้ไฟล์ใน `src/components/ui/` (ผลของ shadcn CLI ตรงตัว) — ปรับด้วย wrapper ใน `src/components/` หรือส่ง className/props (spec 09 กฎ 2–3)
  - ฟอร์ม storefront: react-hook-form + zod (`zod/mini`) ตามคู่มือ shadcn (ADR-043) — schema เดียวใช้ทั้ง client และ server action; ฟอร์มที่ไม่ progressive ส่ง POST (spec 09 กฎ 109)
- Docker Compose สำหรับ local; ดู `docs/spec/07-scaling-ops.md` สำหรับ prod

## Commands
```bash
pnpm install
pnpm --filter backend dev            # Medusa + admin on :9000
pnpm --filter storefront dev         # Next.js on :8000
pnpm --filter backend test:unit
pnpm --filter backend test:integration:http
pnpm --filter backend test:integration:modules
pnpm --filter storefront test:e2e    # Playwright, screenshots → docs/evidence/
pnpm lint && pnpm typecheck
pnpm --filter backend db:migrate && pnpm --filter backend seed
NODE_ENV=production pnpm --filter backend build && pnpm --filter backend start   # prod-like (build ไม่ตั้ง NODE_ENV = admin แบบ development)
pnpm --filter storefront build && pnpm --filter storefront start
```

## Branching และ PR
- `main` = released แล้ว `develop` = integration feature branch ใช้ชื่อ `feat/<task-id>-<slug>` (เช่น `feat/GB-3-join-workflow`)
- หนึ่ง PR ต่อหนึ่ง task ใน task list ของ spec ขนาดเล็ก (diff < ~400 LOC) CI ต้องผ่าน (green)
- body ของ PR ทำตาม `.github/pull_request_template.md` agent ที่เปิด PR (builder/planner/qa/reviewer) ห้าม merge เอง
- **การ merge เข้า `develop`**: session หลักเป็นผู้ merge (owner อนุญาต 2026-10-25) เฉพาะเมื่อครบทุกข้อ: reviewer ให้
  APPROVE ไม่มี blocker, CI ทุก job เป็น `SUCCESS` หรือ `SKIPPED` ตามที่ `tools/ci/classify-changes.sh` ตัดสิน, task ที่มี UI ผ่าน qa (มี `REPORT.md`), dependency merge ครบ และ PR ไม่ CONFLICTING
  merge ทีละตัวตามลำดับ critical path แล้วแจ้ง owner ทุกครั้ง **การ merge เข้า `main` (release) owner เป็นผู้ทำเท่านั้น**
- Release = PR `develop → main` ติด tag `vX.Y.Z` changelog มาจากชื่อ PR
- **ก่อนเปิด branch ใหม่หรือเริ่ม task ใหม่ ต้องเช็ก dependency ก่อนเสมอ**: ดูคอลัมน์ Depends ในตาราง task ของ spec
  และ PR ที่เปิดอยู่ (`gh pr list`) ว่างานนี้ต้องใช้ PR ไหน (รวม PR เอกสาร/ADR/spec ที่งานนี้อ้างถึง และ hotfix ที่แก้ `develop`
  แดง — ดูนิยามในบทเรียนด้านล่าง) ถ้า PR นั้นยังไม่ merge เข้า `develop` → **ห้ามเริ่ม** ให้แจ้ง owner ว่าต้อง merge PR ไหน
  แล้วรอจนกว่าจะ merge จริง (เช็กด้วย `gh pr view <n> --json state`) ห้ามแตก branch จาก PR ที่ยังไม่ merge
  และห้ามอ่าน spec จาก branch ที่ยังไม่ merge แทน

## บทเรียนที่ต้องไม่ทำผิดซ้ำ (จากรอบ 2026-10-25/26 ถึงรอบ 61)
**การ merge และ CI (session หลัก)**
- ก่อน merge **ทุก** job (`gh pr checks <n> --watch`) ต้องเป็น `SUCCESS` หรือ `SKIPPED` ตามที่ `classify-changes.sh`
  ตัดสิน — ห้ามมี FAILURE/CANCELLED/ค่าว่าง (conclusion ว่างใน `statusCheckRollup` = ยังรันอยู่ ไม่ใช่ผ่าน)
  ถ้า job ค้างสถานะ pending/in_progress ทั้งที่ conclusion เป็น success ให้ยืนยันด้วย `gh run view <run> --json status,conclusion` ว่า run เป็น
  `completed`/`success` ก่อน merge (รอบ 42 #551 job `changes` ค้างแบบนี้) — merge ผ่าน train ดูข้อยกเว้นด้านล่าง
- `gh pr checks <n> --watch` อาจจบก่อนทุก job เสร็จ → ตรวจซ้ำจนไม่มี IN_PROGRESS/QUEUED/conclusion ว่าง ก่อนถือว่าเขียว
- `storefront-e2e` เป็น job รวมของ 6 shard (`storefront-e2e (shard i/6)` — ADR-037, ชื่อ check เดิม) และ CI retry test ที่ล้ม 1 ครั้ง: ก่อน merge อ่าน job summary ของ
  `storefront-e2e` — flaky ในไฟล์ `apps/storefront/e2e/**` ที่ PR แตะทำให้ job ล้มเอง (แก้แค่ `e2e/support/*` หรือโค้ดหน้าแล้ว flaky จะไม่ล้ม — อ่าน summary เอง) ส่วน flaky อื่นให้ระบุในข้อความแจ้ง owner
  ตอน merge และเพิ่มลง backlog follow-up/ตั้ง task ห้ามถือว่าผ่านโดยไม่บันทึก และห้าม rerun ซ้ำเงียบๆ
- merge ทีละตัว: ก่อน merge แต่ละ PR ต้อง merge `origin/develop` เข้า branch ของ PR (sync) แล้วรอ CI ของ PR นั้นเขียว
  — CI ไม่รันบน push ไป `develop` แล้ว (ทดสอบ tree เดียวกับ PR ที่ sync แล้วซ้ำ) ด่าน "develop เขียว" จึงคือ PR ที่ sync
  กับ develop ล่าสุดและ CI เขียว; ถ้าสิ่งที่ develop เปลี่ยนนับจาก merge-base เป็นเอกสารล้วนตามนิยามของ
  `tools/ci/classify-changes.sh` (`code=false`; `docs/ops/**` ไม่นับเป็นเอกสาร) ไม่ต้อง sync ใหม่
  — อย่าเชื่อคำว่า "sync แล้ว develop ไม่ขยับ" จาก builder: session หลักรัน `git fetch && git rev-list --count <branch>..origin/develop` เองก่อน merge ทุกครั้ง (≠ 0 = ต้อง sync; รอบ 60)
- PR สองตัวที่เขียวแยกกันอาจพังเมื่อรวมกัน (เช่น test สร้าง cart แบบ guest × PR ที่บังคับ login) → หลัง merge ตัวหนึ่ง
  ให้ merge `origin/develop` เข้า PR ถัดไปแล้วรอ CI ใหม่บน base ล่าสุด โดยเฉพาะเมื่อ PR ที่เพิ่ง merge เปลี่ยนกติกากลาง
  (auth, middleware, error handler, hook) — `gh pr merge` ไม่ re-run CI ให้
- `develop` แดง (= CI ของ PR ที่ sync กับ develop ล่าสุดล้มด้วยสาเหตุที่ไม่ใช่โค้ดของ PR นั้น หรือ run ของ `main` ล้ม —
  develop ไม่มี run ของตัวเองแล้ว) → หยุด merge ทุกอย่างแล้วทำ hotfix ก่อน อ่าน log จริงก่อนโทษ PR (เช่น `heap out of memory`/exit 134 คือ
  jest หน่วยความจำเต็ม ไม่ใช่ test ล้ม)
- `gh run rerun` run เก่าของ branch เดียวกัน **cancel run ของ head ใหม่** (concurrency group) → หลัง push ใหม่ห้าม rerun run ของ head เก่า (รอบ 61 #829);
  job ล้มที่ `playwright install-deps` เพราะ apt `packages.microsoft.com` ตอบ 403 = infra ไม่ใช่ test → rerun เฉพาะ job ของ head ปัจจุบัน และแจ้ง owner
- ข้อยกเว้นของข้อแรก — merge ผ่าน train (owner อนุญาตถาวร) → ด่านคือ CI ของ PR train (ทุก job `SUCCESS`/`SKIPPED` + อ่าน flaky summary); check ของ PR ย่อยที่ถูก cancel
  เพื่อหลีกทาง train ไม่นับ แต่ต้องระบุในข้อความแจ้ง owner ทุกครั้งว่า PR ย่อยไหนค้างสถานะ CANCELLED และ merge ผ่าน train ไหน (owner 2026-12-15 — #831 ใน train #832);
  ก่อน merge train ยืนยันว่า head ล่าสุดของทุก PR ย่อยอยู่ใน head ของ train ที่ CI เขียว (`git merge-base --is-ancestor <sub-head> <train-head>`) — กัน commit ที่ push เข้า PR ย่อยหลังรวม train หลุดโดยไม่ผ่าน CI
- conflict ที่ `medusa-config.ts` / `src/api/middlewares.ts` ให้เก็บทั้งสองฝั่ง แล้วรัน `test:unit` + `build` + `typecheck`
  ก่อน push (เคย resolve ผิดจน module หลุด)

**การสั่ง agent**
- reviewer/qa ต้องตรวจใน worktree ของตัวเอง (`git worktree add` ใน scratchpad) **ห้าม checkout ใน repo หลัก**
- builder รันในเครื่องเฉพาะ test ของตัวเอง + unit + build (เครื่องรับ integration พร้อมกันได้น้อย) ชุดเต็มให้ CI รัน
  และ merge/rebase `origin/develop` ครั้งเดียวก่อน push ห้ามไล่ develop
- ไฟล์ชั่วคราวใน scratchpad ต้องมี task id ในชื่อ (`pr-body-<TASK>.md`) — เคยเขียนทับกัน
- port / DB / Redis db ของแต่ละ agent ต้องไม่ซ้ำกัน และปิด server + drop DB เมื่อเสร็จ
- qa/reviewer/builder ใช้ Postgres ผ่าน container `medusa-ecom-postgres-1` เท่านั้น ห้าม DROP/สร้าง DB ใน container อื่นหรือ DB ที่ไม่ใช่ของตัวเอง
  — drop เฉพาะ DB ที่ชื่อมี task id ของตัวเอง (เคย DROP ผิด container)
- planner หลายตัวพร้อมกัน → ระบุไฟล์/เลข ADR ที่แต่ละตัวใช้ให้ชัด (เคยได้ ADR เลขเดียวกันสองฉบับ)
- planner: spec ที่อ้างพฤติกรรมของ backend (status/error code ที่ตอบ) ต้องตรวจกับโค้ด/test จริงก่อนเขียน (รอบ 61: spec สมมติกดยืนยันซ้ำได้
  `LINE_EMAIL_NOT_ALLOWED` แต่จริงได้ `…_VERIFICATION_INVALID` — builder LINE-N8 ต้องหยุดถาม owner)
- shell ของ agent เริ่มที่ Node 20 → ใส่ `~/.nvm/versions/node/v22.23.4/bin` ไว้หน้า `PATH` ก่อนเรียก pnpm (pnpm 12 ไม่รองรับ Node 20 — รอบ 61)
- qa เขียน `REPORT.md` ไม่ได้ (harness) → qa ส่งเนื้อหากลับ session หลัก commit ลง branch ของ PR
- ห้ามเปิด/อ่าน/`cat`/`grep`/`head` ไฟล์ `.env*` จริงทุกรูปแบบ แม้กรองเหลือแค่ชื่อตัวแปร — ดูชื่อตัวแปรจาก `.env.template`/`medusa-config.ts` (รอบ 40 secret เคยหลุดเข้า log)
- ห้าม `git stash` (stash ใช้ร่วมกันทุก worktree — เคยสลับงานระหว่าง builder สองตัว)
- Playwright ระบุ path เต็มของไฟล์ test (`e2e/<file>.spec.ts`) — ชื่อสั้นเคยไป match ชื่อโฟลเดอร์ worktree แล้วรันทั้งชุด
- ก่อน push งานที่แก้หน้าใด ให้ grep e2e ด้วย **path ของหน้า** (เช่น `account/orders`) ไม่ใช่แค่ testid ของ component — r73 #1082 CI แดงเพราะไม่ได้รัน `sfui-19-button-size` ที่อ้างแค่ path
- local stack ที่ไม่มี Stripe key จริง: ตั้ง `STRIPE_API_KEY=sk_test_placeholder_<TASK>` (ค่าปลอม) ก่อน `db:migrate` ไม่งั้น `db:migrate:search` ล้มและหน้า `/store` ว่าง (r73)
- builder push ครั้งเดียวเมื่อพร้อมเปิด PR (ไม่ push ระหว่างทาง) และแก้ตาม review ให้ครบแล้ว push ครั้งเดียว — ทุก push รัน CI
  ชุดเต็มและ cancel run ก่อนหน้า
- `develop` แดง (ตามนิยามด้านบน) → สั่ง builder ทุกตัวหยุด push จน hotfix merge (PR ที่ push ช่วงนั้นแดงเพราะ develop ไม่ใช่เพราะตัวเอง)
- session หลัก commit `REPORT.md` รวมกับการ sync develop ใน push เดียว — screenshot วางข้าง `REPORT.md` ใน
  `docs/evidence/<feature>/<task-id>/` ตรงๆ (ห้ามโฟลเดอร์ย่อย เช่น `screenshots/`) และรัน
  `pnpm --filter storefront test:e2e:unit evidence-budget` ก่อน push evidence ทุกครั้ง (เคยทำ CI ของ #360 แดง)
- CI ข้าม job หนักให้อัตโนมัติ: PR เอกสารล้วนรันแค่ `lint-typecheck` (ยกเว้น `docs/ops/**` ซึ่งนับเป็นโค้ด backend เพราะ unit test อ่านไฟล์เหล่านี้); PR ที่แก้แค่ `apps/storefront/**` ข้าม `backend-tests`/`docker-worker-mode`
  (กติกาใน `tools/ci/classify-changes.sh`) push ไป `main` รันครบเสมอ
- PR ที่แก้หลัง APPROVE (หรือหลัง REQUEST CHANGES) ต้อง re-review สั้นๆ ก่อน merge; หลัง rebase ใช้ `git range-diff`
- PR/train ที่ CONFLICTING กับ develop **ไม่รัน CI เลย** (GitHub ไม่สร้าง merge ref) — "ไม่มี check"/check ค้างจาก head เดิมไม่ใช่เขียว
  → sync `origin/develop` ให้หาย conflict แล้วรอ CI ของ head ใหม่ทุก job (รอบ 59 train #789 ค้างหลัง merge PR เอกสาร)
- PR ที่เปลี่ยนกติกากลางของฟอร์ม (ช่องบังคับ/ความยาวขั้นต่ำ) ทำให้ helper/e2e ของ PR อื่นที่กรอกฟอร์มนั้นล้มได้แม้ไม่ชนไฟล์ (รอบ 59: SFUI-30
  บังคับเบอร์ × `fillShippingAddress` ของ EV-29a ใน train #789) → ตอนทำ train grep testid ของช่องนั้นใน `e2e/**` + `e2e/support/*` ของทุก PR ใน train
  แล้วรันไฟล์ที่ใช้ helper เหล่านั้นก่อน push; อย่านับเป็น flaky
- integration ในเครื่องรันทีละไฟล์เท่านั้น: `cd apps/backend && TEST_TYPE=integration:http NODE_OPTIONS=--experimental-vm-modules
  ./node_modules/.bin/jest --forceExit <path เต็ม>` และเช็กด้วย `--listTests` ก่อนว่าได้ 1 ไฟล์ (รอบ 42 มี agent รันชุดเต็ม ~45 นาทีโดยไม่ตั้งใจ 2 ครั้ง)
- ห้าม `playwright install` เวอร์ชันอื่น/ลบ browser ใน `~/Library/Caches/ms-playwright` (ใช้ร่วมทุก agent — รอบ 42 Chromium หายกลางงาน)
- ถ้าเรียก skill ของ Medusa ไม่ได้ ให้ตรวจ API จาก source ใน `node_modules` แทน และระบุใน PR body
- task id ของ follow-up ต้องเป็น `<PREFIX>-N<เลข>` (เช่น `LINE-N1`) ตาม `e2e/support/evidence-rules.ts` — ตั้ง `LINE-F1` แล้ว CI แดง (#814)
- PR ที่ไม่ได้ติ๊กแถว task ตอน merge (เลี่ยง CI รอบเพิ่ม) ต้องระบุชัดว่า PR ไหนรับไปติ๊ก (PR ถัดไปหรือ PR ปิดรอบ) และ PR ปิดรอบไล่ตรวจทุกแถว
- เมื่อ owner ตัดสินจนถ้อยคำ AC เปลี่ยน ให้ระบุให้ชัดว่า builder หรือ planner เป็นคนแก้ spec (กัน conflict); AC ที่อยู่ติดกันใน spec
  (เช่น AC-189/190/191) จะ conflict เมื่อหลาย PR ติ๊กพร้อมกัน — ตอน sync/train เก็บทุกฝั่ง
- แก้ไฟล์ที่มีอักษรไทย/สัญลักษณ์ (☑ —) ด้วย python (`encoding='utf-8'`) หรือ perl แบบ byte (ไม่มี `-CSD`) — `perl -CSD` โดยไม่มี `use utf8`
  เข้ารหัสอักษรในคำสั่งซ้ำจนเป็น "â" (รอบ 42 train #543 เกือบหลุด)

**โค้ดและ test**
- key ของ `MedusaService({...})` ต้องตรงกับชื่อ model (Query ตั้งชื่อ method จากชื่อ entity) และมี test `query.graph`
- จำนวนเงินคำนวณด้วย `MathBN`/`raw_amount` เสมอ ห้ามใช้ `Number` float (refund 100.10 + 200.20 ≠ 300.30)
- `createHook` ของ Medusa มี handler ได้ตัวเดียว task ที่ใช้ hook เดียวกันต้องรวม handler
- หลัง CORE-6/CORE-12 test ที่สร้างหรือแก้ cart ต้องใช้ token ของ customer ที่เป็นเจ้าของ cart
  (`integration-tests/helpers/customer.ts`)
- ฟอร์ม/ปุ่ม admin และ API ที่สร้างข้อมูลต้องกันกดซ้ำ/ยิงพร้อมกัน (disable ระหว่างส่ง + lock หรือ idempotent ฝั่ง backend)
- Stripe ต้องตั้ง secret `STRIPE_TEST_API_KEY` และ `STRIPE_TEST_PUBLISHABLE_KEY` ของบัญชีเดียวกันพร้อมกัน (test mode เท่านั้น)
- `when(...)` ใน workflow ที่ `.then()` คืนค่า ต้องตั้งชื่อคงที่ `when("<ชื่อ>", ...)` (lint `@medusajs/when-block-must-have-name`)
  ไม่งั้น Medusa สร้าง step ชื่อสุ่ม `when-then-<ulid>` ทุกครั้งที่โหลด module → workflow async/retry ข้าม process (worker, restart) หา step ไม่เจอ
- `medusaIntegrationTestRunner` reset DB ก่อนทุก test → ข้อมูลที่สร้างใน `beforeAll` ของ `describe` ซ้อนจะหายหลัง test แรก
  ให้สร้างข้อมูลที่ test ต้องใช้ใน `beforeEach` (หรือสร้างใน test นั้นเอง)
- อย่าปล่อย error ของ axios หลุดออกจาก test (object มี circular reference → serialize เป็น JSON ไม่ได้ ทำให้ jest worker crash)
  ให้ catch แล้วห่อเป็น `Error` ธรรมดาที่มีเฉพาะ status/body เช่น `` new Error(`${status} ${JSON.stringify(data)}`) ``
- integration ที่ดัก log ผ่าน stdout/`console` ผ่านในเครื่อง (in-band) แต่ล้มใน jest worker ของ CI (#811 — transport Console ของ winston จับ `console.log`
  ไว้ตอนสร้าง) → ดักที่ `Transport.prototype.log` ของ winston แบบ `line-email-request.spec.ts` และรันแบบ worker เหมือน CI ก่อน push
- Medusa 2.23.1: `updateAuthIdentities` **merge** JSON ของ `app_metadata` — ลบ key ต้องส่ง `{ [key]: undefined }` (`delete` แล้ว update ทั้งก้อนได้ key คืน)
  → compensation ของ `setAuthAppMetadataStep` ลบ key ไม่ได้ ใช้ `setAuthAppMetadataKeyStep` ของเรา (`workflows/steps/auth-app-metadata-key.ts` — ADR-048)
- `acquireLockStep` แบบ array ที่ได้ key แรกแล้วรอ key ถัดไปจนหมดเวลา → step FAILED ไม่ compensate key แรกค้างจน ttl → acquire ทีละ key เป็น step แยก
  ตามลำดับตายตัว (spec 11 Non-functional, LINE-N1)
- workflow ที่เขียนข้อมูลก่อนตรวจรหัส/สิทธิ์แล้วค่อยถอยคืนตอนล้ม เปิด race ให้ request อื่น (ที่ไม่ถือ lock เดียวกัน) เห็นค่าที่ยังไม่ยืนยัน (#813 — AC-357)
  → ตรวจก่อน แล้วเขียนเป็น step สุดท้าย
- cookie สถานะชั่วคราว (เช่น pending ของการสมัครด้วย LINE) ต้องล้างทุกครั้งที่ตั้ง/ล้าง session และอายุสั้น — เครื่องใช้ร่วมทำให้คนถัดไปเห็นสถานะเดิม (qa/review #819, LINE-N3)
- e2e: step ของ fixture `step` (`e2e/support/fixtures.ts`) ถ่าย screenshot ท้าย step แบบ best-effort (timeout 5 วิ, ถ่ายไม่ได้แนบ "(ไม่มีภาพ)", ไม่บัง error
  ของ body — OPS-N1, spec 07 กฎ 32) → step ที่จบด้วยการเปลี่ยนหน้า (`location.replace`/redirect) ไม่ค้างแล้ว แต่ภาพของ step นั้นอาจเป็น "(ไม่มีภาพ)"
  → ยังให้การรอ redirect อยู่ใน step ถัดไป (LINE-N2 flaky `line-6c`)
- ก่อน push งานที่แก้หน้าใดของ storefront/admin ต้องรัน e2e **ทุก** spec ที่อ้างหน้านั้น (grep path/testid ใน `apps/storefront/e2e/`)
  ไม่ใช่แค่ spec ของ task (CORE-85: AC-48 ของ `thai-ui-cart-order` ล้มใน CI)
- e2e ที่ assert ข้อความ error ต้องสร้างค่าที่คาดจาก code จริง และ assert ว่าไม่เท่ากับข้อความ fallback (CORE-83 D1)
- unit ที่ mock component UI ทั้งก้อน (เช่น `RadioGroup` — เดิม headless UI, ตอนนี้ Radix ผ่าน shadcn) พลาด bug จริงได้ (`disabled={false}` ทับค่าของกลุ่ม — PAY-16 #541)
  ให้ render component ของจริงแล้วตรวจ `aria-*`
- Next 16 ส่ง server action ทีละตัวตามคิว — e2e ที่จำลอง race ระหว่าง action สองตัว (เช่น poll กับ placeOrder) ต้องจำลองลำดับคิวที่เกิดได้จริง
  (PAY-17 #540) และ route mock ที่ส่ง server action ต่อไป backend ยังมีผลข้างเคียงจริง (เช่น `authorizePaymentSession` เปลี่ยน session เป็น
  canceled ก่อน throw — PAY-16 #541) ถ้าไม่ต้องการให้ตอบจาก browser แทน
- Medusa 2.22.1–2.23.1: `refundPaymentsStep` กลืน error ของ provider (log อย่างเดียว — ข้อความ log ตั้งแต่ 2.22.7 คือ "…trying to refund payment…")
  — คืนเงินล้มจะเงียบ (ADR-029: job `refund-failure-scan` + webhook `refund.failed`); แจ้ง ops ผ่าน `sendOpsAlert` เท่านั้น
  (ตั้งแต่ 2.22.7 Notification module retry แถว `failure` ของ `idempotency_key` เดิมด้วย id เดิม — OPS-45 ถอด soft-delete แล้ว; key ของ alert ต้องผูกกับเหตุการณ์)
- promotion rule ที่อ้าง attribute ที่ flow นั้นไม่ส่งใน context: ตั้งแต่ 2.23.1 **ไม่ตัด** rule operator `ne` (ถือว่าผ่าน) ต่างจาก ≤ 2.23.0 ที่ตัดทุก operator
  → rule ที่ต้อง "ไม่ผ่านเมื่อไม่มี context" ใช้ `eq` (ADR-009 ภาคผนวก: `exclusivity.code_applied eq "false"`, OPS-47 #688); ตอน bump Medusa
  ให้ไล่ flow ที่คำนวณ promotion นอก cart (draft order, order edit/exchange/claim) เทียบ baseline เวอร์ชันเดิมด้วย integration
- คืนเงิน PromptPay ของ Stripe เป็น async (`requires_action` — Stripe อีเมลลูกค้าขอเลขบัญชี) และ Medusa นับ refunded ทันที; บัญชี Stripe test
  ส่งอีเมลได้เฉพาะอีเมลบัญชี → e2e ที่คืนเงินพร้อมเพย์จริงใช้อีเมลลูกค้าจาก secret `E2E_PROMPTPAY_REFUND_EMAIL` (repo public — ห้ามอีเมลนี้
  ลงโค้ด/log/evidence, ปิด trace ของ spec นั้น และเปิดดู PNG ก่อน commit)
- ข้อความของ `expect(x, msg)` และ title ของ step เป็นชื่อ step ใน Playwright HTML report ที่สร้างทุก run แม้ test ผ่าน/trace ปิด (และอัปโหลดเมื่อสแกนผ่าน) → ห้ามใส่ body ของ response,
  อีเมลลูกค้าจาก secret หรือรหัส (ใส่ได้เฉพาะเมื่อ assertion ล้ม); admin login ใน e2e ใช้ `loginAdmin`/`adminHeaders` (cookie ผ่าน Node `fetch` — ADR-040) ห้าม `fill` รหัส;
  spec ที่เปิด `trace: "on"` ต้องไม่ดึงข้อมูลลูกค้า (เช่น abort admin API ที่ไม่ใช้) — รอบ 55 SEC-2 scanner เจอทั้งสองแบบ (กฎ 30d4 spec 07)
- งานย้าย/เปลี่ยน class ของ UI (เช่น SFUI): ค่าที่ต้องคงคือ **computed style ที่ browser render จริงบน develop** (font-size, line-height,
  font-weight, padding, สีพื้น, radius, ความสูงปุ่ม ฯลฯ) ไม่ใช่ค่าที่อ่านจากชื่อ class — ชื่อหลอกได้เพราะลำดับใน CSS/`@layer`, `clsx` ที่ไม่ merge
  และ `cn`/tailwind-merge ที่ตัด class (เคยพลาด: Heading `text-3xl-regular` จริง 24px ไม่ใช่ 32px, `Container` พื้นขาวทับ `bg-gray-50`, ปุ่ม `large`
  48px → 40px ทำคลิกตก iframe Stripe) → วัดด้วย `getComputedStyle` บน build ของ develop/commit ฐาน (หรือ compile CSS ของ develop) แล้ว assert ใน e2e
  (ตั้งแต่ ADR-034 รอบ 50: ปุ่มทุกตัวรวมปุ่มจ่ายเงินใช้ size default ของ shadcn 36px โดยตั้งใจ — ไม่คงความสูงเดิม แต่ต้องพิสูจน์ใน e2e ด้วย `elementFromPoint` ว่าจุดคลิกอยู่บนปุ่ม ไม่ใช่ iframe ของ Stripe)
- e2e ที่ใช้ Stripe รันในเครื่องได้: owner ตั้ง `STRIPE_TEST_API_KEY`/`STRIPE_TEST_PUBLISHABLE_KEY` ใน `~/.zshrc` → shell ของ agent ไม่เห็น
  ให้ `source ~/.zshrc` (ห้าม `cat`/พิมพ์ค่า) ส่งต่อด้วยชื่อแบบ CI (`STRIPE_API_KEY`, `NEXT_PUBLIC_STRIPE_KEY` — ดู `.github/workflows/ci.yml`)
  ก่อน start backend `export STRIPE_WEBHOOK_SECRET=$(stripe listen --print-secret)` (`medusa-config.ts` ใช้ตรวจลายเซ็น) แล้ว `stripe listen --events <ชุดเดียวกับ CI
  — `docs/ops/production.md` หัวข้อ "Stripe webhooks"> --forward-to :<backend>/hooks/payment/stripe_stripe` (ดู `ci.yml`); ไม่มี key → ระบุ spec ที่รอ CI
- pnpm 12 (ที่ pin) มีค่าเริ่มต้น `minimumReleaseAge` 1 วัน (repo ไม่ได้ตั้งเอง): dependency เวอร์ชันที่ออกไม่ถึง 24 ชม. อาจติดตั้งในเครื่องผ่าน (มี cache) แต่ CI `--frozen-lockfile`
  ล้ม → ดูเวลา publish (`npm view <pkg>@<ver> time`) แล้วรอก่อน push; ห้าม commit `minimumReleaseAgeExclude`

## Agents (`.claude/agents/`)
- `planner` — แปลงเป้าหมายเป็น/อัปเดต spec + task list + ADR ไม่เขียนโค้ด
- `builder` — รับ task เพียงหนึ่งเดียว, TDD, worktree ของตัวเอง, เปิด PR
- `qa` — รัน e2e, เก็บ screenshot/trace, บันทึก evidence
- `reviewer` — review อย่างอิสระเทียบกับ spec; ไม่เคยเห็น context ของการ build
session หลักทำเพียงวางแผน, มอบหมายงาน และรวมผลลัพธ์ ไม่ถือโค้ดไว้ใน context

## ความจำของโปรเจกต์อยู่ที่ไหน
- `docs/spec/*.md` — สิ่งที่ต้องสร้างและ acceptance criteria (source of truth)
- `docs/decisions/ADR-*.md` — เหตุผล; ห้ามขัดแย้งกับ ADR ที่ยอมรับแล้วโดยไม่บอก
- `docs/ROADMAP.md` — ลำดับ milestone และสถานะ
- PR ที่เปิดอยู่ — งานที่กำลังดำเนินการ
session ใหม่อ่านสี่สิ่งนี้แล้วทำงานต่อได้โดยไม่ต้องมีประวัติแชท

## Definition of Done (ต่อ task)
- [ ] เขียน test ก่อนและผ่านทั้งหมด (unit + integration ตามที่เกี่ยวข้อง)
- [ ] lint/typecheck ผ่านไม่มี error
- [ ] ติ๊ก acceptance criteria ใน spec ครบ
- [ ] บันทึก evidence ไว้ภายใต้ `docs/evidence/<feature>/`
- [ ] เปิด PR ไปยัง `develop` พร้อมกรอก template ครบ
- [ ] reviewer อนุมัติแล้ว
