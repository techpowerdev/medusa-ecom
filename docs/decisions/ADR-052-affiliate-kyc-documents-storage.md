# ADR-052 เก็บเอกสารยืนยันตัวตนของ affiliate (บัตรประชาชน/สมุดบัญชี) ด้วย File Module ของ Medusa แบบ private + การปกป้อง PII

สถานะ: proposed (planner 2026-12-20; แก้ตาม review #898 + owner Q-KYC-7 = ก วันเดียวกัน)
เกี่ยวข้อง: spec 13, ADR-051, spec 07 / `docs/ops/production.md` หัวข้อ "ไฟล์ (S3) และ CDN", spec 12 กฎ 17, spec 05 กฎ 17

## บริบท
- ฟอร์มของ owner ให้อัปโหลดรูปบัตรประชาชนและรูปสมุดบัญชี (JPG, PNG, PDF ≤ 10 MB) — PII อ่อนไหวสูง (ใช้ปลอมตัวตนได้) ต้องไม่เป็น URL สาธารณะ
- ของ Medusa ที่มี (ตรวจ source 2.23.1 ใน `node_modules`):
  - File Module (`@medusajs/medusa/file`): `createFiles`/`deleteFiles`/`retrieveFile`/`getDownloadStream(id)`/`getAsBuffer(id)`; core-flows `uploadFilesWorkflow`/`deleteFilesWorkflow`
    (upload มี compensation ลบไฟล์); input รับ `access: "public" | "private"`; **ไม่ตรวจ MIME/ขนาดเอง** (`createFiles` มี TODO)
  - `file-local` (dev/CI — ไม่ตั้ง `S3_BUCKET`): ไฟล์ private ไปที่ `private_upload_dir` ซึ่ง**ค่าเริ่มต้นคือ `static` เดียวกับไฟล์ public** (comment ใน provider: "available publicly if the filename is known");
    key = `<dir ของ filename>/private-<Date.now()>-<base>` และ `delete`/`getDownloadStream` เลือกโฟลเดอร์ด้วย `fileKey.startsWith("private-")` → **filename ที่มี `/` ทำให้ key ไม่ขึ้นต้น `private-`**
    → อ่านจากโฟลเดอร์ public (ENOENT เมื่อ `private_upload_dir` อยู่นอก `static`) และลบเงียบ (review #898)
  - `file-s3` (prod): `access: "private"` → `ACL: "private"`; key = `<prefix><dir>/<name>-<ulid><ext>`; ตั้ง `Cache-Control` ของ config (ค่าเริ่มต้น `public, max-age=31536000`) **ให้ทุก object รวม private**;
    เก็บชื่อไฟล์ต้นฉบับใน metadata `original-filename`; `delete` กลืน error (log อย่างเดียว); ไม่มี bucket แยกสำหรับ private (comment ใน provider)
  - route `/admin/uploads` ของ Medusa = upload ของแอดมิน (public) ใช้กับ affiliate ไม่ได้
  - `bodyParser` ของ route ทำงาน**ก่อน** middleware `authenticate` → body ใหญ่ถูก parse แม้ไม่มี token (review #898)
- prod ใช้ S3 + CDN หน้า bucket (`production.md:36-47`); ถ้า CDN อ่าน bucket ผ่าน origin access control → object ที่ ACL private ก็อ่านผ่าน CDN ได้ถ้ารู้ key และ cache ได้ 1 ปีตาม `Cache-Control`
- portal เรียก backend จาก server side ของ Next เท่านั้น (spec 05 กฎ 17 — ไม่มี CORS ของ `/affiliate/*`); Next (16.3.x ที่ pin): server action จำกัด body 1 MB ค่าเริ่มต้น และ request ที่ผ่าน
  `src/middleware.ts` (matcher ครอบหน้า portal) ถูกตัด body ที่ 10 MB (10,485,760 ไบต์) ค่าเริ่มต้น (`proxyClientMaxBodySize` — review #898)
- โปรเจกต์มี pattern เข้ารหัสแล้ว: AES-256-GCM `encryptSecret`/`decryptSecret` (`modules/evoucher/utils/crypto.ts`) และกุญแจย่อยจาก `JWT_SECRET` (`lib/auth-providers.ts`)
  — `payout_info` (เลขบัญชี) เก็บแบบ plaintext อยู่แล้ว (ADR-050)

## ทางเลือกและการตัดสินใจ

### D1 ที่เก็บไฟล์
1. **[เลือก]** File Module ของ Medusa ด้วย `uploadFilesWorkflow` (`access: "private"`) — provider เดิมของโปรเจกต์ (local ใน dev/CI, S3 ใน prod) ไม่เพิ่ม infra
   - **ไม่คืน/ไม่เก็บ URL** ของไฟล์ เก็บเฉพาะ file id (= key) ใน profile; อ่านผ่าน `getDownloadStream` ใน route ที่ authenticate แล้วเท่านั้น (ไม่ใช้ presigned URL); response ของเราตั้ง `Cache-Control: no-store`
   - ชื่อไฟล์สร้างที่ server และ**ไม่มี `/`**: `affiliate-kyc-<affiliate_id>-<kind>.<ext>` (ext จาก magic bytes) — ไม่ใช้ชื่อที่ผู้ใช้ส่ง (S3 เก็บใน metadata และอาจมีชื่อคน);
     key จริง: local `private-<ts>-affiliate-kyc-…`, S3 `affiliate-kyc-…-<ulid>.<ext>` (ไม่ตั้ง `prefix` ของ provider)
   - `file-local`: ตั้ง `private_upload_dir` เป็นโฟลเดอร์นอก `static` (เช่น `<cwd>/private-uploads`, อยู่ใน `.gitignore`) — config ใน `lib/infra-modules.ts` คู่กับ S3 เดิม
   - S3: object ACL private (ของ provider) + **CDN ห้ามเสิร์ฟ key ที่ขึ้นต้น `affiliate-kyc-`** (behavior path `/affiliate-kyc-*` ปฏิเสธ หรือ bucket policy ไม่ให้ origin ของ CDN อ่าน prefix นี้)
     — กันทั้งการอ่านผ่าน CDN และการ cache 1 ปีตาม `Cache-Control` ของ provider; ขั้นตอนใน `production.md` (KYC-8) + go-live ข้อใหม่
2. bucket/provider แยกสำหรับ private — File Module มี provider ได้ตัวเดียว และ `file-s3` ไม่รองรับ bucket แยก → ต้องเขียน provider เอง (เกินจำเป็นตอนนี้)
3. เก็บไฟล์ใน Postgres (bytea) — DB/backup โต, ไม่ใช่ convention ของ Medusa
4. บริการ KYC ภายนอก — เพิ่ม vendor + สัญญา ข้อมูลออกนอกระบบ; ไม่จำเป็นเมื่อแอดมินตรวจเอง

### D2 ทางอัปโหลด
1. **[เลือก]** browser → server action ของ Next (ไฟล์ binary ใน FormData, **ทีละไฟล์**) → backend `POST /affiliate/me/payee/documents/:kind` body JSON `{ content_base64 }` — ไม่เพิ่ม dependency
   - **ค่าเพดานมีสองช่วง ค่าเดียวต่อช่วง**: (ก) browser → Next: `experimental.serverActions.bodySizeLimit = "11mb"` และ `experimental.proxyClientMaxBodySize = "11mb"` (11,534,336 ไบต์
     ≥ ไฟล์ 10,485,760 + ส่วนหัวของ FormData) (ข) Next → backend: `bodyParser: { sizeLimit: "14mb" }` เฉพาะ route อัปโหลด (base64 ของ 10,485,760 = 13,981,016 ตัวอักษร + JSON)
   - เพดานจริงของไฟล์ตัดสินที่ backend (10,485,760 ไบต์หลัง decode) — ค่าข้างบนแค่ต้องไม่ตัดก่อน
2. multipart ด้วย `multer` — ต้องเพิ่ม dependency ตรงใน backend (Medusa ใช้ภายในแต่ไม่ export) → ไม่เลือก
3. browser อัปโหลดตรงไป backend/presigned URL — ต้องเปิด CORS ของ `/affiliate/*` (spec 05 กฎ 17 ต้องมี ADR) และ local provider ไม่รองรับ presigned upload จริง
- backend ตรวจเอง (File Module ไม่ตรวจ): ขนาดหลัง decode 1–10,485,760 ไบต์, ชนิดจาก magic bytes (`FF D8 FF` JPEG, `89 50 4E 47 0D 0A 1A 0A` PNG, `25 50 44 46 2D` PDF)
  — ไม่เชื่อ MIME/นามสกุลที่ client ส่ง; ไม่ re-encode รูป
- ความเสี่ยงที่ยอมรับ + การกัน: (1) Medusa parse body 14 MB ก่อน authenticate → ผู้ไม่ login ส่ง body ใหญ่ได้ → reverse proxy หน้า backend จำกัด body 1 MB ทุก path ยกเว้น
  `/affiliate/me/payee/documents/*` (14 MB) (2) `bodySizeLimit`/`proxyClientMaxBodySize` ของ Next มีผลทุก server action/request → reverse proxy หน้า storefront จำกัด 1 MB ยกเว้นหน้า
  `/<cc>/affiliate/register` และ `/<cc>/affiliate/profile` (11 MB) — ขั้นตอนใน `production.md` (KYC-8)

### D3 เข้ารหัสข้อมูลในตาราง (เลขบัตรประชาชน) — **owner 2026-12-20 Q-KYC-7 = ก**
1. **[เลือก]** ไม่เข้ารหัสระดับแอปใน v1 — สอดคล้องกับ `payout_info` เดิม; ป้องกันด้วยสิทธิ์เข้าถึง, mask ใน API, ไม่ลง log (เพิ่ม key ใน `redactPii`), เอกสารภาพ (อ่อนไหวที่สุด)
   อยู่นอก DB แบบ private; การเข้ารหัส at-rest ของ DB/backup เป็นหน้าที่ของผู้ให้บริการ DB (`docs/ops/database.md`)
2. เข้ารหัส `national_id` ด้วย `encryptSecret` + กุญแจย่อยใหม่ — ไม่เลือก (ต้นทุน: แก้ util, ค้นด้วยเลขบัตรไม่ได้, กุญแจหาย = อ่านไม่ได้, ควรเข้ารหัส `payout_info` ด้วย)

### D4 ใครเห็นอะไร
- affiliate: ข้อมูลของตัวเองทั้งหมด ยกเว้นเลขบัตร/เลขบัญชีเหลือ 4 ตัวท้ายหลังบันทึก; เอกสารเห็นแค่ "อัปโหลดแล้ว + วันที่ + ชนิด" (ไม่มี route ดาวน์โหลดใน portal)
- แอดมิน (auth admin เดิม): ชื่อ ที่อยู่ เบอร์ อีเมล เต็ม; เลขบัตร mask 4 ตัวท้ายใน JSON (เห็นเต็มบนรูปบัตร); เปิดเอกสารผ่าน route stream เท่านั้น
- log/ops alert/error/evidence: ไม่มีค่าใดของ profile และไม่มี base64/file key (spec 13 กฎ 13)

### D5 การเก็บ/ลบ (PDPA) — **ยังถาม owner (Q-KYC-6)**
- ลบไฟล์เดิมทันทีเมื่ออัปโหลดแทน (หลัง DB บันทึกไฟล์ใหม่แล้ว); ระยะเวลาเก็บหลังเลิกเป็น affiliate และงานลบอัตโนมัติรอคำตอบ owner (task backlog KYC-9)
- `file-s3` กลืน error ตอนลบ → งานลบต้องตรวจซ้ำว่า `getAsBuffer` หาไม่เจอแล้ว

## ผลที่ตามมา
- config File Module เปลี่ยนในทุก env (ใส่ `file-local` แบบมี option แทนค่าเริ่มต้นของ `defineConfig`) — unit ของ `infra-modules.ts` ตรวจ `private_upload_dir` ไม่อยู่ใต้ `static`
- storefront `next.config` เพิ่มเพดาน body 11 MB (กระทบทุก action — กันที่ reverse proxy ตาม D2)
- prod: เพิ่มขั้นตั้ง CDN/bucket policy + เพดาน body ที่ reverse proxy + go-live ข้อใหม่; ลืมตั้ง CDN = ไฟล์อ่านได้ผ่าน CDN ถ้ารู้ key (S3 ต่อท้าย ulid ทำให้เดายาก แต่ยังต้องตั้ง)
