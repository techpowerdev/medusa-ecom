# QA KYC-12b — payout manual ต้อง verified + toast i18n (AC-437)

PR #932 · head be053b7d · spec `docs/spec/13-affiliate-payee-profile.md` กฎ 25, AC-437
สภาพแวดล้อม: backend prod build (`NODE_ENV=production`, ไม่มี "Development Mode" ใน admin bundle), Xendit จำลอง, ข้อมูลสังเคราะห์ทั้งหมด

| AC | Result | Evidence |
|----|--------|----------|
| AC-437 (th) affiliate ไม่ verified → Create payout → toast `payoutInfoRequired` ภาษาไทย ไม่มีข้อความดิบ "Payout information is not ready…" ได้ 400 และไม่มีแถวใหม่ | pass | qa-kyc12b-01-create-not-verified-th.png |
| AC-437 (th) profile ถูก reject หลังสร้าง draft → Mark paid → toast เดียวกัน payout ยังเป็น `draft` | pass | qa-kyc12b-02-mark-paid-rejected-th.png |
| AC-437 (th) verify ใหม่ → Mark paid (dblclick confirm) → POST 1 ครั้ง ได้ 200 เป็น `paid`; verified → Create payout (dblclick) → POST 1 ครั้ง ได้ draft | pass | qa-kyc12b-03-reverify-mark-paid-th.png |
| AC-437 (en) ไม่ verified → Create payout → toast i18n `en` ไม่มีข้อความดิบ ไม่มีแถวใหม่ | pass | qa-kyc12b-04-create-not-verified-en.png |
| AC-437 (en) reject → Mark paid → toast เดียวกัน ยังเป็น draft → verify ใหม่ → paid | pass | qa-kyc12b-05-mark-paid-rejected-en.png |
| AC-437 e2e ของ PR `affiliate-admin-payout-create.spec.ts` | pass (1/1) | Playwright report ในเครื่อง |
| AC-437 e2e admin อื่นที่สร้าง/mark paid payout (8 ไฟล์) | pass (58/58) | Playwright report ในเครื่อง |
| AC-437 `affiliate-portal-pages.spec.ts` | ไม่ได้รันในเครื่อง (ต้องใช้ storefront) — ยืนยันด้วย CI ของ train `e2e-evidence-<i>` | — |

## Negative / edge case (ผ่าน API ด้วยข้อมูลสังเคราะห์)
| เคส | ผล |
|---|---|
| profile ถูก reject → สร้าง payout | 400 `AFFILIATE_PAYOUT_INFO_REQUIRED` message บอกแค่รหัส (`verification`) ไม่มีค่าของผู้ใช้ |
| ไม่มี payee profile เลย → สร้าง payout | 400 |
| ส่ง flag override (`force`, `skip_verification`) ตอน mark paid | 400 `invalid_data` payout ยังเป็น draft (กฎ 25d) |
| cancel draft ของ profile ที่ถูก reject | 200 (กฎ 25e) |
| มี draft แล้ว affiliate อัปเอกสารใหม่ | 200, `missing` = `["verification"]` → mark paid 400 → verify ใหม่แล้วผ่าน (กฎ 25f) |
| mark paid พร้อมกัน 2 request (verified) | 200 หนึ่งครั้ง และ 400 `not_allowed` หนึ่งครั้ง entry เป็น paid 1 แถว |
| สร้าง payout พร้อมกัน 2 request (verified) | 200 หนึ่งครั้ง และ 400 `not_allowed` หนึ่งครั้ง มี payout 1 แถว |
| dblclick Create ระหว่างที่ request ค้าง (หน่วง 800ms, ไม่ verified) | POST 1 ครั้ง |
| คลิกครั้งที่สองหลัง 400 กลับมาแล้ว | ยิง POST ใหม่ (ฟอร์มเปิดค้างให้ลองใหม่ตามที่ออกแบบ — ไม่ใช่ defect) |

## Defects
ไม่พบ
