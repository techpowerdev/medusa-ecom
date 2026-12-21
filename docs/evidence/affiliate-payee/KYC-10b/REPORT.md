# QA KYC-10b — PR #939 (head 69aef7ce)
Spec: docs/spec/13-affiliate-payee-profile.md (AC-433 ส่วน KYC-10b, AC-448) · prod build (backend NODE_ENV=production + storefront build) · Xendit จำลอง · ข้อมูลสังเคราะห์

| AC | Result | Evidence |
|----|--------|----------|
| AC-448 (en) ตาราง Affiliates: profile pending_review มีป้าย "Pending review" ส่วน verified และไม่มี profile ไม่มีป้าย; request ขอ `fields=+payee_profile.verification_status`; response มี `payee_profile` (ไม่มี profile = null) ไม่มี `payee_verification_status` | pass | ac448-affiliates-table-en.png |
| AC-448 (th) เหมือนข้างบน ป้าย "รอตรวจ" และคำบรรยายตาราง "อนุมัติผู้สมัครและตรวจข้อมูลผู้รับเงิน" | pass | ac448-affiliates-table-th.png |
| AC-433 คำบรรยายตาราง / error เกินเพดาน (en+th) ไม่สื่อว่าแอดมินแก้ข้อมูลรับเงินเอง; toast เกินเพดานตอน Approve ขึ้นข้อความใหม่ | pass | above-maximum-toast-th.png (en ผ่าน xp-8b AC-414 และ QA spec) |
| AC-433 `POST /admin/affiliate/affiliates/:id` ที่มี `payout_info` (object / null / {} / ส่งพร้อม status) → 400 `invalid_data` และสถานะไม่เปลี่ยน; GET/POST ไม่มี key นี้; `fields=id,name` ได้ shape เดิม; ไม่มีคอลัมน์ใน DB | pass | ผล QA spec (API) |
| AC-433 portal: profile ไม่มีบัญชีที่ใช้ได้ → `has_payout_info=false`, `payout_ready=false`, guard พาไปหน้าโปรไฟล์และแสดง notice; มีบัญชีแต่ยังรอตรวจ → `has_payout_info=true` แต่การ์ดถอนแสดง notice และไม่มีปุ่มถอน | pass | portal-no-bank-notice.png |
| AC-433 portal: บัญชีครบและ verified → notice หาย → ถอน ฿600 → "รอแอดมินอนุมัติ" → admin approve → Xendit จำลอง → processing | pass | portal-withdraw-requested.png |
| migration `Migration20261221060843` บน DB ใหม่ → seed → prod boot | pass | log ของ db:migrate และ /health |

## e2e ที่เกี่ยวข้อง (path เต็ม, chromium, prod build) — 40/40 ผ่าน
affiliate-admin-affiliates, kyc-7b2-admin-verify, xp-9-portal-withdraw, kyc-6c-payee-profile, xp-8b-payout-approve, xp-8a-payout-settings, kyc-7a-admin-payee, admin-i18n-affiliate, admin-list-create-action, affiliate-admin-tables/search/names, affiliate-portal

## Negative / edge
- `payout_info: null` / `{}` / ส่งพร้อม status → 400 ทุกแบบ ไม่มีผลข้างเคียง: pass
- `GET /affiliate/me?fields=*payee_profile | +payee_profile.bank | +payee_profile.tax_id` → ไม่รั่ว relation, เลขบัญชี หรือ tax_id: pass
- upgrade path: DB ที่มี `payout_info` 5 แถวและ profile 85 แถว → migrate ผ่าน คอลัมน์ถูกลบ FK ถูกเพิ่ม และบูตใหม่ได้: pass
- DB ที่มีแถว profile ที่ affiliate_id ชี้ไปหา affiliate ที่ไม่มีอยู่ (แม้ soft-delete) → migration ล้มที่การเพิ่ม FK แต่ rollback ทั้งก้อน: ข้อสังเกต (runbook ตรวจก่อน deploy — ดูด้านล่าง)

## ข้อสังเกต (ไม่ใช่ defect)
1. ตาราง Affiliates แสดงเฉพาะป้าย Pending review (verified ไม่มีป้าย) ตามที่ออกแบบใน KYC-7b2
2. ก่อน deploy ควรตรวจ: `select count(*) from affiliate_payee_profile p left join affiliate a on a.id = p.affiliate_id where a.id is null` ต้องได้ 0
3. การ์ดถอนใช้ `payout_ready` จาก `/affiliate/me/withdrawable` ไม่ได้อ่าน `has_payout_info` (storefront ยังไม่มี UI ใดอ่านค่านี้)
4. ยังไม่ได้ทดสอบ compensation ของการสมัครที่ล้มหลังสร้าง profile ภายใต้ FK ใหม่ (ควรเป็น integration test)

หมายเหตุ: QA นี้ตรวจที่ head 69aef7ce ก่อนการแก้ blocker PII ของ review (head 6f5ec429 — middleware จำกัด `fields`) ซึ่ง reviewer ตรวจซ้ำแยก
