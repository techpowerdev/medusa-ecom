# Production config ของ backend (OPS-2)

อ้างอิง: `docs/spec/07-scaling-ops.md` (deliverable 2, 3) — ทุกอย่างเป็น module/provider ทางการที่มากับ
`@medusajs/medusa` 2.22.1 ไม่มี dependency ใหม่ โค้ดอยู่ที่ `apps/backend/src/lib/infra-modules.ts`

## Redis modules
เปิดเมื่อ `NODE_ENV=production` **และ** ตั้ง `REDIS_URL` (backend image ตั้ง `NODE_ENV=production` ให้แล้ว)

| ความสามารถ | module ของ Medusa | option |
|---|---|---|
| Event bus (BullMQ) | `@medusajs/medusa/event-bus-redis` | `redisUrl` |
| Workflow engine | `@medusajs/medusa/workflow-engine-redis` | `redis.redisUrl` |
| Cache | `@medusajs/medusa/caching` + provider `@medusajs/medusa/caching-redis` | `redisUrl` |
| Locking | `@medusajs/medusa/locking` + provider `@medusajs/medusa/locking-redis` (default) | `redisUrl` |
| Session store | `projectConfig.redisUrl` | — |

- Redis ที่ใช้ TLS ต้องใช้ `rediss://` ใน `REDIS_URL` (ทุก module ข้างบนและ session store เปิด TLS จาก scheme ของ URL)
  ตั้งแต่ 2.23.x session store เป็น node-redis + `connect-redis` 11 (`createClient({ ...redisOptions, url: redisUrl })` ใน
  `@medusajs/framework` `http/express-loader.ts`) จึงใส่ `url` ใน `projectConfig.redisOptions` ไม่ได้แล้ว (ถูก `redisUrl` ทับ — เราไม่ตั้ง `redisOptions`)
  prefix ของ key ยังเป็น `sess:` เหมือน 2.22 session เดิมจึงยังใช้ได้หลังอัปเกรด

- `medusa develop` (development) และ jest/medusa-test-utils (test) ใช้ module in-memory ของ Medusa เสมอ
  แม้ `.env` จะมี `REDIS_URL` — dev หลายเครื่อง/หลาย worktree จึงไม่แย่ง queue เดียวกันใน Redis
- production ที่ `MEDUSA_WORKER_MODE=server|worker` แต่ไม่มี `REDIS_URL` → config throw ตอนบูต
  (event bus in-memory ส่ง event จาก server ไป subscriber บน worker ไม่ได้)
- Cache ใช้ Caching Module (Cache Module `cache-redis` deprecated ตั้งแต่ v2.11) core ของ Medusa จะ cache
  ผล Query ก็ต่อเมื่อตั้ง `MEDUSA_FF_CACHING=true` (feature flag ยังเป็น WIP — ปิดไว้จนกว่าจะตัดสินใจ)
- แยก Redis ต่อหน้าที่ได้ภายหลัง (เช่น queue กับ cache) แต่ v1.0 ใช้ instance เดียว

## Pool ของ Postgres
`DATABASE_POOL_MIN` / `DATABASE_POOL_MAX` → `projectConfig.databaseDriverOptions.pool`
(ไม่ตั้ง = default ของ Medusa: min 2, max ตาม driver)
งบ connection: `(จำนวน server + worker) × DATABASE_POOL_MAX` ต้องน้อยกว่า `max_connections` ของ Postgres
(managed service มักจำกัด ~100 ต่อ instance เล็ก) — เช่น 2 server + 1 worker × 20 = 60

## ไฟล์ (S3) และ CDN
ไฟล์บน production อยู่ที่ **Cloudflare R2 สอง bucket** ผ่าน File Module provider ของเรา `r2-file` (`src/modules/r2-file/` — spec 13 กฎ 17, ADR-052 D1)
ตั้ง `S3_BUCKET` → `src/lib/infra-modules.ts` ลงทะเบียน `r2-file` เป็น provider เดียวของ File Module (ไม่ใช้ `file-s3` ของ Medusa แล้ว — R2 ไม่รองรับ object ACL)
- `access: "public"` (รูปสินค้าจาก `/admin/uploads`) → bucket public (`S3_BUCKET`) URL = `S3_FILE_URL` + key, `Cache-Control: public, max-age=31536000` + ulid ท้าย key (ไฟล์ใหม่ = URL ใหม่ ไม่ต้อง invalidate)
- private/ไม่ระบุ (เอกสาร KYC, export/import CSV ของ core) → bucket private (`KYC_S3_BUCKET`) key ขึ้นต้น `private/`, `Cache-Control: private, no-store`,
  **ไม่มี URL สาธารณะ** — ดาวน์โหลดด้วย presigned GET อายุสั้น (1 ชม.); เอกสาร KYC อ่านผ่าน route ของแอดมินที่ authenticate แล้วเท่านั้น

| env (backend server + worker) | ค่า prod |
|---|---|
| `S3_BUCKET` | ชื่อ bucket public (รูปสินค้า) — production ไม่ตั้ง → `check:go-live` FAIL |
| `S3_FILE_URL` | `https://<custom domain ของ bucket public>` (เช่น `https://assets.example.com`) ไม่มี `/` ท้าย |
| `S3_ENDPOINT` | `https://<account_id>.r2.cloudflarestorage.com` (S3 API ของบัญชี R2) |
| `S3_REGION` | `auto` |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | credential ของ R2 API token (หัวข้อ "token ของ R2") |
| `KYC_S3_BUCKET` | ชื่อ bucket private — ตั้ง `S3_BUCKET` แต่ไม่ตั้ง (หรือตั้งเป็นชื่อเดียวกับ `S3_BUCKET`) → บูตไม่ขึ้นทุก env (`checkBootEnv`) |
| `KYC_S3_ACCESS_KEY_ID` / `KYC_S3_SECRET_ACCESS_KEY` | ไม่บังคับ — ว่าง = ใช้ credential ของ `S3_*` (token เดียวสองสิทธิ์); ตั้ง = token แยกของ bucket private |

ค่าทั้งหมดมาจาก secret manager (`docker-compose.prod.yml` ส่ง `S3_*` + `KYC_S3_*` ให้ migrate/server/worker) ห้ามลง repo/ticket

### สร้าง bucket บน R2
1. Cloudflare dashboard → R2 → Create bucket สองตัว (location เดียวกัน): bucket public (เช่น `shop-assets`) และ bucket private (เช่น `shop-private`)
2. bucket public: Settings → Custom Domains → เชื่อม custom domain (เช่น `assets.example.com`) แล้วตั้ง `S3_FILE_URL` เป็นโดเมนนั้น — Cloudflare เป็น CDN ให้เอง
   (ไม่ใช้ r2.dev ใน prod — r2.dev มี rate limit และไม่ผ่าน cache ของ Cloudflare)
3. bucket private (`KYC_S3_BUCKET`): **ห้ามเปิด public access ทุกรูปแบบ** — ห้ามเปิด r2.dev (Public Development URL ต้องเป็น Disabled), ห้ามเชื่อม custom domain และห้ามเปิด public access ของ bucket; เข้าถึงได้ด้วย S3 API ที่มีลายเซ็นเท่านั้น
4. ตั้ง CORS ของ bucket private (หัวข้อถัดไป) — bucket public ไม่ต้องตั้ง CORS (browser โหลดรูปด้วย `<img>`)

### CORS ของ bucket private
import CSV ของ dashboard (`/admin/products/import`) ขอ presigned URL จาก `/admin/uploads/presigned-urls` แล้ว **browser ของแอดมิน `PUT` ไฟล์ตรงไปที่ R2**
(ไม่มี access → ไป bucket private) → bucket private ต้องตั้ง CORS ให้ origin ของ admin (= โดเมนของ backend ที่เสิร์ฟ `/app`) `PUT` ได้ ไม่งั้น import สินค้าใน prod ล้มด้วย CORS
R2 → bucket private → Settings → CORS Policy:
```json
[
  {
    "AllowedOrigins": ["https://api.example.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```
แทน `https://api.example.com` ด้วยโดเมนจริงของ backend/admin (ไม่มี `/` ท้าย, ห้ามใช้ `*`) — ไม่เปิด `GET` (ดาวน์โหลด export ใช้ presigned GET แบบเปิดลิงก์ ไม่ผ่าน CORS)
และไม่เปิด origin ของ storefront (affiliate อัปเอกสารผ่าน server action → backend ไม่อัปตรงจาก browser — ADR-052 D2)

### token ของ R2
R2 → Manage R2 API Tokens → Create API token สิทธิ์ **Object Read & Write** และจำกัดเฉพาะ bucket (Apply to specific buckets only) — ห้ามใช้ token ระดับบัญชี (Admin Read & Write)
เลือกได้สองทาง (ADR-052 D1):
- **token เดียว**สองสิทธิ์: จำกัดเฉพาะ bucket public + bucket private → ตั้งแค่ `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY` (ไม่ตั้ง `KYC_S3_*` ของ credential)
- token **แยก**: token แรกจำกัดเฉพาะ bucket public → `S3_*`; token ที่สองจำกัดเฉพาะ bucket private → `KYC_S3_ACCESS_KEY_ID`/`KYC_S3_SECRET_ACCESS_KEY` (หลุดหนึ่งตัวไม่เห็นอีก bucket)

### dev/CI และ image production
- ไม่ตั้ง `S3_BUCKET` (dev/CI) → `@medusajs/medusa/file-local`: รูป public อยู่ `static/`, ไฟล์ private อยู่ `private-uploads/` ของ backend (นอก `static`, อยู่ใน `.gitignore`)
- dev: ลิงก์ดาวน์โหลด export CSV ในหน้า admin ได้ 404 (file-local ให้ URL `http://localhost:9000/static/private-…` แต่ไฟล์อยู่ `apps/backend/private-uploads/` — กฎ 17f) → เปิดไฟล์ชื่อเดียวกับท้าย URL จาก `apps/backend/private-uploads/` ตรง ๆ; prod ใช้ presigned GET ของ R2 จึงไม่เกิด
- image production รันด้วย `USER node` และ `/app` เป็นของ root → `file-local` สร้างโฟลเดอร์ `static`/`private-uploads` ไม่ได้ (อัปโหลดล้ม) — production ต้องตั้ง `S3_BUCKET` + `KYC_S3_BUCKET` เสมอ (`check:go-live` FAIL เมื่อไม่ตั้ง `S3_BUCKET`)
  และ `file-local` เก็บไฟล์ใน container ใช้กับหลาย replica ไม่ได้อยู่แล้ว

## Reverse proxy และ Cloudflare (spec 13)
### เพดาน body (ADR-052 D2)
Medusa parse body ของ route อัปโหลดเอกสาร (รับ 14 MB) **ก่อน** authenticate → กันที่ reverse proxy/load balancer หน้า server ไม่ให้ request ที่ไม่ใช่ path นี้ส่ง body ใหญ่:
- หน้า backend: เพดาน 1 MB ทุก path ยกเว้น `/affiliate/me/payee/documents/*` (14 MB = ไฟล์ 10 MB หลัง base64 + เผื่อ) และ `POST /admin/uploads` **path ตรงตัว** (10 MB — อัปรูปสินค้าของแอดมิน:
  Medusa authorize ก่อนแล้ว multer อ่าน multipart ลง memory; ADR-052 ภาคผนวก 2026-12-20) — `/admin/uploads/presigned-urls` (JSON เล็ก) และ path ย่อยอื่นของ `/admin/uploads/` ยังเพดาน 1 MB
  ตัวอย่าง nginx (`location =` = ตรงตัว ไม่รวม path ย่อย; Cloudflare plan Free/Pro รับ body ได้ 100 MB จึงไม่ต้องตั้งเพิ่ม):
  ```nginx
  server {
    client_max_body_size 1m;
    location / { proxy_pass http://medusa_server; }
    location /affiliate/me/payee/documents/ { client_max_body_size 14m; proxy_pass http://medusa_server; }
    location = /admin/uploads { client_max_body_size 10m; proxy_pass http://medusa_server; }
  }
  ```
- หน้า storefront: เพดาน 1 MB ทุก path ยกเว้นหน้าที่อัปเอกสารผ่าน server action **path ตรงตัว** (11 MB = `serverActions.bodySizeLimit` ของ `next.config`): หน้าสมัคร `/<countryCode>/affiliate/register`, หน้าสมัครด้วย LINE `/<countryCode>/affiliate/line/complete` (ทั้งสองอัปหลังสมัครสำเร็จ — มี JS เท่านั้น) และหน้าโปรไฟล์ `/<countryCode>/affiliate/profile` (ฟอร์มละไฟล์ ทั้งแบบมี JS และไม่มี JS) ของ portal (KYC-N3 — ADR-052 ภาคผนวก 2026-12-21; ขาดข้อยกเว้น = อัปเอกสารได้ 413 จาก proxy ทุกคน)
  - server action ของ Next 16 **ไม่มี path แยก**: มี JS → `fetch` POST ไปที่ URL ของหน้าที่เปิดอยู่พร้อม header `Next-Action`; ไม่มี JS → `<form>` ที่ React render ไม่มี attribute `action` จึง POST ไปที่ URL เดิม
    → ยกเว้นได้เฉพาะ path ของหน้า (query string เช่น `?return_to=` ไม่มีผลกับ `location` ของ nginx)
  - body = `multipart/form-data` ไฟล์ดิบหนึ่งไฟล์ ≤ 10,485,760 ไบต์ (มี JS ตรวจขนาดก่อนส่ง) + field ของ action (`kind`, id ของ action, state) ไม่กี่ร้อยไบต์ — **ไม่ใช่ base64**;
    server ของ storefront แปลงเป็น base64 (~14 MB) แล้วส่งต่อไป `/affiliate/me/payee/documents/<kind>` ของ backend (ข้อยกเว้น 14 MB ข้างบน เมื่อ `MEDUSA_BACKEND_URL` ผ่าน proxy นี้)
  - ไม่เปิด `/<countryCode>/affiliate/*` ทั้งหมดหรือทั้ง storefront: เพดาน 11 MB ของ `next.config` มีผลกับทุก action จึงให้ proxy เป็นด่านที่จำกัดหน้าอื่น — เพิ่มหน้าที่อัปเอกสารใหม่ต้องเพิ่มใน regex นี้ด้วย (static test อ่านรายการหน้าจากโค้ด)
  - ตัวอย่าง nginx ของ storefront (`~` = regex สนตัวพิมพ์ — `[A-Za-z]{2}` เพราะ middleware รับ countryCode ตัวใหญ่ได้ ส่วนที่เหลือต้องตรงตัวพิมพ์ (`/th/affiliate/PROFILE` ไม่ได้ข้อยกเว้น); `^…$` = ตรงตัว ไม่รวม path ย่อย):
  ```nginx
  server {
    client_max_body_size 1m;
    location / { proxy_pass http://storefront_server; }
    location ~ ^/[A-Za-z]{2}/affiliate/(register|profile|line/complete)$ { client_max_body_size 11m; proxy_pass http://storefront_server; }
  }
  ```
- เพดานจริงของไฟล์ตัดสินที่ backend (10,485,760 ไบต์หลัง decode); proxy ที่ตัด body ตอบ 413 ก่อนถึงแอป

### cache ของ `/_next/static` (ADR-053)
- **ห้าม CDN/reverse proxy ทับ `Cache-Control` ของ `/_next/static/*`** — Next ตั้ง `public, max-age=31536000, immutable` ให้ chunk ที่มี content hash (รวม chunk ข้อมูลที่อยู่ ~117 KB gzip) จึงดาวน์โหลดครั้งเดียวต่อเวอร์ชัน; Cloudflare ใช้ Browser Cache TTL = Respect Existing Headers และห้ามมี Cache Rule/`add_header`/`expires` ที่ตั้ง TTL ของ path นี้เอง
- CDN หน้า storefront เคารพ `Cache-Control` ที่ Next.js ส่ง (ISR/`revalidateTag` ตามค่าเริ่มต้นของ starter) ห้าม cache path ที่มี cookie ของ customer (`/account`, `/cart`, `/checkout`) และ portal (`/affiliate`)
- storefront ตั้ง `images.unoptimized: true` อยู่แล้ว จึงโหลดรูปจากโดเมน CDN ได้โดยไม่ต้องเพิ่ม `remotePatterns`

### Cloudflare Proxied และ `CF-Connecting-IP` (spec 13 กฎ 16)
- storefront production อยู่หลัง Cloudflare แบบ Proxied (เมฆสีส้ม) — `terms_ip` ของการยอมรับข้อตกลง affiliate อ่านจาก header `CF-Connecting-IP` เท่านั้น (ไม่ใช้ `x-forwarded-for`)
- Cloudflare ตั้ง `CF-Connecting-IP` ทับค่าที่ client ส่ง **เฉพาะ request ที่ผ่าน Cloudflare** → origin ของ storefront ต้องรับ request ผ่าน Cloudflare เท่านั้น ไม่งั้นยิงตรงที่ IP ของ origin แล้วปลอม header ได้ — เลือกทางใดทางหนึ่ง:
  1. Cloudflare Tunnel (named tunnel ผ่าน `cloudflared`) — origin ไม่เปิด port 80/443 สู่ internet เลย (แนะนำ)
  2. firewall ของ origin allowlist เฉพาะช่วง IP ของ Cloudflare (<https://www.cloudflare.com/ips/>) บน port 80/443 และอัปเดตเมื่อ Cloudflare ประกาศช่วงใหม่
  - ทางเสริม (ไม่บังคับ): เปิด Authenticated Origin Pulls (mTLS) ให้ origin รับเฉพาะ TLS ที่มี client certificate ของ Cloudflare
- `terms_ip` เป็นหลักฐานประกอบ ไม่ใช้ตัดสินสิทธิ์ (ผู้เรียก API ตรงด้วย token ของตัวเองใส่ค่าใน body เองได้)

## Redis ของ event bus ขาด (OPS-8, ADR-012)
smoke test: `tools/ops/smoke-redis-outage.sh` (AC-5 ของ spec 07) — บูต compose prod แบบแยก project, `docker pause`
Redis 30 วินาทีแล้ว unpause จากนั้นตรวจว่า event ที่ server emit หลัง unpause ถูก subscriber บน worker ประมวลผลภายใน
60 วินาที (หรือ worker จบ process แล้วถูก restart แล้วประมวลผลได้) — ถ้า worker ค้างทั้งที่ `/health` ตอบ 200 script จะ fail
```bash
tools/ops/smoke-redis-outage.sh                                  # postgres/redis ภายใน project (default ops8test)
SMOKE_PROJECT=medusa-ops8 SMOKE_DATABASE_URL="postgres://medusa:medusa@host.docker.internal:5432/medusa_ops8?sslmode=disable" \
  tools/ops/smoke-redis-outage.sh                                # ใช้ DB ที่สร้างไว้แล้วบน postgres ของ dev แทน
```
- `SMOKE_DATABASE_URL` ต้องชี้ไป DB ที่สร้างไว้สำหรับ smoke โดยเฉพาะ (เช่น `medusa_ops8`) **ห้ามชี้ไป DB `medusa` ของ dev**
  (script รัน migration และสร้าง admin/product ลงไป) และ `host.docker.internal` ใช้ได้เฉพาะ Docker Desktop
  (Linux/CI ต้องใช้ IP ของ host หรือไม่ตั้งตัวแปรนี้)
- `SMOKE_PROJECT` ห้ามขึ้นต้นด้วย `medusa-ecom` (script ปฏิเสธ) เพราะ cleanup รัน `down -v` ซึ่งจะลบ volume ของ dev
- `KEEP_UP=1` เก็บ container ไว้ดูหลังรัน; รันซ้ำบน container เดิมได้เพราะ script นับ log เป็นส่วนต่าง
  เก็บกวาดเองด้วย `docker compose -p <project> -f docker-compose.prod.yml down -v` (ทั้ง `smoke-redis-outage.sh` และ `smoke-worker-mode.sh`)
ผลบน Medusa 2.23.1 / bullmq 6.7.6 / ioredis 6.1.0 (OPS-47; เดิมตรวจบน 2.22.1 / bullmq 5.13.0): ผ่านโดยไม่ต้องตั้ง `redisOptions`/`workerOptions` เพิ่ม — Redis ที่ถูก pause ยังรับ TCP
handshake (kernel ตอบแทน) คำสั่งจึงแค่ค้างแล้วทำงานต่อหลัง unpause ไม่เกิด `ETIMEDOUT`
(ผลทดลองทั้งหมด: `docs/evidence/ops/OPS-8-tests.txt`)

**ความเสี่ยงที่เหลือ** (ทำซ้ำในเครื่องไม่ได้ เคยเห็นครั้งเดียวตอนเครื่องโหลดหนัก — PR #27): ถ้า connection แรกของ BullMQ worker
ของ event bus ต่อ Redis ไม่สำเร็จตอนบูต (เช่น event loop ค้างเกิน connectTimeout 10 วินาที → `ETIMEDOUT`) worker จะหยุดถาวร
พร้อม log `Error running event bus worker: Connection is closed.` ขณะที่ `GET /health` ยังตอบ 200 → orchestrator ไม่ restart ให้
และ event (order placed, payment captured ฯลฯ) ค้างใน queue
- ต้องตั้ง **alert จาก log `Error running event bus worker`** บน process worker — กฎอยู่ในหัวข้อ "Alerts" (OPS-3)
- เมื่อ alert ดังให้ restart worker (orchestrator/on-call) — job ที่ค้างอยู่ใน Redis จะถูกประมวลผลหลัง restart
- เราไม่แตะ internal ของ module event bus ของ Medusa และไม่เพิ่ม health route (ADR-012 ข้อ 3–4)

## Alerts
log ของ backend เป็น JSON บรรทัดละหนึ่ง object (`NODE_ENV` ที่ไม่ใช่ development) ผ่าน logger ใน `apps/backend/src/lib/json-logger.ts`
(OPS-3, spec 07 AC-18) — format เดียวกับ logger ของ Medusa (`level`, `message`, `timestamp`, `stack` เมื่อมี error) และเพิ่ม field
`worker_mode` (`server` / `worker` / `shared`) จาก env `MEDUSA_WORKER_MODE` ของ container นั้น — ยกเว้นคำสั่ง `medusa db:*` (service `migrate` ของ compose prod
รวม process ลูกที่ Medusa fork) ได้ `worker_mode: "migrate"` เสมอ (OPS-31: `medusa db:migrate` ตั้ง `MEDUSA_WORKER_MODE=server` เองก่อนโหลด config) `LOG_LEVEL`/`LOG_FILE` ใช้ได้ตามเดิม
access log ของ HTTP (`request_id`, `status`, `duration` — จาก header `x-request-id` หรือ uuid ที่ Medusa สร้าง) Medusa เขียนเองโดยไม่ผ่าน
logger นี้ จึงไม่มี `worker_mode` (มีเฉพาะบน server อยู่แล้ว)
access log ออกที่ระดับ `http` → ต้องใช้ `LOG_LEVEL=http` (ค่าเริ่มต้นของ `docker-compose.prod.yml` ตั้งแต่ OPS-30) หรือละเอียดกว่า (`debug`);
ตั้ง `LOG_LEVEL=info` (หรือ `warn`/`error`) จะไม่มี access log เลย (OPS-M-06)
Medusa ไม่เขียน access log ของ `/health` ทุกระดับ (healthcheck ของ compose/load balancer จึงไม่ท่วม log) — ทดสอบว่ามี access log ด้วย route อื่น
เช่น `GET /admin/users/me` ไม่มี token (ได้ 401; CI ตรวจใน job `docker-worker-mode`)

| alert | เงื่อนไข (ตั้งใน log shipper / log platform ที่ใช้) | ระดับ | ขั้นตอนตอบสนอง |
|---|---|---|---|
| event bus worker หยุด (ADR-012 ภาคผนวก) | `worker_mode == "worker"` และ `level == "error"` และ `message` มีสตริง `Error running event bus worker` — แจ้งทันทีตั้งแต่บรรทัดแรก | critical | restart worker (container/process `MEDUSA_WORKER_MODE=worker`) แล้วตรวจตามด้านล่าง |

ขั้นตอนเมื่อ alert event bus worker ดัง:
1. restart worker — `GET /health` ยังตอบ 200 orchestrator จึงไม่ restart ให้เอง (ADR-012) เช่น
   `docker compose -f docker-compose.prod.yml restart worker`
2. ตรวจ log ของ worker หลัง restart ว่าไม่มี `Error running event bus worker` ซ้ำ และ Redis ตอบ (`redis-cli -u $REDIS_URL ping`)
3. job ที่ค้างใน Redis ถูกประมวลผลหลัง restart — ตรวจผลปลายทาง เช่น order ล่าสุดได้อีเมล/e-voucher
4. ถ้าเกิดซ้ำ: บันทึก log จริงแล้วเปิด ADR-012 พิจารณาทางเลือก B ใหม่ (ภาคผนวก "ผลที่ตามมาเพิ่ม")

## Prod guards (OPS-7, ADR-010)
backend ที่ `NODE_ENV=production` (image ตั้งให้แล้ว และ `medusa start` ตั้งเป็นค่า default) **บูตไม่ขึ้น** เมื่อ:
- ขาด `RESEND_API_KEY` หรือ `RESEND_FROM_EMAIL` (ไม่งั้นอีเมลลูกค้าตกไปที่ provider `local` แบบเงียบ ๆ) — ยกเว้นตั้ง `ALLOW_TEST_PROVIDERS=true`
- `EVOUCHER_ENCRYPTION_KEY` ว่างหรือไม่ใช่ 64 hex (กุญแจเข้ารหัส code/PIN ของ e-voucher, `openssl rand -hex 32`, OPS-21) — `ALLOW_TEST_PROVIDERS=true` ไม่ปิด guard นี้
- ขาด `AFFILIATE_TOKEN_SECRET` (secret ของ cookie `aff`, spec 05 กฎ 22)
- `STOREFRONT_URL` ไม่ใช่ URL `http(s)://` ที่ parse ได้ (ลิงก์ชำระเงินในอีเมล group buy ของ GB-4)
- ตั้ง `LINE_API_BASE_URL` (verify จำลองของ LINE, spec 11 กฎ 5) — ยกเว้นตั้ง `ALLOW_TEST_PROVIDERS=true`; staging/prod ที่ใช้ LINE จริงห้ามตั้งเลย (หัวข้อ "LINE Login (spec 11, ADR-048)")
- ตั้ง `XENDIT_API_BASE_URL` (Xendit จำลอง, spec 12 กฎ 20) — ยกเว้นตั้ง `ALLOW_TEST_PROVIDERS=true`; staging/prod ที่ใช้ Xendit จริงห้ามตั้งเลย (หัวข้อ "Xendit payout")
- ตั้ง `XENDIT_SECRET_KEY` แต่ขาด `XENDIT_WEBHOOK_TOKEN` (ทุก `NODE_ENV` — webhook `/hooks/xendit/payout` ยืนยันตัวตนไม่ได้)

นอก production `AFFILIATE_TOKEN_SECRET` และ `STOREFRONT_URL` ที่ว่างจะ log warning ครั้งเดียวตอนบูต (ไม่ log ต่อ request)
production ที่ไม่ตั้ง `EVOUCHER_ADMIN_EMAIL` หรือ `OPS_ALERT_EMAIL` ยังบูตได้ แต่ log warning ตัวละครั้งตอนบูต และอีเมลแจ้งเตือนถูกข้าม (spec 02 กฎข้อ 9, ADR-015)
seed (`pnpm --filter backend seed`) ใน production เปิดเฉพาะ `pp_stripe_stripe` และ `pp_stripe-promptpay_stripe` ให้ region Thailand
(ไม่เปิด `pp_system_default` = manual payment ที่สั่งซื้อได้โดยไม่จ่ายเงินจริง)

`ALLOW_TEST_PROVIDERS=true` ปิด guard ของ provider ทดสอบ (อีเมล + seed) — ใช้กับ CI/smoke/staging เท่านั้น **ห้ามตั้งใน prod**
(job `storefront-e2e-shard` (e2e แบ่ง shard — OPS-42) และ `docker-worker-mode` ใน `ci.yml` ตั้งไว้เพราะรันโหมด production โดยไม่มี Resend key และ e2e ใช้ manual payment)
ค่าอื่นนอกจาก `true` ไม่ปิด guard; ไม่ปิด guard ของ `AFFILIATE_TOKEN_SECRET`/`STOREFRONT_URL`/`EVOUCHER_ENCRYPTION_KEY`
backend ที่บูตใน production พร้อม `ALLOW_TEST_PROVIDERS=true` จะ log warn หนึ่งครั้งตอนบูต (`[medusa-config] ALLOW_TEST_PROVIDERS=true in production ...`, OPS-13)

## Stripe webhooks
สร้าง webhook endpoint ใน Stripe Dashboard **ตัวเดียว** ต่อ environment: `https://<backend>/hooks/payment/stripe_stripe`
รับ event ของทั้งบัตร (`pp_stripe_stripe`) และ PromptPay (`pp_stripe-promptpay_stripe`) แล้วตั้ง `STRIPE_WEBHOOK_SECRET` = signing secret ของ endpoint นี้ (ADR-023)
**ห้าม**ลงทะเบียน `/hooks/payment/stripe-promptpay_stripe` แม้ตาราง provider ใน Medusa docs จะแสดง URL ต่อ provider — เหตุผล: Stripe ออก signing secret
คนละค่าต่อ endpoint แต่ `@medusajs/payment-stripe` ทุก provider ตรวจ signature ด้วย `STRIPE_WEBHOOK_SECRET` ค่าเดียว endpoint ที่สองจึงตรวจ signature ไม่ผ่านทุก event
(error ใน log × retry ของ event bus) ส่วน Stripe กรอง event ตาม payment method ไม่ได้อยู่แล้ว และ Medusa ประมวลผล event ด้วย `metadata.session_id`
ไม่ดู provider ของ path — event PromptPay ที่เข้า `stripe_stripe` จึง authorize/capture ผ่าน provider PromptPay ตามเดิม (กันด้วย integration test
`stripe-webhook.spec.ts`, PAY-7 — ต้องผ่านทุกครั้งที่ bump `@medusajs/*`)
endpoint สมัคร event ตามรายการด้านล่าง = event ที่ `getWebhookActionAndData` ของ `@medusajs/payment-stripe` 2.22.1 จัดการ
(event อื่นได้ `not_supported` — สมัครเกินไม่พังแต่เปลือง request) ทุก event ต้องมี `metadata.session_id` ที่ Medusa ใส่ตอนสร้าง PaymentIntent
ไม่งั้นถูกนับเป็น `not_supported` — ยกเว้น `refund.*` สองรายการท้ายที่ subscriber `stripe-refund-webhook` ของเราจัดการแทน (ADR-029 ข)
- `payment_intent.created` — pending (หรือ pending authorization เมื่อเป็น async payment method)
- `payment_intent.processing` — เหมือน `created`
- `payment_intent.requires_action` — requires more (เช่น รอสแกน QR PromptPay / 3DS)
- `payment_intent.partially_funded` — requires more
- `payment_intent.amount_capturable_updated` — authorized
- `payment_intent.succeeded` — successful (complete cart / capture)
- `payment_intent.payment_failed` — failed
- `payment_intent.canceled` — canceled
- `refund.updated` — Medusa คืน `not_supported` (refund ไม่มี `metadata.session_id`) — subscriber `stripe-refund-webhook` ของเราอ่าน body ที่ provider ตรวจ signature แล้ว:
  status `failed`/`canceled` → alert `STRIPE_REFUND_FAILED` (PAY-21, ADR-029 ข)
- `refund.failed` — เหมือน `refund.updated` (refund ที่ Stripe รับแล้วล้มภายหลัง; ทั้งสอง event ของ refund เดียวกัน = อีเมลเดียว)

รายการนี้ต้องเท่ากับ `events=` ของขั้น `stripe listen` ใน `.github/workflows/ci.yml` (ตรวจใน job `lint-typecheck` ด้วย
`tools/ci/check-stripe-events.sh`, OPS-10) — bump `@medusajs/*` ให้ตรวจ `getWebhookActionAndData` ใหม่แล้วแก้ทั้งสองที่

## Storefront build args
`NEXT_PUBLIC_*` ถูกฝังลง bundle ตอน `next build` (ภายใน `docker build`) → ส่งเป็น `--build-arg` (compose: `build.args` ของ service `storefront` อ่านจาก env ของ shell)
และ**เปลี่ยนค่าต้อง build image storefront ใหม่** (ตั้ง env ตอนรัน container ไม่มีผล) — ไม่มีตัวใดเป็น secret

| build arg | ค่า prod | ผลถ้าไม่ตั้ง/ผิด |
|---|---|---|
| `NEXT_PUBLIC_BASE_URL` | โดเมนจริงของหน้าร้านแบบ `https://` (เช่น `https://shop.example.com` ไม่มี `/` ท้าย) | ลิงก์แนะนำในหน้า Profile ของ affiliate (`/th/affiliate/profile`), `metadataBase`, canonical, JSON-LD, `robots.txt`, `sitemap.xml` ใช้ค่านี้ — **ไม่ตั้งหรือไม่ขึ้นต้นด้วย `http://`/`https://` → `docker build` ล้ม** (AF-28; compose ไม่มีค่าเริ่มต้นแล้ว) |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | URL ของ API ที่ทั้ง container และ browser เข้าถึงได้ (โดเมนจริงของ API แบบ `https://`) | ค่าเริ่มต้น `http://localhost:9000` → SSR/browser เรียก API ไม่ถึง หน้าร้านโหลด region ไม่ได้ |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | publishable key จาก admin (Settings → Publishable API Keys) | ว่าง → `check-env-variables.js` ทำให้ build ล้ม; key ผิด → store API ตอบ 400 |
| `NEXT_PUBLIC_DEFAULT_REGION` | `th` | ค่าเริ่มต้น `dk` (ร้านไม่มี region นี้) → middleware และ URL หลักของ SEO ใช้ country แรกที่ API คืนแทน — ร้านเพิ่ม region เมื่อไรอาจเปลี่ยน country เริ่มต้นเอง |
| `NEXT_PUBLIC_STRIPE_KEY` | publishable key **live** (`pk_live_…`) ของบัญชีเดียวกับ `STRIPE_API_KEY` | ว่าง → หน้าชำระเงินแสดง error แทนฟอร์มบัตร/พร้อมเพย์; คนละบัญชี/mode กับ backend → จ่ายเงินไม่ผ่าน |
| `NEXT_PUBLIC_LINE_LOGIN_ENABLED` | `true` เมื่อตั้งค่า LINE ครบตามหัวข้อ "LINE Login (spec 11, ADR-048)" | ไม่ตั้ง → ไม่มีปุ่ม/หน้า LINE (ล็อกอินด้วยอีเมลอย่างเดียว) |
| `NEXT_PUBLIC_LINE_LIFF_ID` | LIFF ID ของ LIFF app ตัวเดียว (endpoint `${STOREFRONT_URL}/th`) | ผิด/ว่างขณะเปิดปุ่ม → หน้า LINE แสดง error ล็อกอินด้วย LINE ไม่ได้ |

`NEXT_PUBLIC_LIFF_STUB` เป็น build arg ของ CI e2e เท่านั้น — ห้ามส่งตอน build image staging/prod (หัวข้อ "LINE Login (spec 11, ADR-048)")

## LINE Login (spec 11, ADR-048)
ลูกค้าและ affiliate ล็อกอิน/สมัครด้วย LINE ผ่าน LIFF SDK ทั้งบน browser ภายนอกและใน LINE app (ไม่มี OAuth redirect ฝั่ง server — ADR-048 D1/D7)
ไม่ตั้ง env ของ LINE = ไม่มี provider `line` และไม่มีปุ่ม/หน้า LINE (ล็อกอินด้วยอีเมลใช้ได้ตามเดิม); แอดมิน (actor `user`) ใช้ emailpass อย่างเดียวเสมอ

### LINE Developers console
owner ตั้งใน LINE Developers console ก่อนเปิด env (ค่าเหล่านี้ไม่มีในโค้ด):
- LINE Login channel: **Channel ID** → `LINE_CHANNEL_ID` ของ backend (ใช้ตรวจ `client_id` ตอน verify id_token); **Email address permission** ต้องได้รับอนุมัติ
  (ไม่มี → LINE ไม่ส่งอีเมล ผู้ใช้ทุกคนต้องกรอกอีเมลและยืนยัน OTP เอง); สถานะ channel = **Published** (Developing = ล็อกอินได้เฉพาะ tester ของ channel)
- **Linked LINE Official Account** ของ channel = OA ของร้าน (Add friend option และ `liff.getFriendship()` อ้าง OA ตัวนี้)
- LIFF app **ตัวเดียว** ใช้ร่วมร้าน + portal (D4): Endpoint URL = `${STOREFRONT_URL}/th` (เช่น `https://shop.example.com/th` — โดเมนเดียวกับ `NEXT_PUBLIC_BASE_URL`),
  Scopes = `openid` `email` `profile` (`profile` จำเป็นต่อ `liff.getFriendship()` — กฎ 15), **Add friend option = On (aggressive)** (ชวนเป็นเพื่อน OA หลังหน้าขอความยินยอม
  แต่ไม่บังคับ — D8); LIFF ID → `NEXT_PUBLIC_LINE_LIFF_ID` ของ storefront
- rich menu/ลิงก์ของ OA (deep link — LINE เปิด endpoint พร้อม `liff.state` แล้ว SDK พาไปหน้า LINE ตาม path, กฎ 12a):
  ลูกค้า `https://liff.line.me/<LIFF ID>/line`, affiliate `https://liff.line.me/<LIFF ID>/affiliate/line`
  (ต่อ path ปลายทางได้ เช่น `https://liff.line.me/<LIFF ID>/line/store` → หลังล็อกอินไป `/th/store`)

### Env
| ที่ | ชื่อ | ค่า prod |
|---|---|---|
| backend (server + worker) | `LINE_CHANNEL_ID` | Channel ID ของ LINE Login channel; ว่าง = ไม่มี provider `line` |
| backend | `JWT_SECRET` (ของเดิม) | กุญแจย่อย HMAC/เข้ารหัสของ OTP derive จากค่านี้ (กฎ 7c — ไม่มี env ใหม่); ดู "หมุน `JWT_SECRET`" |
| storefront build arg | `NEXT_PUBLIC_LINE_LOGIN_ENABLED` | `true` = แสดงปุ่ม LINE และเปิดหน้า `/th/line`, `/th/affiliate/line` |
| storefront build arg | `NEXT_PUBLIC_LINE_LIFF_ID` | LIFF ID ของ LIFF app ตัวเดียวข้างบน |

env ทดสอบเท่านั้น — **ห้ามตั้งบน staging/prod ที่ใช้ LINE จริง** (`check:go-live` ล้มเมื่อมีค่า**ใน env ของ server/worker** — script รันบน backend จึงมองไม่เห็น build arg ที่ฝังใน image storefront;
ฝั่ง image กันด้วย unit static ของ LINE-6c (`apps/storefront/e2e/line-6c-liff-loading.unit.spec.ts` — `Dockerfile`, `docker-compose.prod.yml`, `.github/workflows/*` ไม่ตั้งค่านี้) และ smoke test ข้อ 2 ที่ใช้ LINE จริง):
- `LINE_API_BASE_URL` (backend, ค่าเริ่มต้น `https://api.line.me`) — ชี้ verify ไป verify จำลองของ CI; ห้ามตั้งบน staging/prod แม้ตั้ง `ALLOW_TEST_PROVIDERS=true`
  (production ที่ตั้งโดยไม่มี flag นั้น = บูตไม่ขึ้น — กฎ 5; ตั้งบน staging ที่ใช้ LINE จริง = verify id_token จริงไม่ผ่าน ล็อกอินด้วย LINE ไม่ได้)
- `NEXT_PUBLIC_LIFF_STUB` (build arg storefront) — ใช้ LIFF จำลองแทน `@line/liff` เฉพาะ build ของ CI e2e; ห้ามตั้งบน staging/prod
  (`Dockerfile`/`docker-compose.prod.yml` ไม่ส่งค่านี้ — กฎ 12h; หลุดไป = LINE login ใช้ไม่ได้ ต้อง build image storefront ใหม่)

### หมุน `JWT_SECRET`
กุญแจ HMAC ของ OTP (`HMAC(JWT_SECRET, "line-otp-v1")`) และกุญแจเข้ารหัส OTP ใน `notification.data.code` (`HMAC(JWT_SECRET, "line-otp-enc-v1")`) derive จาก `JWT_SECRET` (กฎ 7c)
→ หมุน `JWT_SECRET` แล้ว OTP ที่ค้างอยู่ใช้ไม่ได้ทั้งหมด (confirm ได้ `LINE_EMAIL_VERIFICATION_INVALID`) และอีเมล OTP ที่ยังค้างในคิวถอดรหัสไม่ได้ — กระทบ ≤ 15 นาที (อายุ OTP)
ผู้ใช้กด "ส่งรหัสใหม่" ได้เอง (ขอซ้ำอีเมลเดิมได้หลัง 120 วิ) ไม่ต้องแก้ DB; token ของ Medusa ที่ออกด้วยค่าเดิมก็ใช้ไม่ได้เช่นกัน (ทุกคนต้องล็อกอินใหม่) — หมุนพร้อมกันทั้ง server และ worker

### อีเมลติดเพดาน OTP (`LINE_EMAIL_VERIFICATION_LIMIT`)
เพดาน (กฎ 7b) นับในกรอบ 24 ชม.: ต่อ identity อีเมลต่างกัน ≤ 3, ขอซ้ำอีเมลเดิมได้หลัง 120 วิ, ≤ 5 คำขอต่ออีเมล (`request_count`); ต่ออีเมลข้ามทุก identity ≤ 3 identity
ผู้ใช้แจ้งว่าขอรหัสไม่ได้ → ตรวจด้วย psql บน DB ของ prod (ใส่อีเมลผ่าน `\prompt` เพื่อไม่ให้อีเมลค้างใน shell history; ใช้อีเมลตัวเล็กตัดช่องว่างแบบที่ระบบ normalize):
```sql
\prompt 'อีเมล (ตัวเล็ก): ' email
SELECT auth_identity_id, requested_at, verified_at,
       provider_metadata->>'request_count' AS request_count,
       provider_metadata->>'attempts' AS attempts,
       provider_metadata->>'window_started_at' AS window_started_at
FROM auth_verification
WHERE entity_type = 'line_email' AND entity_id = :'email' AND deleted_at IS NULL
ORDER BY requested_at DESC;
```
query ข้างบนค้นด้วยอีเมล จึง**ไม่เห็นเพดาน "อีเมลต่างกัน ≤ 3 ต่อ identity"** (ผู้ใช้ที่ลองอีเมลที่ 4 ไม่มีแถวของอีเมลนั้น) → นับต่อ identity ด้วย `auth_identity_id`
(จากผลของ query แรกกับอีเมลใดก็ได้ที่ผู้ใช้เคยขอ) — ได้แค่จำนวนและเวลา ไม่แสดงอีเมล:
```sql
\prompt 'auth_identity_id: ' identity
SELECT count(DISTINCT entity_id) AS emails_24h, count(*) AS rows_24h,
       min(requested_at) AS oldest_requested_at, max(requested_at) AS latest_requested_at
FROM auth_verification
WHERE entity_type = 'line_email' AND auth_identity_id = :'identity' AND deleted_at IS NULL
  AND requested_at >= now() - interval '24 hours';
```
อ่านผล (แสดงเฉพาะ id ของ identity, จำนวนและเวลา — query ไม่ดึงคอลัมน์อีเมล): `auth_identity_id` ต่างกันที่ `requested_at` ภายใน 24 ชม. ≥ 3 = ติดเพดานต่ออีเมล; `emails_24h` = 3 แล้วผู้ใช้ขออีเมลใหม่ = ติดเพดานต่อ identity (หายเมื่อ `oldest_requested_at` ครบ 24 ชม.);
`request_count` ≥ 5 และ `window_started_at` ภายใน 24 ชม. = ติดเพดานคำขอ; `requested_at` ไม่ถึง 120 วิ = ขอถี่เกิน; `attempts` = 5 = รหัสนั้นถูกล็อก (ขอรหัสใหม่ได้ถ้ายังไม่ติดเพดาน)
ไม่คัดลอกอีเมลลง log/ticket/แชต — บันทึกเฉพาะ `auth_identity_id`, จำนวนแถว และเวลา
**กู้คืน: รอครบ 24 ชม.** นับจาก `requested_at`/`window_started_at` ที่เก่าที่สุดในกรอบ — เพดานหายเอง ไม่ต้องแก้ DB (ห้ามลบ/แก้แถว `auth_verification` เพื่อปลดเร็ว
เพราะเพดานคือสิ่งที่กันการเดา OTP ของอีเมลคนอื่น — กฎ 7b); ระหว่างรอ ผู้ใช้ที่มีบัญชีอีเมล/รหัสผ่านอยู่แล้วล็อกอินด้วยอีเมลแล้วกด "เชื่อม LINE" ที่หน้าบัญชีได้

### Smoke test กับ LINE จริง
ทำบน staging (หรือ prod ก่อนประกาศเปิดร้าน) ด้วย LINE จริง (CI ใช้ LINE จำลองทั้งหมด — Q-R60-4) ทั้งบน browser ภายนอก (desktop + มือถือ) และใน LINE app iOS/Android
ทั้งร้าน (`/th/line`) และ portal (`/th/affiliate/line`) ด้วยบัญชี LINE ทดสอบ; ห้ามแปะ id_token/OTP/อีเมลลง ticket
บางข้อทำได้หลัง task ที่ระบุใน "(ต้องมี …)" merge แล้วเท่านั้น (spec 11 ตาราง Tasks) — ก่อนนั้นข้ามและบันทึกว่ายังไม่ทดสอบ
1. ร้าน — browser ภายนอก: `/th/account` → ปุ่ม "เข้าสู่ระบบด้วย LINE" → หน้าล็อกอิน/ยินยอมของ LINE → กลับมาล็อกอินแล้ว; บัญชีใหม่ที่ LINE ไม่ส่งอีเมล → หน้า `line/complete` กรอกอีเมล →
   ได้อีเมล OTP 6 หลัก → ใส่รหัส → สร้างบัญชีและล็อกอิน; ลองรหัสผิด (`LINE_EMAIL_VERIFICATION_INVALID`) และ "ส่งรหัสใหม่"
   (ล็อกอินบัญชีที่ผูก LINE แล้วทำได้ตั้งแต่ LINE-6a; สมัคร/`line/complete`/OTP ต้องมี LINE-3c, LINE-6b)
2. ร้าน — LINE app iOS และ Android: เปิด deep link `https://liff.line.me/<LIFF ID>/line` จาก rich menu → ล็อกอินอัตโนมัติไม่ต้องกดปุ่ม;
   deep link ที่มี path (`https://liff.line.me/<LIFF ID>/line/store`) ต้องผ่าน `liff.state` แล้วไปจบที่ `/th/store` ที่ล็อกอินแล้ว
3. portal — ทำข้อ 1–2 ซ้ำด้วย `/th/affiliate/login` และ `https://liff.line.me/<LIFF ID>/affiliate/line` (สมัคร affiliate ด้วย LINE ต้องกรอกชื่อ/รหัสแนะนำ; token ของ portal ใช้กับร้านไม่ได้) (ต้องมี LINE-4, LINE-8a)
4. Add friend option (On (aggressive)): หน้าชวนเพิ่มเพื่อนขึ้นเฉพาะตอนผู้ใช้ยินยอม (consent) channel นี้ครั้งแรก → ใช้บัญชี LINE ที่**ยังไม่เคยยินยอม channel นี้**
   (หรือถอนสิทธิ์ใน LINE app: Settings → Account → Connected apps ก่อน) และยังไม่เป็นเพื่อน OA; ใน LINE app หลังหน้ายินยอมต้องมีหน้าชวนเพิ่มเพื่อน OA ของร้าน;
   บน browser ภายนอก**บันทึกผล**ว่ามีหน้าชวนหรือไม่ (ยังไม่ยืนยันพฤติกรรม — กฎ 15); ทั้งสองที่ ไม่เพิ่มเพื่อนแล้วยังล็อกอินต่อได้ (ไม่บังคับ — D8)
5. `getFriendship` บน browser ภายนอกและใน LINE app ทั้งสามสถานะ — เพื่อน / ไม่เป็นเพื่อน / บล็อก OA: ล็อกอินทุกสถานะต้องสำเร็จ แล้วตรวจค่าที่บันทึกโดยไม่ดึงอีเมล:
   `SELECT pi.user_metadata->>'line_friend' AS line_friend, pi.user_metadata->>'line_friend_checked_at' AS checked_at FROM provider_identity pi JOIN auth_identity ai ON ai.id = pi.auth_identity_id WHERE pi.provider = 'line' AND ai.app_metadata->>'customer_id' = '<cus_…>';`
   คาด `true` / `false` / `false` และ `checked_at` เป็นเวลาล็อกอินล่าสุด; ถ้า `getFriendship` ล้ม/timeout ระบบไม่ส่ง `friend_flag` จึง**คงค่าเดิม** (AC-354) —
   สัญญาณคือ `line_friend_checked_at` **ไม่เปลี่ยน** หลังล็อกอินครั้งนั้น (ค่าว่างเฉพาะเมื่อล้มตั้งแต่ล็อกอินครั้งแรก); ล็อกอินยังต้องผ่าน (กฎ 15) — บันทึกผลลงข้อสังเกตของ go-live
6. เชื่อม/ยกเลิกเชื่อม: บัญชีอีเมล/รหัสผ่าน → หน้าบัญชี "เชื่อม LINE" → ล็อกอินด้วย LINE ครั้งถัดไปเข้าบัญชีเดิม; ยกเลิกเชื่อมแล้ว LINE เดิมกลายเป็นผู้ใช้ใหม่;
   สมัครด้วย LINE ด้วยอีเมลที่มีบัญชีแล้ว → ข้อความ "อีเมลนี้มีบัญชีอยู่แล้ว…" (ไม่ auto-link)
   (ร้านต้องมี LINE-6b, LINE-7; portal ต้องมี LINE-8a, LINE-8b)
7. เครื่องใช้ร่วม: ล็อกอินร้านด้วยบัญชี A (อีเมล) แล้วเปิด deep link ด้วย LINE ของบัญชี B → ต้องเป็นบัญชี B และ cart ของ A ไม่ติดมา
8. log ของ server/worker ช่วงทดสอบไม่มี id_token, OTP, อีเมล หรือชื่อ LINE (กฎ 6)

## Xendit payout
affiliate กดขอถอนค่าคอมเองใน portal → แอดมินอนุมัติในหน้า admin → โอนเข้าบัญชีธนาคารของ affiliate ผ่าน Xendit Payouts v3 (ไม่รับพร้อมเพย์ — spec 12 กฎ 41) → webhook/job ยืนยันผลแล้ว payout เป็น `paid`
(spec 12, ADR-050); ทาง manual เดิม (สร้าง payout `draft` + Mark paid) ใช้ได้ตามเดิมเสมอ
ไม่ตั้ง `XENDIT_SECRET_KEY` = ไม่มี module `xendit_payout`: portal ซ่อนการ์ดถอน, ขอถอน/อนุมัติได้ 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`, webhook ตอบ 401 (กฎ 19)
**ถอด `XENDIT_SECRET_KEY` ขณะยังมี payout `processing`** = job `xendit-payout-reconcile` return ทันทีทุกรอบ (ไม่มีการตาม/ส่งซ้ำ/alert `stuck`) และ webhook ตอบ 401 จน Xendit เลิกส่งซ้ำ (retry 6 ครั้งใน 24 ชม. ตามเอกสาร Xendit — ยืนยันใน XP-11)
— payout ค้าง `processing` และ entry ถูกจองไว้จนกว่าจะใส่ key กลับ → ก่อนถอด key ให้ไม่มี payout `requested`/`processing` เหลือ (Reject รายการที่ยังไม่อนุมัติ, รอรายการที่โอนอยู่จบ)

### Env ของ Xendit
| ที่ | ชื่อ | ค่า prod |
|---|---|---|
| backend (server + worker) | `XENDIT_SECRET_KEY` | secret key ของ Xendit ที่มีสิทธิ์ `MONEY-OUT` อย่างเดียว ขึ้นต้น `xnd_production_` (`check:go-live` ตรวจ); ว่าง = ปิดการถอนผ่าน Xendit |
| backend (server + worker) | `XENDIT_WEBHOOK_TOKEN` | token ยืนยัน webhook จาก Xendit dashboard — backend เทียบกับ header `x-callback-token` แบบ constant time; ตั้ง key แต่ขาดตัวนี้ = บูตไม่ขึ้น |

env ทดสอบเท่านั้น:
- `XENDIT_API_BASE_URL` (ค่าเริ่มต้น `https://api.xendit.co`) — ชี้ไป Xendit จำลอง (`tools/xendit-mock`) ของ CI/ในเครื่อง; **ห้ามตั้งบน staging/prod** ที่ใช้ Xendit จริง
  (production ที่ตั้งโดยไม่มี `ALLOW_TEST_PROVIDERS=true` = บูตไม่ขึ้น และ `check:go-live` ล้มเมื่อมีค่า — กฎ 20)
- `XENDIT_HTTP_TIMEOUT_MS` (ค่าเริ่มต้นและเพดาน 15000 — ตั้งได้ไม่เกิน 15000 ค่าที่มากกว่าถูกตัดเหลือ 15000 เพื่อให้ ttl ของ lock ครอบเวลาเรียก Xendit) — timeout ของ HTTP ไป Xendit ใช้ใน test ที่จำลอง timeout; prod ไม่ต้องตั้ง (timeout = ผลไม่แน่ชัด กฎ 11)

ค่าธรรมเนียมถอน**ไม่ใช่ env** — ตั้งในหน้า admin (หัวข้อถัดไป); key/token ทั้งหมดมาจาก secret manager เท่านั้น ห้ามลง repo/ticket

### Xendit dashboard
owner ตั้งใน Xendit dashboard (บัญชีไทย, ตอน XP-11 แล้วทำซ้ำกับ live ตอน go-live):
- webhook ของ Payouts v3: URL `${BACKEND_URL}/hooks/xendit/payout` (เช่น `https://api.example.com/hooks/xendit/payout`) สมัครทุก event `v3_payout.*`
  (สถานะตัดสินจาก `GET /v3/payouts/{id}` ไม่ใช่ payload จึงรับได้ทุก event); ค่า token ยืนยัน webhook ของ dashboard → `XENDIT_WEBHOOK_TOKEN`
- webhook ตอบ 200 = รับแล้ว (`ignored: true` = `reference_id` ไม่ใช่ payout ของเรา), 401 = token ไม่ตรง/ไม่ได้ตั้ง key, 503 = lock ไม่ว่าง/DB/Xendit ล่ม (Xendit ส่งซ้ำเอง)
- webhook URL ต้องเป็นโดเมนจริงของเรา: Xendit ปฏิเสธ URL ชั่วคราวของ quick tunnel (`*.trycloudflare.com`) และ ngrok แม้ใน test mode → ทดสอบ XP-11/ในเครื่องให้ใช้ Cloudflare named tunnel (`cloudflared tunnel create` + DNS route บนโดเมนของเรา) หรือ staging ที่มีโดเมนจริง
- ยอดคงเหลือ THB ในบัญชี Xendit ต้องพอทั้งยอดโอนและค่าธรรมเนียมของ Xendit — ไม่พอ = payout `failed` + alert `insufficient_balance`
- ยืนยันใน XP-11 ก่อน merge `feature/xendit-payout` เข้า develop: อายุ idempotency key ของ Xendit ต้อง ≥ เพดานส่งซ้ำ `XENDIT_RESEND_WINDOW_MS` (1 ชม. ใน `resend-xendit-payout.ts`)
  ถ้าสั้นกว่า ลดค่านั้นก่อน merge (กฎ 16b) รวมถึงรหัสธนาคาร/`routing_type` และ field บังคับของ recipient (spec 12 XP-11)

### ตั้งค่าธรรมเนียมถอน (หน้า admin)
ค่าธรรมเนียมต่อการถอนหนึ่งครั้ง (affiliate เป็นผู้จ่าย หักจากยอดขอถอน: ยอดเข้าบัญชี = ยอดขอถอน − ค่าธรรมเนียม) เก็บในตาราง `affiliate_setting` แถวเดียว — ไม่ใช่ env และไม่ใช่ `store.metadata` (กฎ 22)
1. admin → เมนู Affiliate → แท็บ Payouts → ส่วน "Withdrawal fee" (ยังไม่ตั้งแสดง "Not set" = ปิดการถอน: portal ไม่แสดงการ์ดถอน)
2. กด Edit → ใส่ค่าเป็นบาท ทศนิยมไม่เกิน 2 ตำแหน่ง ในช่วง `[0, 500)` (0 ได้ = ร้านออกค่าธรรมเนียมเอง) → Save
3. ค่าใหม่มีผลกับคำขอถอนหลังจากนี้เท่านั้น — payout ที่ขอแล้ว snapshot ค่าเดิมไว้; affiliate ที่เปิด dialog ค้างไว้ตอนเปลี่ยนค่าจะได้ 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED` แล้วเห็นยอดใหม่
- API เดียวกับหน้า: `GET`/`POST /admin/affiliate/settings` (body `{ "withdrawal_fee": "15" }`) — ค่านอกช่วง = 400 `invalid_data` ค่าเดิมไม่เปลี่ยน
- ทางปกติคือหน้า admin/API ข้างบนเท่านั้น — แก้ DB ตรงเฉพาะเมื่อจำเป็นตามหัวข้อย่อยถัดไป; ค่านอกช่วงถูกถือว่า "ยังไม่ตั้ง" + log warn `affiliate_withdrawal_fee_invalid` (ปิดการถอนทั้งร้าน)
- `check:go-live` FAIL เมื่อตั้ง `XENDIT_SECRET_KEY` แล้วแต่ยังไม่ตั้งค่าธรรมเนียม (หรือค่านอกช่วง)

#### แก้ค่าธรรมเนียมใน DB ตรง (ไม่ใช่ทางปกติ)
ใช้เมื่อเข้าหน้า admin ไม่ได้เท่านั้น (ทางปกติ = หน้า admin หรือ `POST /admin/affiliate/settings`) ระบบอ่าน `raw_withdrawal_fee` ก่อน `withdrawal_fee`
→ ต้องแก้**ทั้งสองคอลัมน์**ใน UPDATE เดียว (แก้แค่ `withdrawal_fee` ไม่มีผล; แก้แค่ `raw_withdrawal_fee` ทำให้สองคอลัมน์ไม่ตรงกัน) ค่าต้องอยู่ในช่วง `[0, 500)` ทศนิยม ≤ 2 ตำแหน่ง
และ `value` ใน JSON เป็น string ตรงกับค่าในคอลัมน์ (ตัวอย่างตั้ง 15 บาท):
```sql
UPDATE affiliate_setting SET withdrawal_fee = 15, raw_withdrawal_fee = '{"value":"15","precision":20}'::jsonb, updated_at = now() WHERE scope = 'global' AND deleted_at IS NULL;
```
หลังแก้ตรวจที่หน้า admin ว่า "Withdrawal fee" แสดงค่าใหม่ (ยังเป็น "Not set" = ค่านอกช่วง — ดู log `affiliate_withdrawal_fee_invalid`); ไม่มีแถว `scope = 'global'` → ตั้งผ่านหน้า admin
(UPDATE ไม่สร้างแถว) — payout ที่ขอแล้วยังใช้ค่าที่ snapshot ไว้เหมือนทางปกติ

### อนุมัติ/ปฏิเสธคำขอถอน
ก่อนมีคำขอ: affiliate ต้องมีข้อมูลผู้รับเงินที่ครบและผ่านการตรวจ — affiliate กรอกเอง (ชื่อ, เลขผู้เสียภาษี, ที่อยู่, บัญชีธนาคาร + เอกสาร) ที่หน้าโปรไฟล์ของ portal
แล้ว admin → Affiliate → แท็บ Affiliates → แถวของ affiliate → Payee profile → ตรวจกับเอกสาร → Verify (spec 13 กฎ 20; บัญชีธนาคารอย่างเดียว — spec 12 กฎ 41);
แอดมินแก้ข้อมูลรับเงินเองไม่ได้ (spec 13 กฎ 22) — ข้อมูลผิดให้ Reject พร้อมเหตุผลให้ affiliate แก้แล้วส่งตรวจใหม่
1. admin → Affiliate → แท็บ Payouts → แถวสถานะ `requested` → เมนูของแถว → "Approve & transfer" → prompt แสดงยอดสุทธิ + ปลายทางแบบ mask (4 ตัวท้าย) → ยืนยัน
   - สำเร็จ = payout `processing` (ส่งคำสั่งโอนแล้ว) → webhook เปลี่ยนเป็น `paid` เองทันทีที่ Xendit แจ้งผล (ETA การโอนของ Xendit ~15 นาที — ยืนยันใน XP-11);
     webhook หาย → job สำรอง `xendit-payout-reconcile` ตามให้ในรอบถัดไป (ทุก 15 นาที แตะเฉพาะรายการที่ไม่ขยับเกิน 10 นาที); แถว `processing`/`failed`/`rejected`/`reversed` ไม่มี Mark paid/Cancel
   - ได้ error `XENDIT_PAYOUT_REJECTED` (Xendit ปฏิเสธถาวร 400/401/403/404 พร้อม `error_code`) = payout กลับเป็น `requested` ไม่มีการโอน:
     401/403 = key ผิด/ไม่มีสิทธิ์ `MONEY-OUT` → แก้ env แล้วอนุมัติใหม่; 400/404 = ข้อมูลปลายทางไม่ผ่าน → **Reject** แล้วให้ affiliate ขอใหม่หลังแก้ข้อมูลผู้รับเงิน (และแอดมิน Verify ใหม่)
     (ปลายทางของ payout ถูก snapshot ตอนอนุมัติครั้งแรกและไม่เปลี่ยนอีก — กฎ 8 — อนุมัติซ้ำจึงส่งปลายทางเดิม)
   - `AFFILIATE_NOT_ACTIVE` = affiliate ถูกระงับหลังขอถอน → Reject; `AFFILIATE_PAYOUT_INFO_REQUIRED` = ข้อมูลผู้รับเงินไม่ครบหรือยังไม่ verified → ให้ affiliate กรอกให้ครบ แล้วตรวจ (Payee profile → Verify) ก่อนอนุมัติ
   - timeout/5xx/429 ตอนอนุมัติ = ผลไม่แน่ชัด: payout คง `processing` แบบยังไม่มี id ของ Xendit → job ส่งคำสั่งเดิมซ้ำ (idempotency key = payout id) ภายใน 1 ชม. หลังอนุมัติ
2. ไม่อนุมัติ → "Reject" (ใส่เหตุผลได้) → payout `rejected` entry คืนให้ affiliate ขอถอนใหม่ได้ทันที
- อนุมัติผ่าน API (`POST /admin/affiliate/payouts/<payout_id>/approve`) ให้ใช้ token ของแอดมินที่ login (`approved_by` = id ของผู้ใช้); ยิงด้วย secret API key จะได้ id ของ API key แทน (review #854)
- portal ของ affiliate แสดงสถานะไทย; `failed` คืน entry ให้ถอนใหม่ได้ (กฎ 2) — ไม่มีอีเมลแจ้ง affiliate ใน v1 (Q-XP-7)

### ops alert ของ Xendit payout
alert ส่งถึง `OPS_ALERT_EMAIL` (`sendOpsAlert`, หัวข้อ "Alerts") มีแค่ payout id, affiliate id, สถานะ, `failure_code` และ id ของ Xendit — ไม่มีเลข/ชื่อบัญชี (กฎ 17);
`idempotency_key` = `xendit-payout:<payout_id>:<เหตุ>[:<เหตุการณ์ย่อย>]` จึงแจ้งครั้งเดียวต่อเหตุการณ์ (เหตุต่างกันแจ้งแยก) ทุกเหตุให้เริ่มจากค้นใน Xendit dashboard ด้วย reference_id = payout id
| code | key (เหตุ) | ความหมาย | แอดมินทำอะไร |
|---|---|---|---|
| `XENDIT_PAYOUT_INSUFFICIENT_BALANCE` | `insufficient_balance` | Xendit โอนไม่สำเร็จเพราะยอดคงเหลือไม่พอ — payout `failed` entry คืนแล้ว | เติมยอด THB ในบัญชี Xendit; affiliate ขอถอนใหม่ได้เอง แล้วอนุมัติตามปกติ |
| `XENDIT_PAYOUT_REVERSED` | `reversed` | ธนาคารตีกลับหลังโอนสำเร็จ (`REVERSED`) — payout `reversed`, entry คง `paid` (Q-XP-4 = ก) ระบบไม่คืนยอดให้ถอนใหม่ | แอดมินจัดการเองกับ affiliate (ตรวจปลายทางกับ affiliate แล้วจ่ายทาง manual หรือปรับยอดตามที่ตกลง) |
| `XENDIT_PAYOUT_MISMATCH` | `mismatch` | ข้อมูลจาก `GET` ไม่ตรงกับ payout (`reference_id`/สกุล/ยอด — ระบุชื่อ field) — ไม่เปลี่ยนสถานะ | ตรวจรายการใน dashboard ว่าเป็นของ payout นี้จริงไหม; ห้ามผูก id ที่ไม่ตรงด้วยมือ แจ้งทีมพัฒนาพร้อม payout id |
| `XENDIT_PAYOUT_DUPLICATE_RISK` | `duplicate_risk:conflict_409` | ส่งคำสั่ง (ตอนอนุมัติหรือส่งซ้ำ) แล้ว Xendit ตอบ HTTP 409 ทุก `error_code` (เช่น `DUPLICATE_ERROR`; รหัส `NONE` = ไม่มีรหัส) = Xendit **มีรายการของ idempotency key นี้ (= payout id) อยู่แล้ว** — payout คง `processing`, ระบบตั้ง `xendit_conflict_at` + `resend_stopped_at` และหยุดส่งคำสั่งซ้ำทันที (ไม่มี alert `unconfirmed` ตามมา) | **ห้ามใช้ `not_found_at_xendit` กับ payout นี้ไม่ว่ากรณีใด** (ระบบกันให้: 400 `AFFILIATE_PAYOUT_XENDIT_CONFLICT`); ค้นใน dashboard ด้วย reference_id = payout id ได้ทันที: เจอ → resolve ผูก `{ "xendit_payout_id" }`; ไม่เจอ → ติดต่อ Xendit support พร้อม payout id และคง `processing` (ไม่คืน entry) — ดูข้อ 4 ของ runbook ข้างล่าง |
| `XENDIT_PAYOUT_DUPLICATE_RISK` | `duplicate_risk:second_id` | Xendit มีสองรายการต่อ payout เดียว (webhook ของ id อื่นที่ reference ตรง) — ไม่เปลี่ยนสถานะ | ตรวจทั้งสองรายการใน dashboard; ถ้าโอนสำเร็จทั้งคู่ = จ่ายซ้ำ ติดต่อ affiliate ขอคืน/หักรอบถัดไป |
| `XENDIT_PAYOUT_DUPLICATE_RISK` | `duplicate_risk:failed_succeeded` | Xendit แจ้ง `SUCCEEDED` หลัง payout เป็น `failed` (entry คืนไปแล้ว อาจถูกถอน/จ่ายซ้ำ — alert ระบุ payout ใหม่ที่ใช้ entry เดียวกันถ้ามี) | ถ้ามี payout ใหม่ที่ยัง `requested` → Reject; ถ้าจ่ายซ้ำแล้ว ติดต่อ affiliate; ไม่แก้สถานะใน DB ตรง |
| `XENDIT_PAYOUT_UNEXPECTED_STATUS` | `unexpected_status:<สถานะของเรา>_<สถานะ Xendit>` | คู่สถานะที่ state machine ไม่รองรับ (เช่น `paid` + `FAILED`) — ไม่เปลี่ยนสถานะ | ตรวจใน dashboard ว่าผลจริงคืออะไร แล้วแจ้งทีมพัฒนาพร้อม payout id + คู่สถานะใน key |
| `XENDIT_PAYOUT_UNCONFIRMED` | `unconfirmed:window` / `unconfirmed:http_401` / `unconfirmed:http_403` / `unconfirmed:http_404` / `unconfirmed:invalid_request` | ยืนยันผลกับ Xendit ไม่ได้และระบบหยุดส่งคำสั่งซ้ำถาวรแล้ว (`resend_stopped_at` ตั้ง) — เลยเพดาน 1 ชม. หรือส่งซ้ำแล้วได้ 401/403/404 หรือแปลง request ไม่ได้; payout คง `processing` entry ยังจอง | ทำตาม runbook "payout `unconfirmed` — resolve" ข้างล่าง |
| `XENDIT_PAYOUT_STUCK` | `stuck` | payout `processing` นานเกิน 48 ชม. นับจากอนุมัติ (แจ้งครั้งเดียวต่อ payout) | ตรวจใน dashboard: มี id แล้วแต่สถานะไม่จบ = ติดต่อ Xendit; ไม่มี id = ทำตาม runbook `unconfirmed` |

### payout `unconfirmed` — resolve
ใช้เมื่อ payout `processing` ไม่มี id ของ Xendit (`xendit_payout_id` ว่าง — ส่งคำสั่งแล้วไม่รู้ผล) และได้ alert `XENDIT_PAYOUT_UNCONFIRMED` (หรือ `duplicate_risk:conflict_409` — หยุดส่งซ้ำแล้วเช่นกัน) แล้ว (ไม่มี UI ใน v1 — ใช้ admin API, กฎ 16c; ห้ามส่งคำสั่งโอนใหม่เองใน dashboard)
พฤติกรรมของ job `xendit-payout-reconcile` (ทุก 15 นาที แตะเฉพาะ payout ที่ไม่ขยับเกิน 10 นาที): ภายใน 1 ชม. หลังอนุมัติ ส่งคำสั่งเดิมซ้ำ (key/body เดิม — ถ้า Xendit รับไปแล้วจะได้รายการเดิม ไม่โอนซ้ำ);
เลย 1 ชม. หรือได้ 401/403/404 → หยุดส่งซ้ำถาวร ตั้ง `resend_stopped_at` + alert `unconfirmed` ครั้งเดียว; ส่งซ้ำได้ 400 → payout `failed` (`failure_code` = `XENDIT_<error_code>`) entry คืน
- ส่งคำสั่ง (ตอนอนุมัติหรือส่งซ้ำ) แล้วได้ HTTP 409 ทุก `error_code` → ระบบตั้ง `xendit_conflict_at` + `resend_stopped_at` ใต้ lock แล้วหยุดส่งซ้ำทันที (ไม่รอเพดาน 1 ชม. และไม่มี alert `unconfirmed` ตามมา) + alert `duplicate_risk:conflict_409` ครั้งเดียว; resolve ผูก id ได้ทันที
- **payout ที่เคยได้ 409 (alert `duplicate_risk:conflict_409` หรือ `xendit_conflict_at` ไม่ว่างใน `GET /admin/affiliate/payouts/<payout_id>`) ห้ามใช้ `not_found_at_xendit` ไม่ว่ากรณีใด** แม้ได้ `unconfirmed` แล้ว — 409 พิสูจน์ว่า Xendit มีรายการของ key = payout id อยู่แล้ว; โค้ดกันให้ด้วย: not_found ของ payout ที่ `xendit_conflict_at` ไม่ว่าง → 400 `AFFILIATE_PAYOUT_XENDIT_CONFLICT` (payout คง `processing`) ไม่ต้องค้น log
  ค้นไม่เจอ (เมนู/โหมด test-live ผิด ฯลฯ) → ติดต่อ Xendit support พร้อม payout id ให้หา id ของรายการแล้ว resolve ผูก `{ "xendit_payout_id" }`; ระหว่างนั้นคง `processing` (ไม่คืน entry) — Xendit support ยืนยันเป็นลายลักษณ์อักษรว่าไม่มีรายการ → ข้อ 4
- alert `conflict_409` มาแต่ `xendit_conflict_at` ว่าง (บันทึกล้ม — log error `xendit_payout_conflict_mark_failed payout=<payout_id>`) = ถือว่าเคยได้ 409: ห้าม `not_found_at_xendit` (กรณีนี้โค้ดกันไม่ได้) และแจ้งทีมพัฒนา
  ตรวจด้วย `GET /admin/affiliate/payouts/<payout_id>` ว่า payout ถูกปิด `failed` ไปแล้วหรือยัง: ยัง `processing` → ทำแบบ payout ที่เคย 409 ข้างบน (ผูก id หรือ Xendit support); `failed` + `NOT_FOUND_AT_XENDIT` = entry คืนไปแล้วทั้งที่ Xendit มีรายการ
  → เสี่ยงจ่ายซ้ำ: ค้นใน dashboard ทันที ถ้ามี payout ใหม่ของ affiliate เดียวกันที่ยัง `requested` → Reject แล้วทำแบบ `duplicate_risk:failed_succeeded`; `failed` ด้วย `failure_code` อื่น = สถานะจริงจาก Xendit ของรายการที่ผูก id แล้ว (ปกติ)
ขั้นตอน:
1. หา payout id จาก alert (`affpay_…`) แล้วค้นใน Xendit dashboard (Payouts) ด้วย reference_id = payout id **ก่อนเสมอ** — ห้ามตัดสินจากหน้า admin หรือ log อย่างเดียว
2. เรียก admin API ด้วย token ของแอดมินที่ login (`POST /auth/user/emailpass` → `Authorization: Bearer <token>`; ใส่รหัสผ่านผ่าน `read -s` ไม่ให้ค้างใน shell history) —
   `POST /admin/affiliate/payouts/<payout_id>/resolve` (log `xendit_payout_resolved` บันทึกผู้เรียก) ตามผลข้อ 1:
   - **พบรายการ** → body `{ "xendit_payout_id": "<po-…>" }` (id ของรายการนั้น ขึ้นต้น `po-`) — ระบบ `GET` รายการแล้วตรวจ reference/ยอด/สกุลก่อนผูก (ไม่ส่งคำสั่งโอน):
     `SUCCEEDED` → `paid`, สถานะล้ม → `failed` (entry คืน), ยังไม่จบ → ผูก id แล้ว job ตามต่อ; ไม่ตรงหรือ Xendit ไม่พบ id นี้ = 400 `XENDIT_PAYOUT_MISMATCH` (ไม่มีอะไรเปลี่ยน);
     ใช้ได้เมื่อเลยเพดาน 1 ชม. หรือหยุดส่งซ้ำแล้ว; 401/403/5xx/timeout = error ของระบบ (ตรวจ key/สถานะ Xendit แล้วลองใหม่)
   - **ไม่พบรายการใดเลย** และ payout นี้ไม่เคยได้ 409 (`duplicate_risk:conflict_409` — ข้อห้ามข้างบน) → body `{ "not_found_at_xendit": true }` ใช้ได้เฉพาะเมื่อ `resend_stopped_at` ตั้งแล้ว (= รอให้ได้ alert `XENDIT_PAYOUT_UNCONFIRMED` ก่อน — job ตั้งใต้ lock ตอนหยุดส่ง จึงไม่มีคำสั่งที่ยังวิ่งอยู่) ไม่งั้น 400 `AFFILIATE_PAYOUT_NOT_RESOLVABLE`; `xendit_conflict_at` ไม่ว่าง → 400 `AFFILIATE_PAYOUT_XENDIT_CONFLICT`
     → payout `failed` + `failure_code` = `NOT_FOUND_AT_XENDIT` และ entry คืนให้ affiliate ถอนใหม่ได้ — ถ้าภายหลังรายการโผล่และสำเร็จ จะได้ alert `duplicate_risk:failed_succeeded`
3. payout ที่ไม่ใช่ `processing` หรือมี id ของ Xendit แล้ว = 400 `AFFILIATE_PAYOUT_NOT_RESOLVABLE` (job/webhook ตามเอง)
4. payout ที่เคยได้ 409 และ Xendit support ยืนยันว่าไม่มีรายการ → ทำตามหัวข้อ "ล้าง `xendit_conflict_at` (Q-XP-8)" ก่อน แล้วจึงใช้ not_found ตามข้อ 2

#### ล้าง `xendit_conflict_at` (Q-XP-8)
ทางเดียวที่ปลดการกันของ payout ที่เคยได้ 409 (owner Q-XP-8 = ก — ไม่มี API) ใช้**เฉพาะเมื่อ Xendit support ยืนยันเป็นลายลักษณ์อักษร**ว่าไม่มีรายการของ reference_id = payout id; ทีมพัฒนาทำใน DB ตรงทีละแถว:
1. เปิด ticket ก่อนทำ: payout id, เลขเคสของ Xendit + หลักฐานคำยืนยัน, ผู้ทำ และค่าก่อนแก้ (`status`, `xendit_payout_id`, `xendit_conflict_at`, `resend_stopped_at` จาก `GET /admin/affiliate/payouts/<payout_id>`)
2. รัน SQL นี้ทีละ payout (block นี้ไม่มี `COMMIT` — วางทั้ง block ใน psql แล้ว transaction ยังเปิดอยู่):
   ```sql
   BEGIN;
   UPDATE affiliate_payout SET xendit_conflict_at = NULL
   WHERE id = '<payout_id>' AND method = 'xendit' AND status = 'processing' AND xendit_payout_id IS NULL
     AND xendit_conflict_at IS NOT NULL AND resend_stopped_at IS NOT NULL;
   ```
   ตรวจผลที่ psql ตอบ: ต้องได้ `UPDATE 1` จึงรัน block ถัดไป:
   ```sql
   COMMIT;
   ```
   ได้ `UPDATE 0` → `ROLLBACK` แล้วหยุด ตรวจสถานะ payout ใหม่ (อาจถูกผูก id/เปลี่ยนสถานะ หรือ `resend_stopped_at` ว่าง) ก่อนทำอะไรต่อ
   **ห้ามล้าง `resend_stopped_at`** (ล้างแล้ว job กลับมาส่งคำสั่งซ้ำ) และห้ามแก้ column อื่น
3. ยืนยันด้วย `GET /admin/affiliate/payouts/<payout_id>`: `xendit_conflict_at` = `null`, `resend_stopped_at` ค่าเดิม, `status` = `processing` แล้วบันทึกค่าหลังแก้ใน ticket
4. แอดมินจึงใช้ `{ "not_found_at_xendit": true }` ตามข้อ 2 ของ runbook ข้างบน

### ข้อจำกัดที่ ops ต้องรู้
- lock ต่อ payout ของ workflow ที่เรียก Xendit (อนุมัติ, ส่งซ้ำ, resolve, ตามสถานะ) มี ttl 90 วิ (`XENDIT_PAYOUT_LOCK_TTL_S`) ครอบ รอ lock + เรียก Xendit 2 ครั้งที่ timeout เพดาน + เผื่อ (ไม่ต่ออายุ — กันซ้ำชั้นถัดไปด้วย idempotency key = payout id); webhook ที่ชน lock ได้ 503 แล้ว Xendit ส่งซ้ำเอง — process ตายขณะถือ lock → webhook ได้ 503 นานสุด 90 วิ แล้ว Xendit ส่งซ้ำเอง
- job อ่านทีละไม่เกิน 100 รายการต่อรอบ เรียงรายการที่ยังไม่เคยตรวจก่อน แล้วตามเวลาที่ตรวจล่าสุด (`reconcile_checked_at` — กฎ 29 spec 12) รายการที่ `GET` ล้มจะถูกบันทึกเวลาตรวจแล้วไปต่อท้ายคิว จึงไม่บังรายการใหม่ แต่ถ้ามีรายการล้มจำนวนมาก แต่ละรายการจะถูกตามช้าลง — log `xendit_payout_reconcile_skipped payout=<id> error=<ชื่อ>` ซ้ำทุกรอบสำหรับรายการเดิม → ตรวจ key/สถานะ Xendit
- ย้อน migration ของ module `affiliate` (`Migration20261218191237`) ล้มถ้ามี payout สถานะใหม่ (`requested`/`processing`/`failed`/`rejected`/`reversed`) เพราะ `down()` คืน check constraint `draft`/`paid` — ห้ามย้อนหลังเปิดถอนผ่าน Xendit แล้ว (ย้อนโค้ดได้แต่คง schema)

## Go-live checklist
ทำครบทุกข้อก่อนเปิดร้านจริง และรันข้อ 4 ซ้ำหลังแก้ตั้งค่า payment ใน admin ทุกครั้ง (D1 ไม่กัน admin เปิด manual payment เองภายหลัง)
1. env ของ server และ worker ครบตามหัวข้อ "Prod guards" และ `docs/spec/07-scaling-ops.md` ข้อ 9 (`TZ=UTC`, `EVOUCHER_ENCRYPTION_KEY`, `EVOUCHER_ADMIN_EMAIL`, `OPS_ALERT_EMAIL` ฯลฯ — `docker-compose.prod.yml` ส่งให้ทั้ง migrate/server/worker)
2. `STRIPE_API_KEY` เป็น live key และ `STRIPE_WEBHOOK_SECRET` มาจาก webhook endpoint `https://<backend>/hooks/payment/stripe_stripe` ของ live mode
   ซึ่งเป็น endpoint **เดียว**ของ backend นี้ (สมัคร event ตามหัวข้อ "Stripe webhooks", ADR-023) — environment ที่เคยสร้าง endpoint
   `stripe-promptpay_stripe` ไว้ ให้ลบใน Dashboard
3. `ALLOW_TEST_PROVIDERS` ต้องไม่มีค่า — "ไม่ตั้ง" กับ "ตั้งเป็นค่าว่าง" (`ALLOW_TEST_PROVIDERS=`) นับเหมือนกัน (ผ่าน); ค่าใด ๆ ที่ไม่ว่าง
   (รวม `false`, `0`) `check:go-live` นับว่าไม่ผ่าน
4. รันบน container ของ server หรือ worker (env เดียวกับ production):
   ```bash
   pnpm --filter backend check:go-live      # ใน image: npx medusa exec ./src/scripts/check-go-live.ts
   ```
   ตรวจ `NODE_ENV=production`, `ALLOW_TEST_PROVIDERS` ไม่มีค่า ("ไม่ตั้ง" กับ "ตั้งเป็นค่าว่าง" นับเหมือนกัน ตามข้อ 3), `STRIPE_API_KEY` ไม่ว่างและไม่ขึ้นต้นด้วย `sk_test_`/`rk_test_`,
   `LINE_API_BASE_URL`/`NEXT_PUBLIC_LIFF_STUB` ไม่มีค่าใน env ของ container ที่รัน (ข้อ 18 — มองไม่เห็น build arg ที่ฝังใน image storefront), ไม่มี region ใดเปิด `pp_system_default` และ `datctype` ของ DB ไม่เป็น `C`/`POSIX` (ข้อ 10) — ไม่ผ่านข้อใดพิมพ์ `check:go-live FAIL ...` ทีละข้อและ exit code ≠ 0; ผ่านครบ exit 0
   (region ที่ seed สร้างก่อน OPS-7 หรือ admin เปิดเองยังมี `pp_system_default` → ปิดใน admin → Settings → Regions แล้วรันใหม่)
5. ค่าส่ง placeholder (Q-F1 ใน `docs/spec/01-core-medusa.md` ยังไม่ตัดสิน): seed ตั้งราคา shipping option "Standard" และ return option "Standard return" จาก `shipping_rate` (`DEFAULT_REGION_STORE_POLICIES`) = 10 THB placeholder — owner ตัดสินค่าจริงแล้วแก้ใน admin ก่อนเปิดร้าน (ราคาของ shipping option "Standard" และ "Standard return" แก้ที่ Settings → Locations & Shipping → location → service zone → shipping option นั้น → Edit prices; `shipping_rate` ที่หน้า storefront แสดงแก้ที่ Settings → Regions → region นั้น → Metadata — แก้ทั้งสองที่ให้ตรงกัน)
6. บัญชี Stripe (live) เป็นนิติบุคคลไทยและเปิดใช้ PromptPay แล้ว (spec 06 Q1 — owner ยังไม่ยืนยัน 2026-11-09; ระหว่างนี้ใช้ test mode) — ตรวจใน Stripe Dashboard → Settings → Payment methods ว่า PromptPay เป็น "On" ก่อนเปิดร้าน
7. เปิด backup รายวันของ Postgres และซ้อม restore สำเร็จตาม `docs/ops/database.md` หัวข้อ "Backup และ restore ของ Postgres" (spec 07 AC-4) — เก็บ `EVOUCHER_ENCRYPTION_KEY` ใน secret manager แยกจาก backup
8. ตรวจ webhook endpoint เดียวด้วยมือ (ADR-023 — `check:go-live` ไม่เรียก Stripe API) บน staging/test mode ก่อน แล้วตรวจรายการ endpoint ซ้ำใน live:
   (1) Stripe Dashboard → Developers → Webhooks มี endpoint ของ backend นี้ตัวเดียวคือ `/hooks/payment/stripe_stripe`;
   (2) จ่ายพร้อมเพย์ (confirm PI ใน test mode) → ได้ order `payment_status=captured`; (3) จ่ายบัตร `4242…` → ได้ order;
   (4) log ของ server/worker ไม่มี `An error occurred in constructWebhookEvent` และไม่มี `payment-webhook-orphan: skipped`;
   (5) Dashboard แสดง delivery ของ endpoint ตอบ 200
9. admin และ store API เข้าผ่าน **HTTPS** เท่านั้น (spec 07 Deliverables ข้อ 11): `NODE_ENV=production` ตั้ง session cookie เป็น `Secure`
   → request ที่ไม่ใช่ https ไม่ได้ `Set-Cookie` และ login admin ไม่ติด; terminate TLS ที่ reverse proxy/load balancer ชั้นเดียวได้
   (Medusa ตั้ง `trust proxy` = 1) โดย proxy ต้องส่ง header `X-Forwarded-Proto: https` มาที่ server; ห้ามตั้ง `cookieOptions.secure: false`
   ทดสอบแบบ prod-like ในเครื่อง (`docker-compose.prod.yml` หรือ `medusa start` ของ build production) ก็เช่นกัน: เข้าผ่าน tunnel/reverse proxy ที่มี TLS
   หรือ proxy ที่ส่ง `X-Forwarded-Proto: https` — เปิด `http://localhost:9000` ตรง ๆ จะ login admin ไม่ได้ (OPS-M-12)
10. Postgres ของ prod ต้องมี `LC_CTYPE` ที่ไม่ใช่ `C`/`POSIX` (เช่น `en_US.utf8` หรือ `th_TH.utf8`) — `pg_trgm` ทิ้งอักษรไทยเมื่อ `LC_CTYPE=C` ทำให้ค้นคำไทยกลางคำไม่เจอ (CORE-75); `check:go-live` ตรวจข้อนี้ให้อัตโนมัติ (`datctype` ของ DB ปัจจุบันเป็น `C`/`POSIX` → FAIL — OPS-33, owner ยืนยัน 2026-11-21) หรือตรวจเองด้วย:
    `psql "$DATABASE_URL" -c "SELECT datname, datctype FROM pg_database WHERE datname = current_database();"` — เป็น `C` → สร้าง DB ใหม่ด้วย locale ที่ถูกแล้ว restore (ตั้งที่ `initdb`/`CREATE DATABASE … LC_CTYPE`)
11. แปลงอีเมลเดิมเป็นตัวเล็กก่อนเปิดร้าน (บัญชีที่สร้างก่อนแปลงอีเมลจะ login ไม่ได้ — CORE-73/CORE-80; CORE-81) รันบน container ของ server หรือ worker:
    ```bash
    npx medusa exec ./src/scripts/lowercase-emails.ts          # dry-run: พิมพ์จำนวน + id ที่ต้องแปลงต่อตาราง ไม่แก้ข้อมูล
    npx medusa exec ./src/scripts/lowercase-emails.ts apply    # แปลงผ่าน workflow (ล้มกลางทาง → คืนค่าเดิมครบ)
    npx medusa exec ./src/scripts/lowercase-emails.ts          # ต้องได้ 0 แถวทุกตาราง
    ```
    ใช้คำ `apply` (ไม่มีขีด) — `medusa exec` ปฏิเสธ flag ที่ไม่รู้จัก (`--apply` → `Unknown argument`); แปลงเฉพาะ `customer.email`, `affiliate.email`
    และ identity `emailpass` ที่ผูก customer/affiliate — identity ของแอดมินไม่แตะ (Q-C13 = ก); พิมพ์เฉพาะ id ไม่พิมพ์อีเมล
    ถ้าพิมพ์ `ชน <ตาราง>: <id>, <id>` และ exit ≠ 0 = มีอีเมลที่ต่างกันแค่ตัวพิมพ์ภายใต้ unique เดิม (`provider_identity (entity_id, provider)`,
    `customer (email, has_account)`, `affiliate.email`; identity ที่ soft-delete แล้วนับด้วยเพราะ index นี้ไม่ใช่ partial) — script ไม่แก้อะไรและไม่รวมบัญชีเอง: owner ตัดสินว่าเก็บบัญชีไหนแล้วแก้คู่ที่ชนด้วยมือก่อนรันใหม่;
    apply ล้มด้วย `ชน unique index ระหว่าง apply` (มีคนสมัครแทรก) = workflow คืนค่าเดิมทุกตารางแล้ว — รัน dry-run ใหม่
12. backfill ธง `evoucher_backordered` ของ order ก่อน EV-22 (badge backordered ใน admin ไม่ขึ้นถ้าไม่รัน — EV-25): ใน container ของ backend (`apps/backend`)
    `npx medusa exec ./src/scripts/backfill-evoucher-backordered-flags.ts` (dry-run พิมพ์ order/line ที่จะแก้) →
    `npx medusa exec ./src/scripts/backfill-evoucher-backordered-flags.ts apply` (log จำนวนก่อน/เขียน/หลัง — หลังต้องเป็น 0) → dry-run ซ้ำได้ `พบ 0 line`
    (ใช้คำ `apply` ไม่ใช่ `--apply` — `medusa exec` เป็น yargs strict ปฏิเสธ option ที่ไม่รู้จักด้วย `Unknown argument`)
13. log ของ prod ไม่มี PII: ยืนยันว่า image มี OPS-33 (redact ใน `json-logger.ts`) แล้วค้น log ของ log platform ด้วยอีเมลลูกค้าทดสอบที่จ่ายแล้วถูกคืนเงิน (บรรทัด `recreate a payment session`) — ต้องไม่พบ
    redact ครอบเฉพาะ log ที่ผ่าน `json-logger.ts` — access log ของ HTTP **ไม่ผ่าน** redact (OPS-35: Medusa 2.22.1 เขียนด้วย morgan ลง stdout ตรง
    ใน `@medusajs/framework` `http/express-loader.js` ไม่ผ่าน logger ของเรา) และมี `path` (รวม query string), `status`, `client_ip`, `referrer`, `user_agent` —
    query `q` ของหน้าค้นหาอาจมีข้อความที่ลูกค้าพิมพ์ (รวมอีเมล/เบอร์) log shipper จึงต้องเก็บ access log ภายใต้นโยบาย PII เดียวกับ log อื่น
    (สิทธิ์เข้าถึง/ระยะเก็บ; ห้ามแปะลง ticket/แชตสาธารณะ)
14. วัดเวลา `POST /store/search` (body เดียวกับ storefront, คำค้นไทย 2–3 คำ + คำว่าง) กับ catalog ขนาดจริงบน DB ของ prod/staging แล้วบันทึก p95 — ถ้าสินค้าเกิน ~10,000 รายการ
    (หรือ p95 เกิน 300ms) ต้องเขียน ADR เรื่องวิธีค้นหา (index/ provider) ก่อนเปิดร้าน (qa #465 — `typo_tolerance` ใช้ similarity ของ `pg_trgm` ทั้งตาราง)
15. webhook endpoint live (`/hooks/payment/stripe_stripe`) สมัคร `refund.updated` และ `refund.failed` ด้วย (หัวข้อ "Stripe webhooks", PAY-21 — ไม่สมัคร = ไม่รู้ว่า refund ล้มภายหลัง)
    แล้วทดสอบใน test mode: จ่ายด้วยบัตร `4000 0000 0000 5126` → refund (Stripe รับแล้วล้มภายหลัง) → ต้องได้อีเมล `STRIPE_REFUND_FAILED` ถึง `OPS_ALERT_EMAIL`
    และ log ของ server/worker ไม่มี `stripe-refund-webhook: skipped`
16. บัญชี Stripe live ยื่น account application (ข้อมูลธุรกิจ/ผู้มีอำนาจ/บัญชีรับเงิน ใน Stripe Dashboard) ให้เสร็จและได้รับอนุมัติก่อนเปิดร้าน —
    refund ของพร้อมเพย์เป็น `requires_action`: Stripe ส่งอีเมลขอเลขบัญชีรับเงินคืนถึงลูกค้า ซึ่งบัญชีที่ยังไม่เสร็จส่งได้เฉพาะอีเมลของบัญชีเอง
    (หลักฐาน 2026-11-24 บนบัญชี test ของ CI: อีเมลลูกค้าอื่นได้ error `Cannot send email…` → Medusa กลืน error ไม่มี refund — spec 06 Q-P14/Q-P15, ADR-029)
    ตรวจหลังอนุมัติ: refund พร้อมเพย์ 1 รายการไปยังอีเมลที่ไม่ใช่อีเมลบัญชี → refund เป็น `requires_action` (ไม่ error) และ job `refund-failure-scan` ไม่แจ้ง `REFUND_FAILED`
17. build image storefront ด้วย `NEXT_PUBLIC_BASE_URL` = โดเมนจริงของหน้าร้าน (หัวข้อ "Storefront build args", AF-28) แล้วเปิด `/th/affiliate/profile`
    ด้วยบัญชี affiliate ทดสอบ → ลิงก์แนะนำเริ่มต้นต้องขึ้นต้นด้วยโดเมนนั้นตามด้วย `/th/r/<code>` และเปิดลิงก์ที่คัดลอกได้
18. LINE Login (spec 11, ADR-048 — ข้ามได้ถ้ายังไม่เปิด LINE: ไม่ตั้ง `LINE_CHANNEL_ID`/`NEXT_PUBLIC_LINE_LOGIN_ENABLED`): ตั้งค่า console และ env ตามหัวข้อ "LINE Login (spec 11, ADR-048)";
    `LINE_API_BASE_URL` และ `NEXT_PUBLIC_LIFF_STUB` ต้องไม่มีค่าบน server/worker (`check:go-live` ล้มเมื่อมีค่า) และไม่ถูกส่งเป็น build arg ของ image storefront
    (`check:go-live` มองไม่เห็น build arg — กันด้วย unit static ของ LINE-6c (`apps/storefront/e2e/line-6c-liff-loading.unit.spec.ts` — `Dockerfile`, `docker-compose.prod.yml`, `.github/workflows/*` ไม่ตั้งค่านี้) และ smoke test ข้อ 2 ที่ใช้ LINE จริง);
    ทำ "Smoke test กับ LINE จริง" ครบทุกข้อ (browser ภายนอก + LINE app iOS/Android, ร้าน + portal) แล้วบันทึกผลสถานะเพื่อน (`getFriendship`) บน browser ภายนอก
19. Xendit payout (spec 12 กฎ 20, 21 — ข้ามได้ถ้ายังไม่เปิดถอนผ่าน Xendit: ไม่ตั้ง `XENDIT_SECRET_KEY`): XP-11 ผ่านแล้ว (`docs/evidence/affiliate-xendit/XP-11/REPORT.md` —
    รวมอายุ idempotency key ≥ 1 ชม.); ตั้ง env, webhook และค่าธรรมเนียมตามหัวข้อ "Xendit payout" (`check:go-live` ล้มเมื่อ key ไม่ขึ้นต้น `xnd_production_`, ขาด token,
    ตั้ง `XENDIT_API_BASE_URL` หรือยังไม่ตั้งค่าธรรมเนียม); แล้ว**โอนถอนจริง ฿500 1 รายการ**ด้วย live key: affiliate ทดสอบ (บัญชีของร้าน/ทีม) ขอถอน → Approve & transfer →
    เงินเข้าบัญชีปลายทางจริง และ webhook ถึง (`v3_payout.*` ใน Xendit dashboard ตอบ 200, payout เป็น `paid` โดยไม่ต้องรอ job) — บันทึกผลโดยไม่ใส่เลขบัญชี;
    แล้วตรวจ**ค่าธรรมเนียมของ Xendit** ที่หักจริงของรายการ ฿500 นี้จากใบแจ้งยอด/รายการเคลื่อนไหวของยอดคงเหลือใน Xendit dashboard (live) ว่าตรงกับราคาในสัญญา (spec 12 Q-XP-1)
    — response/`GET` ของ v3 ไม่มี field ค่าธรรมเนียม จึงยืนยันใน test mode ไม่ได้ (owner 2026-12-21 เลื่อนมาตรวจข้อนี้); ไม่ตรงสัญญา → แจ้ง owner ก่อนเปิดถอนให้ affiliate
20. ไฟล์บน R2 (spec 13 กฎ 17, ADR-052 — หัวข้อ "ไฟล์ (S3) และ CDN"): ตั้ง `S3_*` และ `KYC_S3_BUCKET` (bucket private คนละตัวกับ `S3_BUCKET`) บน server/worker แล้ว `check:go-live` ผ่าน
    (FAIL เมื่อไม่ตั้ง `S3_BUCKET`); ตรวจด้วยมือว่า bucket private เปิดจาก URL สาธารณะไม่ได้: R2 → bucket private → Settings แสดง r2.dev = Disabled และไม่มี Custom Domain;
    export สินค้าในหน้า admin → ลิงก์ดาวน์โหลดเป็น presigned URL ของ `r2.cloudflarestorage.com` (ไม่ขึ้นต้นด้วย `S3_FILE_URL`) และเปิดได้, ตัด query string (ลายเซ็น) ออกแล้วเปิดซ้ำ → ต้องได้ 400/403;
    `<S3_FILE_URL>/private/<key เดียวกัน>` → ต้องได้ 404; import CSV สินค้า 1 ไฟล์ผ่าน (CORS ของ bucket private ถูก); อัปรูปสินค้า → URL ขึ้นต้นด้วย `S3_FILE_URL` และเปิดได้
21. reverse proxy (หัวข้อ "Reverse proxy และ Cloudflare (spec 13)"): POST body 2 MB ไป path อื่นของ backend → 413; ไป `/affiliate/me/payee/documents/*` และ `POST /admin/uploads` ไม่ถูกตัดที่ proxy (ไม่มี auth → ได้ 401 — ไม่ใช่ 413);
    POST body 2 MB ไป `/admin/uploads/presigned-urls` → 413 (ข้อยกเว้นเป็น path ตรงตัวเท่านั้น);
    POST body 2 MB ไปหน้าอื่นของ storefront เช่น `/th/affiliate/programs` → 413; POST body 2 MB ไป `/th/affiliate/profile`, `/th/affiliate/register` และ `/th/affiliate/line/complete` ต้องไม่ได้ 413 จาก proxy
    (`head -c 2097152 /dev/zero | curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'Content-Type: application/octet-stream' --data-binary @- https://<storefront>/th/affiliate/profile` — status ใดก็ได้ที่ไม่ใช่ 413)
    และ `/th/affiliate/profile/x`, `/th/affiliate/PROFILE` → 413 (ข้อยกเว้นเป็น path ตรงตัว);
    แล้วอัปเอกสารผ่านหน้าโปรไฟล์จริงขนาด ~5 MB ด้วย**ภาพทดสอบสังเคราะห์เท่านั้น** (ห้ามใช้บัตรประชาชน/สมุดบัญชีจริงของใคร — เช่น `magick -size 1500x1100 xc: +noise Random -depth 8 kyc-n3-synthetic.png` ได้ PNG ~5 MB; ตรวจ `ls -l` ว่า 2–10 MB)
    กับ affiliate ทดสอบที่สร้างเฉพาะข้อนี้ (ไม่ใช่ตัวของข้อ 19, บันทึกข้อมูลผู้รับเงินแล้ว, **ไม่กด Verify**) → ขึ้น "อัปโหลดแล้วเมื่อ …" ทั้งสองช่อง;
    **ล้างหลังตรวจ** (ระบบไม่มี API ลบ affiliate/เอกสาร — ไม่ให้ไฟล์ค้างใน bucket private ของ production): (ก) admin → Affiliates → affiliate ทดสอบ → Suspend (จดค่า affiliate id ไว้)
    (ข) Cloudflare R2 → bucket `KYC_S3_BUCKET` → Objects → ค้น prefix `private/affiliate-kyc-<affiliate_id>-` → ลบทุก object ที่ขึ้นมา (key = `private/affiliate-kyc-<affiliate_id>-<kind>-<ulid>.<ext>`)
    (ค) ค้น prefix เดิมซ้ำต้องไม่เหลือ object และลบไฟล์ภาพสังเคราะห์ในเครื่อง — แถว profile ของ affiliate ทดสอบยังอ้าง file id เดิม (เปิดเอกสารใน admin ได้ error) ซึ่งยอมรับได้เพราะถูก Suspend แล้ว; `/_next/static/*` ไม่ถูกทับ: `curl -sI https://<storefront>/_next/static/chunks/<ไฟล์ใดก็ได้>.js` → `Cache-Control: public, max-age=31536000, immutable`
22. storefront รับ request ผ่าน Cloudflare เท่านั้น (spec 13 กฎ 16 — `CF-Connecting-IP`): DNS ของโดเมนหน้าร้านเป็น Proxied และยิงตรงที่ origin ไม่ได้ —
    `curl --resolve <โดเมนหน้าร้าน>:443:<IP ของ origin> -H "CF-Connecting-IP: 203.0.113.9" https://<โดเมนหน้าร้าน>/th` ต้อง timeout/ถูกปฏิเสธ (Tunnel: origin ไม่มี port สาธารณะ; allowlist: IP ที่ไม่ใช่ Cloudflare ถูก firewall ตัด)
23. ตั้งอัตราหักภาษี ณ ที่จ่ายตามที่นักบัญชียืนยัน (spec 12 กฎ 43, XP-N19 — ใช้ทั้งทางถอนผ่าน Xendit และ payout manual): หน้า admin Affiliate ส่วนค่าธรรมเนียมถอน
    (`POST /admin/affiliate/settings` key `withdrawal_wht_rate` เป็นเปอร์เซ็นต์ 0–35 ทศนิยม ≤ 2; `"0"` ได้ถ้านักบัญชีให้จัดการนอกระบบ) — ไม่ตั้ง = affiliate ถอนไม่ได้และแอดมินสร้าง payout manual ไม่ได้
    (`AFFILIATE_WHT_RATE_REQUIRED`); `check:go-live` FAIL จนกว่าจะตั้ง; อัตราที่ตั้งมีผลกับ payout ที่สร้างหลังจากนั้นเท่านั้น (payout เดิมเก็บ snapshot)

## หลัง go-live
- widget `order-refund-blocked` (PAY-10) ขึ้นบนสุดของหน้า order ผ่าน system default layout ของ zone `order.details` (migration script
  `order-refund-blocked-layout.ts`) — แอดมินที่บันทึก layout ส่วนตัว (Personal) ของหน้า order ไว้ก่อน PAY-10 จะเห็นตาม layout ของตัวเอง
  (widget อยู่ท้ายคอลัมน์หลักใต้ Payments) ให้ reset layout ส่วนตัวของแอดมินคนนั้นกลับเป็นค่าเริ่มต้น (OPS-35, re-review #471):
  dashboard 2.22.1 ไม่มีปุ่ม reset — ใช้ทางใดทางหนึ่ง
  (1) แอดมินคนนั้นเปิดหน้า order → ปุ่ม "Customize layout" (ไอคอนบน top bar) → "Customize page" → เลือก "Personal" → ลาก `order-refund-blocked` ขึ้นบนสุด → Save;
  (2) ล้าง layout ส่วนตัวทั้งหน้า (กลับไปใช้ default ของระบบ): ด้วย session ของแอดมินคนนั้นเรียก `DELETE /admin/layouts/order.details/configuration`
  (route ของ Medusa — `clearLayoutConfigurationWorkflow`; ลบเฉพาะของ user ที่เรียก ไม่แตะ default ของระบบ)
  แล้ว reload หน้า order ที่มี return/claim/exchange/edit ค้าง ว่า widget อยู่บนสุด

## ลำดับ release (backend ก่อน storefront)
ใช้ทุก release และ**บังคับ**เมื่อ migration หรือ field ของ search index เปลี่ยน (เช่น `PRICE_CURRENCIES`, spec 01 กฎข้อ 15):
1. `medusa db:migrate` (compose prod: service `migrate` รันก่อน server/worker ด้วย `service_completed_successfully`)
2. รีสตาร์ต backend ทั้ง server และ worker ด้วย image ใหม่ — search index ถูก reindex ตอนบูต
3. ตรวจว่า index มี field ใหม่แล้ว: `POST /store/search` (query ว่าง) คืน hit ที่มี field นั้น (เช่น `min_price_thb`)
4. จึงปล่อย storefront (compose prod: storefront รอ server `service_healthy` — แต่ healthy ไม่ได้แปลว่า reindex เสร็จ จึงต้องทำข้อ 3)
ปล่อย storefront ก่อนข้อ 3 → หน้า `/store` query field ที่ยังไม่มีใน index

## อัปเกรด/ย้อนกลับ Medusa
ใช้ทุกครั้งที่ bump `@medusajs/*` (ADR-039 ข้อ 5, spec 07 กฎข้อ 29) ต่อจากหัวข้อ "ลำดับ release"

**ก่อน migrate ทุกครั้ง** ถ่าย snapshot DB ก่อน `medusa db:migrate` ตาม `docs/ops/database.md` หัวข้อ "Backup และ restore ของ Postgres"
(managed Postgres: snapshot ของ provider; compose: `pg_dump` ตามหัวข้อย่อย "Backup รายวัน") แล้วจดชื่อไฟล์/เวลาไว้ — migration ของ Medusa
ไม่มี down ที่รองรับ การย้อนกลับจึงต้องใช้ snapshot นี้ และข้อมูลหลังเวลา snapshot ต้องตามแก้ตาม `database.md` หัวข้อย่อย "Restore" ข้อ 8

**ก่อน deploy 2.22.7 ขึ้นไปครั้งแรก (จาก ≤ 2.22.6)** Medusa 2.22.7 (#17514) ปฏิเสธ `max_quantity` ว่างของ promotion ที่ allocation `each`/`once`
(2.22.1 รับ `null` ได้) — promotion เดิมแบบนั้นยังใช้ได้ แต่**แก้ใน admin/API ไม่ได้**จนกว่าจะตั้งค่า ตรวจบน DB production ก่อน deploy:
```sql
SELECT p.id, p.code, m.allocation
FROM promotion p
JOIN promotion_application_method m ON m.promotion_id = p.id
WHERE m.allocation IN ('each', 'once') AND m.max_quantity IS NULL
  AND p.deleted_at IS NULL AND m.deleted_at IS NULL;
```
ว่าง → deploy ได้; มีแถว → แยกตามคอลัมน์ `allocation` (หลังถ่าย snapshot; `GB-*` แก้ใน admin ไม่ได้เพราะ guard ของ GB-25 จึงใช้ SQL) แล้วรัน SELECT ซ้ำให้ว่าง
- `each` + `null`: Medusa คิดส่วนลดเป็น 1 ชิ้นต่อ line (`max_quantity ?? 1`) → ตั้งเท่าพฤติกรรมเดิม `UPDATE promotion_application_method SET max_quantity = 1 WHERE allocation = 'each' AND promotion_id IN (<id ที่พบ>);`
  (ถ้าตั้งใจให้ลดมากกว่า 1 ชิ้น ให้ owner กำหนดตัวเลขแทน 1) — ต้นแบบซื้อกลุ่ม `GBT-*` ที่ยังว่าง `createGroupWorkflow` clone เป็น 1 ให้เอง (OPS-44)
- `once` + `null`: Medusa คิดโควตาเป็น 0 = **ไม่ลดเลย** (`remainingQuota = maxQuantity ?? 0`) จึงไม่มีค่าที่เท่าเดิม → owner ตัดสินว่าจะตั้งจำนวนชิ้นเอง
  (`UPDATE … SET max_quantity = <จำนวนที่ owner กำหนด> WHERE promotion_id = <id>`) หรือปิด promotion นั้น — ต้นแบบ `GBT-*` แบบนี้สร้างกลุ่มไม่ได้
  (`createGroupWorkflow` ตอบ error ให้ตั้ง `max_quantity`) จนกว่าจะตั้งค่า

**ข้อมูลที่ migrate ตอนขึ้น 2.23.x (OPS-47, ภาคผนวก ADR-009)** Promotion module 2.23 ไม่ตัด rule `ne` ที่ attribute ไม่อยู่ใน context →
rule exclusivity ของ flash เปลี่ยนจาก `exclusivity.code_applied ne "true"` เป็น `eq "false"` migration script
`src/migration-scripts/exclusivity-rule-eq-false.ts` แปลงให้เองตอน `medusa db:migrate` (service `migrate` ของ compose) — ไม่ต้องรันมือ,
รันครั้งเดียวต่อ DB (Medusa บันทึกใน `script_migrations`) และรันซ้ำได้ ตรวจหลัง migrate (ต้องได้ `eq`/`false` ทุกแถว):
```sql
SELECT r.id, r.operator, v.value
FROM promotion_rule r
JOIN promotion_rule_value v ON v.promotion_rule_id = r.id
WHERE r.attribute = 'exclusivity.code_applied' AND r.deleted_at IS NULL AND v.deleted_at IS NULL;
SELECT script_name, finished_at FROM script_migrations WHERE script_name LIKE '%exclusivity-rule-eq-false%';
```
พบ `ne`/`true` → ยังไม่ได้รัน migrate ของ image ใหม่ (flash จะซ้อนกับ code ใน draft order/order edit) — รัน `medusa db:migrate` อีกครั้ง
ย้อนกลับไป image ก่อน OPS-47: restore snapshot ตามขั้น "ย้อนกลับ" ด้านล่างได้ rule เดิม `ne "true"` คืนมาจาก snapshot (ไม่ต้องแปลงเอง)
ถ้ายังมี rule `eq "false"` ค้างอยู่กับโค้ดเก่า (เช่น promotion ที่สร้างหลัง snapshot): cart ยังได้/ไม่ได้ flash ถูกต้อง (2.22.x ประเมิน `eq` กับ
context `"true"`/`"false"` ได้ปกติ) แต่ widget ของ FS-5 ในโค้ดเก่ารู้จักแค่ `ne "true"` จะเตือนว่าขาด rule และการบันทึก config จะเพิ่ม rule
`ne "true"` ซ้อนอีกตัว — ลบ rule `eq "false"` ของ promotion นั้นด้วย SQL/admin API ก่อนบันทึก config บนโค้ดเก่า

**bump ที่ BullMQ ไม่เปลี่ยน major** (เช่น 2.22.1 → 2.22.7 ยังเป็น bullmq 5.13.0): deploy ตามหัวข้อ "ลำดับ release" ได้ตามปกติ
ย้อนกลับ = revert merge commit ใน develop เป็น PR, deploy image เดิม และ restore snapshot ถ้า migration ใหม่ทำให้ image เดิมใช้ไม่ได้ — Redis ไม่ต้องทำอะไร

**bump ที่ BullMQ เปลี่ยน major** (2.22.x → 2.23.x: bullmq 5.13.0 → 6.7.6, ioredis 5 → 6) — เหตุผล:
BullMQ 6 ไม่รองรับ repeatable job แบบเก่า (ใช้ Job Scheduler แทน — migration guide v5→v6 ของ BullMQ) Medusa 2.23.x ย้ายของเดิมเองตอนบูต (กลไกอยู่ในขาไปข้อ 4)
และ `jobId` ที่มี `:` จะถูกเก็บเป็น `|` (BullMQ 6 ไม่รับ `:` ใน custom id — `workflow-orchestrator-storage.ts` `getJobId` และ `event-bus-redis.ts`)
ส่วน bullmq 5.13 ไม่รู้จัก Job Scheduler และหา job ด้วย id `:` เท่านั้น ถ้ารุ่นเก่ากับรุ่นใหม่รันพร้อมกันหรือย้อนกลับไปทับ Redis เดิม
schedule/retry/timeout ของ workflow จะซ้ำหรือหาย
- ขาไป
  1. หยุด server และ worker **ทุก instance พร้อมกัน** — ห้าม rolling deploy: compose `docker compose -f docker-compose.prod.yml --profile storefront stop storefront server worker`
     (หยุด storefront ด้วยแบบ `database.md` "Restore" ข้อ 1 — ถ้าเปิด storefront ไว้ ลูกค้าจะเจอ error ตลอด downtime)
  2. ถ่าย snapshot DB (ข้างบน) หลังหยุดแล้ว จึงไม่มี order/payment ที่เข้ามาหลัง snapshot
  3. deploy image ใหม่ทั้ง server และ worker พร้อมกัน: compose `docker compose -f docker-compose.prod.yml up -d --wait server worker`
     (service `migrate` รันก่อน) แล้วทำ "ลำดับ release" ข้อ 3–4 ก่อนเปิด storefront
  4. ไม่ล้าง Redis ในขาไป (ล้างแล้ว retry/timeout ของ workflow ที่ค้าง, event ที่ยังไม่ประมวลผล เช่นอีเมล order และ session ของทุกคนหาย) แต่**ต้องตรวจหลังบูต**
     เพราะ CI เริ่มจาก Redis ว่างเสมอ จึงไม่เคยทดสอบการย้ายข้อมูลเดิม — กลไกของ 2.23.x (`workflow-orchestrator-storage.ts`):
     - queue `medusa-workflows`: `removeAllRepeatableJobs` ลบ repeatable ทั้งหมดตอนบูต; queue `workflows-cleaner`: ลบทั้งหมดยกเว้น `clear-expired-executions` แล้ว `upsertJobScheduler` ตัวนั้นใหม่
     - queue `medusa-workflows-jobs` (scheduled job ใน `src/jobs/` ทั้ง 5 ตัว) ไม่ถูกล้าง แต่ถูกย้ายแบบทับที่: `schedule()` เรียก `upsertJobScheduler("schedule_job-<name>")`
       ด้วย id เดียวกับ key repeatable ที่ 2.22.x เขียนไว้ และ `addJobScheduler-11.lua` ของ BullMQ 6.7.6 ลบ delayed job `repeat:<id>:<millis>` ตัวเก่าแล้วเขียน hash ใหม่ (มี field `ic`)
     - job ที่ค้างด้วย id `:` ยังหาเจอผ่าน `getLegacyJobId`

     ตรวจด้วย `redis-cli` (compose: `docker compose -f docker-compose.prod.yml exec -T redis redis-cli …`; prefix เริ่มต้น `bull` — เราไม่ตั้ง prefix)
     - `ZRANGE bull:medusa-workflows-jobs:repeat 0 -1` = `schedule_job-affiliate-maturity`, `schedule_job-evoucher-daily`, `schedule_job-group-buy-deadline`,
       `schedule_job-refund-failure-scan`, `schedule_job-xendit-payout-reconcile` ครบ 5 ตัวและไม่มีอย่างอื่น
     - `HGET bull:medusa-workflows-jobs:repeat:schedule_job-group-buy-deadline ic` ไม่ว่าง (BullMQ 6 เขียน `ic` เฉพาะ Job Scheduler)
     - `ZRANGE bull:workflows-cleaner:repeat 0 -1` = `clear-expired-executions` ตัวเดียว
     - `ZRANGE bull:medusa-workflows:repeat 0 -1` ว่าง
     - log ของ worker ไม่มี `Legacy repeatable job metadata`

     ข้อใดไม่ผ่าน → หยุด server และ worker ทุก instance → `redis-cli FLUSHALL` → `docker compose -f docker-compose.prod.yml up -d --wait server worker`
     (scheduled job ลงทะเบียนใหม่เองตอนบูต; ผู้ใช้ต้อง login ใหม่ และ retry/event ที่ค้างหาย — ตามแก้ตาม `database.md` "Restore" ข้อ 8) แล้วตรวจซ้ำ
- **ห้าม downgrade** (deploy image เดิมทับ Redis เดิม) หลังรุ่นใหม่เริ่มทำงานแล้ว — ต้องย้อนกลับตามลำดับนี้เท่านั้น
- ย้อนกลับ
  1. หยุด server และ worker **ทุก instance พร้อมกัน** (คำสั่งเดียวกับขาไปข้อ 1)
  2. restore snapshot ที่ถ่ายก่อน migrate (ขาไปข้อ 2) ตาม `database.md` หัวข้อย่อย "Restore" ข้อ 2–4
  3. ล้าง Redis ทั้ง instance: compose `docker compose -f docker-compose.prod.yml exec -T redis redis-cli FLUSHALL`
     (managed Redis: flush ผ่าน console ของ provider) — queue, schedule, lock, cache และ session หายหมด ลูกค้าและแอดมินต้อง **login ใหม่**
     และ event/job ที่ยังไม่ประมวลผลหาย (ตามแก้ตาม `database.md` หัวข้อย่อย "Restore" ข้อ 8)
  4. deploy image เดิม (tag release ก่อนขั้น 2.23.x) ทั้ง server และ worker แล้วทำ "ลำดับ release" ข้อ 3–4 และ revert merge commit ใน develop เป็น PR
- dev/server ทดสอบ: หลัง pull ขั้น 2.23.x ให้หยุด backend และ worker → ล้าง Redis (`docker compose exec -T redis redis-cli FLUSHALL`) → start backend และ worker ใหม่
  (มีผลเฉพาะที่รันแบบ production ซึ่งใช้ Redis — `medusa develop` และ jest ใช้ module in-memory ตามหัวข้อ "Redis modules")
- ค้น job ใน BullMQ ด้วยมือ (เช่น `redis-cli`): ตั้งแต่ 2.23.x `jobId` ที่มี `:` ถูกเก็บเป็น `|` เช่น `retry:<workflow>:<transaction>:…` → `retry|<workflow>|<transaction>|…`
- Redis ที่ใช้ TLS: `REDIS_URL` ต้องเป็น `rediss://` (หัวข้อ "Redis modules")

## bump `@geothai/core` (spec 13 กฎ 23)
ข้อมูลที่อยู่ไทย (ตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์) มาจาก `@geothai/core` (ADR-053) — backend ใช้ตรวจตอนบันทึก, storefront ใช้ค้นในฟอร์ม; ใช้ทุกครั้งที่ bump package นี้
1. pin เวอร์ชันตรงตัวเดียวกันใน `apps/backend/package.json` และ `apps/storefront/package.json` แล้ว bump พร้อมกันใน PR เดียว (unit static ตรวจว่าเท่ากัน — สองฝั่งต่างกัน = ผลค้นกับผลตรวจไม่ตรงกัน)
2. รัน `python3 -I tools/thai-address/compare-dataset.py <dataset เดิม> <dataset ใหม่>` (รับ path ของ dataset สองชุดเป็น argument ไม่ดาวน์โหลดเอง — script ย้ายจาก scratchpad ใน task KYC-11
   ซึ่งต้องทำใน PR ที่ bump ครั้งแรก) แล้วแนบผลสรุปใน PR: จำนวนตำบล, แถวที่หาย, รหัสไปรษณีย์ที่เปลี่ยน
3. แก้บรรทัด dataVersion ใน `NOTICE` ที่ root ให้ตรงค่า `dataVersion` ที่ export จาก `@geothai/core` เวอร์ชันใหม่ (unit static ตรวจว่า `NOTICE` ตรงกับ package ที่ติดตั้ง) และตรวจ NOTICE ของ package ว่าแหล่งข้อมูล/license ไม่เปลี่ยน
4. หลัง deploy (backend ก่อนตามหัวข้อ "ลำดับ release") หา profile ที่ชุดที่อยู่ไม่อยู่ใน dataset ใหม่ — ที่อยู่ที่บันทึกแล้วยังใช้ได้ตามเดิม (ไม่ตรวจซ้ำ — กฎ 4; `missing` ไม่มี `address`
   และสถานะการตรวจไม่เปลี่ยน) งานนี้มีไว้ให้แอดมินแจ้ง affiliate ถ้าต้องแก้ที่อยู่ให้ตรงชื่อใหม่ (ทำผ่านหน้าโปรไฟล์ของ affiliate เอง — แอดมินแก้แทนไม่ได้):
   (ก) ชุดที่อยู่ที่ใช้อยู่ (เฉพาะ 4 ช่องของพื้นที่ ไม่มีชื่อ/บ้านเลขที่/เบอร์):
   ```sql
   SELECT DISTINCT subdistrict, district, province, postal_code
   FROM affiliate_payee_profile
   WHERE address_manual = false AND deleted_at IS NULL;
   ```
   (ข) ตรวจแต่ละชุดด้วย `isValidThaiAddress` ของ wrapper backend (`src/modules/affiliate/utils/thai-address.ts` — ตัวเดียวกับที่ใช้ตอนบันทึก) ด้วย script ของ KYC-11 ใน container ของ backend
   — script รายงานเฉพาะ affiliate id ของ profile ที่ชุดไม่ผ่าน ห้ามพิมพ์ชื่อ/ที่อยู่ลง log/ticket
   (ค) script หา affiliate id ของชุดที่ไม่ผ่านด้วย:
   ```sql
   SELECT affiliate_id
   FROM affiliate_payee_profile
   WHERE address_manual = false AND deleted_at IS NULL
     AND (subdistrict, district, province, postal_code) IN (('<ตำบล>', '<อำเภอ>', '<จังหวัด>', '<รหัส>'));
   ```
   (ง) แอดมินแจ้ง affiliate ตาม affiliate id ที่ได้; profile ที่ `address_manual = true` ไม่เกี่ยว (ไม่ได้ตรวจกับ dataset)

## เงินถูกตัดแต่ไม่มี order (ADR-015)
ที่มา: Medusa 2.22.1 ลบ payment session ได้แม้ PaymentIntent (PI) `succeeded` แล้ว (ADR-015, spec 06 กฎข้อ 7) guard บน
`POST /store/payment-collections/:id/payment-sessions` ตอบ 409 `PAYMENT_ALREADY_COMPLETED` แทนการลบ แต่ยังเหลือ race สั้นๆ ที่ owner ยอมรับ
ops ทำตามหัวข้อนี้ด้วยมือ — payment ที่มีอยู่ใน Medusa refund ด้วย script `refund-orphan-payment` ซึ่งเรียก `refundPaymentsWorkflow` ของ Medusa
(ADR-015 ภาคผนวก 2) ระวัง: Medusa เองอาจ refund ให้แล้วเมื่อ complete cart ล้มหลัง capture (ดูหัวข้อ "ไม่มี alert" ข้อ 3)
ใช้ Stripe account แยกต่อ environment (test/staging/prod) ไม่เช่นนั้น webhook ของ environment อื่นทำให้ alert ผิด

### มี alert `PAYMENT_WEBHOOK_SESSION_NOT_FOUND`
subscriber `apps/backend/src/subscribers/payment-webhook-orphan.ts` เขียน log ระดับ error หนึ่งบรรทัดขึ้นต้นด้วย
`PAYMENT_WEBHOOK_SESSION_NOT_FOUND` (มี `provider`, `session_id`, `amount`, `payment_intent`) และส่งอีเมลหา `OPS_ALERT_EMAIL`
(ไม่ตั้ง env = มีแต่ log พร้อม warning — ตั้งค่าใน env ของ server และ worker) Medusa ลบ session แบบ hard delete จึงไม่มี
`payment_collection_id`/`cart_id` ใน alert — ใช้อีเมลลูกค้าใน Stripe แทน
`provider` ใน alert คือ path ของ webhook endpoint (`stripe_stripe` เสมอ — ADR-023) ไม่ใช่ provider ของ session อย่าใช้ตัดสินว่าเป็นบัตรหรือ PromptPay
— ดู `payment_method_types` ของ PI ใน Stripe Dashboard จากค่า `payment_intent`
1. ค้นหา PI ใน Stripe dashboard ด้วยค่า `payment_intent` จาก alert (account และ mode ให้ตรงกับ environment) ตรวจว่า `succeeded`,
   จำนวนเงิน และ `metadata.session_id` ตรงกับ alert จดอีเมลลูกค้าจาก billing details — ดู Refunds ของ PI ก่อนเสมอ (PI ยังแสดง `succeeded`
   แม้ refund ครบแล้ว) ถ้า refund ครบแล้ว ข้ามข้อ 3 ไปแจ้งลูกค้าและบันทึก incident
2. ยืนยันว่าไม่มี order อ้าง PI นี้: `GET /admin/payments?payment_session_id=<session_id>` ต้องได้ `payments: []` (ไม่มี payment ใน Medusa
   = ไม่มี order) และใน admin → Orders ค้นด้วยอีเมลลูกค้าช่วงเวลาเดียวกัน ไม่พบ order ที่ payment อ้าง PI นี้ — ถ้าพบ order **หยุด** ไม่ต้อง refund
   ถ้าได้ payments ไม่ว่าง (เช่น compensation ของ `completeCartWorkflow` ลบ session เดิมแล้วสร้าง session ใหม่ทั้งที่ refund ล้มเงียบ → payment captured
   ค้างอยู่ใน Medusa) → ทำตามหัวข้อ "ไม่มี alert" ข้อ 3–4 (ตรวจก่อน refund + script `refund-orphan-payment`) **ห้ามใช้ Stripe dashboard**
3. refund เต็มจำนวนใน Stripe dashboard (หน้า PI → Refund) — ใช้ได้เฉพาะเมื่อข้อ 2 ได้ `payments: []` (PI ไม่มี payment ใน Medusa — session ถูกลบ script จึงหา payment
   ไม่ได้) ตามข้อยกเว้นของ spec 06 กฎข้อ 4 ใน ADR-015
4. แจ้งลูกค้า (อีเมลจากข้อ 1): การชำระไม่สำเร็จเป็นคำสั่งซื้อ คืนเงินเต็มจำนวนแล้ว cart ยังอยู่ สั่งซื้อใหม่ได้
5. บันทึก incident: PI, `session_id`, จำนวนเงิน, อีเมลลูกค้า, เวลาใน alert, เวลา refund และผู้ทำ

### ไม่มี alert: payment captured แต่ collection ไม่ผูก order (ลูกค้าแจ้งว่าถูกตัดเงินแล้วไม่มี order)
กรณีที่ guard ตอบ `PAYMENT_ALREADY_COMPLETED` แล้ว (Medusa มี payment captured บน payment collection ของ cart ที่ยังไม่ complete) แต่ webhook
ไม่มาหรือ complete cart ล้ม และลูกค้าปิดหน้าไปก่อน — session ยังอยู่จึงไม่มี alert
1. ค้นหา PI ใน Stripe dashboard ด้วยอีเมลลูกค้า (`succeeded`) แล้ว `GET /admin/payments?payment_session_id=<metadata.session_id ของ PI>` ต้องพบ
   payment captured และใน admin → Orders ไม่มี order ของลูกค้าที่ payment อ้าง PI นี้
2. ให้ลูกค้า login แล้วเปิดหน้า checkout ของ cart นั้นอีกครั้งที่ขั้น review (`/<country>/checkout?step=review`) แล้วกดปุ่มชำระ PromptPay —
   storefront เรียก `POST /store/carts/:id/complete` ของ Medusa เป็นทางสำรอง (spec 06 AC-12b) ได้ order แล้วไปหน้า order confirmed
   (ห้ามให้ลูกค้าเปลี่ยนวิธีชำระหรือสแกน QR ใหม่)
3. complete ไม่ได้ (กดแล้วยังค้างที่หน้ารอสร้าง order) → **ตรวจก่อน refund**: `completeCartWorkflow` ของ Medusa 2.22.1 มี
   `compensatePaymentIfNeededStep` ที่ refund payment ที่ captured ให้อัตโนมัติเมื่อ complete ล้มหลัง capture (refund มี note
   "Refunded due to cart completion failure") — ดู `refunds` จาก `GET /admin/payments/:id` (id จากข้อ 1) และส่วน Refunds ของ PI
   ใน Stripe dashboard (ดูอย่างเดียว) ถ้า refund ครบจำนวนแล้ว ข้ามข้อ 4
4. ยังไม่ refund → รันบน container ของ server หรือ worker (env เดียวกับ production):
   `npx medusa exec ./src/scripts/refund-orphan-payment.ts <payment_id>` — refund ส่วนที่เหลือผ่าน `refundPaymentsWorkflow` ของ Medusa
   (provider เรียก Stripe ให้ และบันทึก refund ใน Medusa) รันซ้ำได้ (refund ครบแล้วจะข้าม); script ปฏิเสธ payment ที่ยังไม่ captured และ
   payment ที่ผูก order แล้ว (ใช้ refund ใน admin ของ order แทน) ด้วย exit ≠ 0; ถ้า script แจ้งว่า refund ไม่สำเร็จ ดู log ของ provider
   และ `refunds` อีกครั้ง (อาจชนกับ refund อัตโนมัติที่เกิดพร้อมกัน — Medusa กันไม่ให้ refund เกินยอดที่ capture) แล้วรันใหม่
   — `POST /admin/payments/:id/refund` ใช้ไม่ได้ เพราะ `refundPaymentWorkflow` ต้องมี order ผูกกับ payment collection ห้าม refund ใน Stripe dashboard
   (Medusa จะไม่รู้ว่า refund แล้ว: Stripe provider 2.22.1 ไม่รับรู้ `charge.refunded`)
5. ปิดทางที่ cart เดิมจะถูก complete ทีหลังด้วย payment ที่ refund แล้ว:
   - ให้ลูกค้า logout ก่อน (storefront ลบ cookie ของ cart เดิม) แล้วค่อย login เริ่ม cart ใหม่ — ห้ามกลับไปกดชำระบน cart เดิม
     (storefront จะเรียก complete กับ session ที่ authorized ตาม AC-12b)
   - Stripe retry webhook ที่ส่งไม่สำเร็จได้นานถึง 3 วัน (live mode) → `payment_intent.succeeded` ที่มาช้าจะ complete cart นี้ได้ ops เฝ้า
     admin → Orders (อีเมลลูกค้า / PI นี้) ทุกวันจนพ้นช่วง retry ถ้ามี order อ้าง PI ที่ refund แล้ว: **ห้าม fulfill**, ติด note ใน order แล้ว
     escalate ให้ owner — **ห้าม cancel** order ใน admin เพราะ `cancelOrderWorkflow` จะ refund payment ผ่าน provider อีกรอบ
6. แจ้งลูกค้าและบันทึก incident เหมือนหัวข้อก่อน (เพิ่ม payment id, ผลของข้อ 3–4 และวันที่พ้นช่วง retry)

### guard fail closed ถาวร (retrieve PI ไม่ได้)
อาการ: ลูกค้าที่ cart มี session Stripe เดิมสร้าง session ใหม่ไม่ได้ทุกครั้ง (ไม่ใช่ 409 แต่เป็น error 5xx) และ log ของ backend มี error ของ Stripe
provider ตอนอ่าน PI เดิม — guard ไม่ลบ session ที่ไม่รู้สถานะ (ADR-015 A ข้อ 3) จึงค้างจนกว่าจะอ่าน PI ได้
1. Stripe ล่มชั่วคราว (ดู status.stripe.com) → ไม่ต้องแก้ ลูกค้าลองใหม่ได้เมื่อ Stripe กลับมา
2. key ผิด account/mode (`No such payment_intent`, authentication error) → แก้ `STRIPE_API_KEY` ให้เป็น account/mode ที่สร้าง PI นั้นแล้ว restart
   server และ worker จากนั้นลูกค้าลองใหม่
3. PI อ่านไม่ได้จริง (เช่น account เดิมเลิกใช้): ตรวจใน Stripe dashboard ของ account เดิม (ถ้าเข้าได้) ว่าไม่มี PI ที่ `succeeded` ของลูกค้า
   (ถ้ามี → ทำตามหัวข้อ "มี alert" ข้อ 3–5) แล้วให้ลูกค้าเริ่ม cart ใหม่: logout (storefront ลบ cookie ของ cart เดิม) → login → เพิ่มสินค้า
   แล้ว checkout ใหม่ cart เดิมค้างไว้โดยไม่มีผล
- Medusa 2.22.1 ไม่มี route ลบ payment session; `POST /admin/payment-collections/:id/payment-sessions` และ `paymentModule.deletePaymentSession`
  (เช่นผ่าน script `medusa exec`) ก็ cancel PI เดิมผ่าน provider ก่อนลบ จึงล้มด้วยสาเหตุเดียวกัน — วิธีที่ใช้ได้โดยไม่เขียนโค้ดใหม่คือให้ลูกค้าเริ่ม cart ใหม่ (ข้อ 3) — และห้ามใช้ route นี้กับ session ที่ PI `succeeded` (ลบ session ที่ชำระแล้ว = ปัญหาเดิมของ
  ADR-015) ห้ามแก้ตาราง payment ใน DB ตรง

### group buy: เงินเข้าแต่ไม่มี order (alert `GROUP_BUY_PAID_WITHOUT_ORDER`)
subscriber `apps/backend/src/subscribers/group-buy-payment-captured.ts` (GB-5, spec 04) เขียน log ระดับ error ขึ้นต้นด้วย `GROUP_BUY_PAID_WITHOUT_ORDER`
(`reason`, `membership_id`, `order_id`, `payment_id`, `amount`, `error`) และส่งอีเมลหา `OPS_ALERT_EMAIL` ครั้งเดียวต่อ membership + เหตุ
(idempotency key `<membership_id>:<reason>` — membership เดียวอาจได้ 2 ฉบับถ้าเจอทั้งสองเหตุ) subscriber อ่านสถานะใหม่ก่อนส่งและข้าม (log info
`GROUP_BUY_PAID_WITHOUT_ORDER skipped`) ถ้าไม่ใช่เงินค้างแล้ว (GB-9 กฎข้อ 25)
0. **ขั้นแรกเสมอ** — ตรวจว่า order ยังเป็น draft และ membership ยังไม่ `paid`: เปิด order ด้วย URL ตรง `/app/orders/<order_id>` ใน admin
   (draft order ไม่อยู่ในรายการ Orders) ดูว่ายังเป็น draft และดูสถานะ membership ในหน้าแคมเปญ group buy ของ admin
   (`reason=membership_cancelled`: membership ต้องยัง `cancelled`) — ถ้าไม่ใช่ ถือว่า alert ผิด ปิด incident ห้าม refund
   (order ที่แปลงสำเร็จแล้วคือคำสั่งซื้อปกติของลูกค้า)

payment มีอยู่ใน Medusa และผูกกับ draft order ของกลุ่มแล้ว จึง refund ผ่าน admin ของ Medusa ได้ (`POST /admin/payments/<payment_id>/refund` /
ปุ่ม Refund ในหน้า order) — **ห้าม refund ใน Stripe dashboard** และห้ามใช้ script `refund-orphan-payment` (script ปฏิเสธ payment ที่ผูก order)
ก่อน refund ทุกครั้งดู `refunds` จาก `GET /admin/payments/<payment_id>` ถ้า refund ครบแล้วข้ามขั้น refund
- **order ที่ถูกยกเลิกแล้ว** (`reason=membership_cancelled`): route/ปุ่ม Refund ของ admin (`refundPaymentWorkflow`) คืนเงินที่ provider **ก่อน** แล้วจึงสร้าง credit line
  ซึ่งล้มด้วย `throwIfOrderIsCancelled` — ถ้า route ตอบ error **ห้ามกดคืนซ้ำ** ให้ตรวจยอดคืนก่อนเสมอ: `refunds` ใน `GET /admin/payments/<payment_id>`
  และ Refunds ของ PI ใน Stripe dashboard (ดูอย่างเดียว) ถ้ายอดคืนครบแล้วถือว่าคืนสำเร็จ บันทึกใน incident
- `reason=convert_failed` — capture ครบแต่ `convertDraftOrderWorkflow` ล้ม (ส่วนใหญ่สต็อกไม่พอ ดู `error`) membership ยังเป็น `awaiting_payment`,
  order ยังเป็น draft และ job หมดเวลาจะไม่ยกเลิก (collection `completed`) ไม่มีการลองใหม่อัตโนมัติ
  1. เติมสต็อกได้ → เติมใน admin → Inventory แล้วแปลงด้วย Medusa admin: Draft Orders → order นั้น → Convert to order
     (`POST /admin/draft-orders/<order_id>/convert-to-order`) จากนั้นตรวจว่า order อยู่ใน Orders และ fulfill ตามปกติ — membership ของกลุ่มยังแสดง
     `awaiting_payment` (ยังไม่มีทางอัปเดตจาก admin — follow-up ใน spec 04) ให้จดใน incident
  2. เติมสต็อกไม่ได้ → refund เต็มจำนวนตามวิธีด้านบน ห้าม convert หลัง refund
- `reason=membership_cancelled` — capture มาหลัง membership ถูกยกเลิก (หมดเวลาชำระ) order ถูกยกเลิกแล้วหรือกำลังถูกยกเลิก
  subscriber **คืนเงินอัตโนมัติก่อนส่ง alert** (GB-21, ADR-024 c — `refundPaymentsWorkflow` ของ Medusa ยอดคงเหลือ note `Refunded: group buy membership cancelled`)
  และ alert มี `refund_result` ที่ตัดสินจาก `refunds` ที่อ่านใหม่หลังคืนเงิน ห้ามคืนสถานะ membership เอง
  1. `refund_result=refunded` — ตรวจ `refunds` ใน `GET /admin/payments/<payment_id>` ว่ายอดคืนรวมเท่ายอดที่ capture (มี note ข้างบน) แล้วแจ้งลูกค้าและปิด incident ไม่ต้อง refund เพิ่ม
  2. `refund_failed` (เช่น Stripe ล่ม — log warn `group-buy-refund` มีสาเหตุ) — ตรวจ `refunds` ก่อนเสมอ (เงินอาจถูกคืนไปแล้วบางส่วนหรือทั้งหมด)
     แล้ว refund ยอดที่เหลือตามวิธีด้านบนและข้อ **order ที่ถูกยกเลิกแล้ว** (route อาจตอบ error ทั้งที่คืนเงินสำเร็จ)
  3. ไม่มี `refund_result` ในเหตุนี้ = subscriber เวอร์ชันก่อน GB-21 — ทำแบบข้อ 2
แล้วแจ้งลูกค้า (อีเมลของ order) ว่าแปลงเป็นคำสั่งซื้อแล้ว/คืนเงินแล้ว และบันทึก incident (membership, order, payment, จำนวนเงิน, `reason`, การดำเนินการ, ผู้ทำ)

## log ที่ดูเหมือนคืนเงินล้มแต่สำเร็จ (OPS-32)
ที่มา: `completeCartWorkflow` ล้ม**หลัง** Stripe ตัดเงินแล้ว (เช่น flash เกินสิทธิ์ `FLASH_LIMIT_EXCEEDED`, สินค้า/e-voucher หมด, step หลัง hook ล้ม) →
Medusa 2.22.1 `compensatePaymentIfNeededStep` คืนเงินเต็มจำนวนเอง (refund note "Refunded due to cart completion failure") แล้วสร้าง payment session
ใหม่ด้วย `data` ของ session เดิม ซึ่ง Stripe ปฏิเสธ → Medusa เขียน log ระดับ error สองบรรทัด**ทั้งที่คืนเงินสำเร็จแล้ว** (ADR-025 บริบท):
- `Encountered an error when trying to recreate a payment session - [object Object] - Error: An error occurred in InitiatePayment … Invalid string: {…}`
  (ท้ายบรรทัดมีข้อมูล billing ของลูกค้า — อย่าแปะ log นี้ลง ticket/แชตสาธารณะ; หลัง OPS-33 ค่าเหล่านี้ถูกแทนด้วย `[REDACTED]`)
- `Error was thrown trying to refund payment - <payment_id> - [object Object]`

ก่อนสองบรรทัดนี้ backend เขียน warn หนึ่งบรรทัดขึ้นต้น `CART_COMPLETION_FAILED_AFTER_PAYMENT` (`apps/backend/src/workflows/hooks/paid-completion-failure.ts`)
มี `cart_id`, `payment_session_id`, `payment_id` และ `code` (code ของ error เช่น `FLASH_LIMIT_EXCEEDED`; `STEP_AFTER_VALIDATE_FAILED` = step หลัง hook ล้ม
ดู error ของ workflow ในบรรทัดถัดไป) ใช้บรรทัดนี้เป็นจุดเริ่มตรวจ ไม่ใช่สอง log ของ Medusa
1. `GET /admin/payments/<payment_id>` (id จาก warn หรือจากบรรทัด `Error was thrown trying to refund payment`) → ดู `refunds`:
   มี refund note "Refunded due to cart completion failure" และยอดรวมเท่ายอดที่ capture = คืนเงินสำเร็จ
2. ยืนยันใน Stripe dashboard (ดูอย่างเดียว): หน้า PI ของ payment นี้ส่วน Refunds มี refund เต็มจำนวน
3. **ห้าม refund ซ้ำด้วยมือ** (ทั้ง Stripe dashboard และ script `refund-orphan-payment`) เมื่อข้อ 1–2 ครบแล้ว — ปิดเป็น incident ระดับข้อมูล (cart, payment, code)
   ลูกค้าเห็นรายการตัดเงินและคืนเงินคู่กันในบัตร/แอปธนาคาร
4. ข้อ 1 ไม่มี refund หรือยอดไม่ครบ (refund ที่ provider ล้มจริง) → ทำตามหัวข้อ "เงินถูกตัดแต่ไม่มี order (ADR-015)" กรณี "ไม่มี alert" ข้อ 3–4
5. ถ้าไม่มี warn แต่มีสอง log ของ Medusa (เช่น backend เวอร์ชันก่อน OPS-32) ให้ทำข้อ 1–4 เช่นกัน; ลูกค้าที่จ่ายใหม่ใน cart เดิม → ADR-025 (PAY-9)
6. ลูกค้าแจ้งว่า "หน้าบอกคืนเงินแล้วแต่ยังไม่เห็นในแอปธนาคาร": `FLASH_*`/สต็อกไม่พอล้ม**ก่อน** authorize ใน request ของ storefront จึงคืนเงินในเส้นทางของ webhook
   (`processPaymentWorkflow` → complete ล้ม → compensation) — ข้อความ `checkout-refunded-notice` อาจขึ้นก่อน refund จริงไม่กี่วินาที (spec 03 กฎข้อ 29) ตรวจตามข้อ 1–2 อีกครั้งหลัง 1–2 นาที ก่อนทำข้อ 4
7. หลัง PAY-9 (ADR-025) ลูกค้าที่จ่ายใหม่ใน cart เดิม: payment collection **เดิม** (ที่มี payment ถูกคืน) ถูกถอด link ออกจาก cart แล้ว**ไม่มีเจ้าของ** (ไม่ผูก cart/order — ไม่เห็นในหน้า order ของ admin)
   หลักฐานการคืนเงินดูจาก payment/refund เท่านั้น: `GET /admin/payments/<payment_id>` (id จาก warn `CART_COMPLETION_FAILED_AFTER_PAYMENT`) → `refunds` และ `payment_collection_id`;
   order ใหม่ของลูกค้ามีเฉพาะ collection ใหม่ (`payment_status=captured`) — ห้ามลบ collection เดิมหรือแก้ DB ตรง ห้าม refund ซ้ำ
ตอน bump `@medusajs/*` ตรวจว่าสอง log นี้ยังเกิด (spec 07 checklist bump ข้อ 11; integration `complete-after-payment-log.spec.ts`) แล้วปรับหัวข้อนี้

## คืนเงินล้ม/ค้าง (ADR-029)
ที่มา: Medusa `refundPaymentsWorkflow` (ทางคืนเงินของ complete cart ล้มหลังตัดเงิน, admin ยกเลิก order, GB-21, script `refund-orphan-payment`)
**กลืน error** ของ provider — เขียนแค่ log `Error was thrown trying to refund payment - <payment_id> - …` (ข้อความของ 2.22.7; 2.22.1 ใช้ "…cancel payment…"
— ขึ้นต้นเหมือนบรรทัดของหัวข้อ OPS-32 ข้างบน จึงตัดสินจาก `refunds` ของ payment เสมอ ไม่ใช่จากข้อความ) ไม่มี event; Payment module เก็บแถว refund
`failed` (soft-delete) หรือ `pending` (ระหว่างรอ provider) ไว้ job `refund-failure-scan` (worker, ทุก 15 นาที, `apps/backend/src/jobs/refund-failure-scan.ts`)
ตรวจแถวย้อนหลัง 7 วัน แล้วเขียน log error ขึ้นต้นด้วย code (มี `refund_id`, `payment_id`, `amount`, `currency_code`, `provider_id`, `cart_id`/`order_id`, `note`)
และส่งอีเมล template `refund-failed` หา `OPS_ALERT_EMAIL` ครั้งเดียวต่อแถว refund (ไม่ตั้ง env → log error ซ้ำทุกรอบจนพ้น 7 วัน + warn)
เกิน 200 แถวต่อรอบ → warn `REFUND_SCAN_TRUNCATED`: job ตรวจเฉพาะ 200 แถวที่ใหม่ที่สุด (เรียง `created_at` ใหม่ก่อน — spec 06 กฎข้อ 26c) refund ที่เพิ่งล้มจึงถูกแจ้งภายในรอบเสมอ
แถวที่เก่ากว่านั้นไม่ถูกตรวจในรอบนั้น (ปกติถูกแจ้งไปแล้วในรอบก่อน แต่ถ้าล้มพร้อมกันเกิน 200 แถวใน 15 นาที แถวเก่าของชุดนั้นมีแค่ warn)
— ตรวจ refund ที่ล้ม/ค้างด้วยมือ (`GET /admin/payments/<payment_id>` ของ payment ที่มี log `Error was thrown trying to refund payment`)
อีเมลที่ส่งล้ม (Resend ล่ม/429) ถูกส่งใหม่รอบถัดไปจนสำเร็จหนึ่งฉบับ (แถว notification ที่ล้มถูก soft-delete ก่อนส่งใหม่)

### `REFUND_FAILED` — provider ปฏิเสธ refund และ payment ยังมียอดที่ไม่ถูกคืน
1. `GET /admin/payments/<payment_id>` → ดู `captures`/`refunds` ว่ายอดคงเหลือ (captured − refunded) ยังเท่าไร และหา log `Error was thrown trying to refund payment`
   ของ payment นั้นเพื่อดูสาเหตุจาก provider
2. collection **ไม่ผูก order** (`cart_id` ใน alert, `order_id` ว่าง) → script `refund-orphan-payment` ตามหัวข้อ "เงินถูกตัดแต่ไม่มี order (ADR-015)"
   (`medusa exec ./src/scripts/refund-orphan-payment.ts <payment_id>`)
3. collection **ผูก order** → Refund ใน admin ที่หน้า order (ยอดที่เหลือ)
4. Stripe ปฏิเสธซ้ำ (เช่นพร้อมเพย์ "Cannot send email" — Stripe ส่งอีเมลขอเลขบัญชีลูกค้าไม่ได้) → คืนนอก Stripe (โอนเงิน) แล้ว note ใน order (ถ้ามี)
   และบันทึก incident (payment, จำนวนเงิน, วิธีคืน, ผู้ทำ)
5. order ที่ยกเลิกแล้ว refund ล้ม: ตั้งแต่ Medusa 2.22.7 (#17748) refund ที่ล้มไม่เพิ่ม order transaction แล้ว (2.22.1 เพิ่มให้จนยอดใน order ไม่ตรงเงินจริง)
   — order ที่ refund ล้มก่อน bump ยังมี transaction เกินอยู่ ให้ note ไว้ใน order และ incident

### `REFUND_STUCK` — แถว refund `pending` ไม่ขยับเกิน 60 นาที (process ตายระหว่างรอ provider = ไม่รู้ผล)
**ตรวจ refund ของ PI ใน Stripe Dashboard ก่อน**คืนซ้ำ (กันคืนสองครั้ง): มี refund ของยอดนี้แล้ว → ไม่ต้องคืนเพิ่ม note + incident; ไม่มี → ทำตาม `REFUND_FAILED` ข้อ 2–4

### `STRIPE_REFUND_FAILED` — Stripe รับ refund แล้วล้มภายหลัง (webhook `refund.failed`/`refund.updated`, PAY-21)
Medusa **ยังแสดงว่าคืนแล้ว** (บันทึก refund `succeeded` ตอน Stripe รับ — ไม่แก้ยอดอัตโนมัติ, Q-P19) แต่เงินกลับเข้า balance ของ Stripe ลูกค้ายังไม่ได้เงิน
1. ค้น PaymentIntent (`payment_intent` ใน alert) ใน Stripe Dashboard → ดู refund (`refund_id`) และ `failure_reason` (เช่นบัตรถูกยกเลิก/ปิดบัญชี)
2. ติดต่อลูกค้าเพื่อหาช่องทางคืน → คืนใหม่ใน Stripe Dashboard (ถ้าวิธีชำระยังรับได้) หรือคืนนอก Stripe (โอนเงิน) — **ห้ามกด Refund ใน admin ซ้ำ**
   (Medusa นับยอดนี้ว่าคืนแล้ว ยอดคงเหลือจึงไม่พอ/ทำให้คืนเกิน)
3. note ใน order (วิธีคืนจริง, วันที่, ผู้ทำ) และบันทึก incident — ยอด refund ใน Medusa จะไม่ตรงเงินจริงตลอดไป
อีเมลเดียวต่อ refund (key `stripe-refund-failed:<refund_id>`) แม้ Stripe ส่งทั้งสอง event/ส่งซ้ำ; signature ผิด → warn `stripe-refund-webhook: skipped` ไม่ alert
อีเมลมี `source: "stripe"` (alert จาก job = `"medusa"`); lock/อ่าน notification ล้ม → log error `stripe-refund-webhook: alert failed for <refund_id>` (ไม่ใช่ alert
— ไม่ได้ส่งอีเมล) → ตรวจ refund นั้นใน Stripe Dashboard แล้วทำตามข้อ 1–3

### ข้อจำกัดของ job (อ่านก่อนตัดสิน)
- job ตัดสินว่า "คืนสำเร็จภายหลัง" จากยอด captured − refunded ของ payment เท่านั้น ไม่ได้จับคู่ refund ที่ล้มกับ refund ที่สำเร็จ — กรณี **partial refund**
  (เช่น คืนบางรายการสำเร็จจนยอดเหลือ 0 จากเหตุอื่น) แถวที่ล้มจะไม่ถูกแจ้ง และแถวที่ล้มเมื่อยอดยังเหลือจากการคืนบางส่วนที่ตั้งใจ (คืนบางรายการ) จะถูกแจ้ง
  ทั้งที่อาจไม่ต้องคืนเพิ่ม — ตรวจตามข้อ 1 ทุกครั้ง
- refund ที่ล้มจาก Refund ใน admin (`refundPaymentWorkflow`) ก็ถูกแจ้งด้วย (admin เห็น toast error อยู่แล้ว) — ถ้า admin คืนใหม่สำเร็จแล้วยอดเหลือ 0 จะไม่ถูกแจ้ง
- ไม่เห็น refund ที่ Stripe รับแล้วล้มภายหลัง (Medusa บันทึก `succeeded` ทันที) — ส่วนนั้นเป็นของ webhook (PAY-21)
- ตอน bump `@medusajs/*` integration `refund-failure-scan.spec.ts` ยืนยันว่า workflow ยังกลืน error และแถว `failed` ยังอ่านได้ด้วย `withDeleted` — ล้ม = ทบทวน ADR-029

## ตรวจสอบ
- `pnpm --filter backend test:unit` — `src/__tests__/medusa-config.infra.unit.spec.ts`
- `pnpm --filter backend test:unit` — `src/__tests__/ops-runbook.unit.spec.ts` (หัวข้อ ADR-015, `OPS_ALERT_EMAIL`, Alerts, redact/access log, หลัง go-live, คืนเงินล้ม/ค้าง ADR-029 และอัปเกรด/ย้อนกลับ Medusa)
- `pnpm --filter backend test:unit` — `src/lib/__tests__/json-logger.unit.spec.ts` (`worker_mode` ใน log JSON)
- `pnpm --filter backend test:unit` — `src/__tests__/prod-guards.unit.spec.ts` (OPS-7 guards, env ใน `ci.yml`, หัวข้อ Go-live checklist)
- `pnpm --filter backend test:unit` — `src/__tests__/backup-runbook.unit.spec.ts` (runbook backup/restore ใน `docs/ops/database.md`, OPS-5)
- `pnpm --filter backend check:go-live` — checklist ก่อนเปิดร้าน (OPS-7)
- `tools/ops/smoke-worker-mode.sh` — product ที่สร้างบน server ต้องถูกประมวลผลโดย subscriber บน worker
- `tools/ops/smoke-redis-outage.sh` — worker กลับมาประมวลผล event หลัง Redis ถูก pause 30 วินาที (OPS-8)
