# QA — GB-34 (PR #721) draft order กลุ่มที่ยังไม่จ่าย → หน้าจ่ายเงิน

- spec: `docs/spec/04-group-buying.md` กฎข้อ 60, AC-234
- ตรวจที่ `7e90b706` บน production build (`medusa start` + `next start`), Stripe test mode + `stripe listen` ชุด event เดียวกับ CI
- unit `gb-34-draft-order-details-redirect.test.ts` 7/7; e2e 20/20 (`gb-34-draft-order-details-redirect` 2/2, `group-buy-account-orders` 6/6 รวมบัตร 4242 + พร้อมเพย์, spec สำรวจของ qa 12 — ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-234 | 60b เจ้าของเปิด details ของ draft ที่ยังไม่จ่าย → 307 ไป `/th/account/orders/<id>/pay` (200) เห็นฟอร์มจ่าย (1280) | pass | gb34-ac234-01-owner-redirect-pay-1280.png |
| AC-234 | 60b, 60d เดียวกันที่ 375 และ country มาจาก path | pass | gb34-ac234-02-owner-redirect-pay-375.png |
| AC-234 | 60a จ่ายบัตร 4242 → draft convert (`/store/orders/:id` 200) → "คำสั่งซื้อของฉัน" กด `group-order-details-link` → details 200 ไม่ redirect (1280, 375) | pass | gb34-ac234-03-paid-details-no-redirect-1280.png (อีเมลถูกปิดทับ) |
| AC-234 | 60b ลูกค้าอื่นเปิด URL เดียวกัน → 404 ไม่ redirect ไม่พบ display_id/อีเมลของเจ้าของใน HTML; เปิด `/pay` ตรงก็ 404 (1280, 375) | pass | gb34-ac234-04-other-customer-404-375.png |
| AC-234 | 60a order ปกติ (ไม่ใช่กลุ่ม) → details 200 URL เดิม | pass | qa E5 |
| AC-234 | 60c id ที่ไม่มี (`order_01NOTEXIST…`, `abc`, `%20`) → HTTP 404 จริง title "คำสั่งซื้อ" ไม่ throw | pass | qa E6 |

## Edge case
| กรณี | ผล |
|------|----|
| ไม่ login → หน้า login (`login-page`) ไม่ redirect ไป `/pay` (เหมือน order ปกติ) | pass (gb34-edge-05-unauth-login-1280.png) |
| membership joined (กลุ่มยังไม่ครบ) → pay แสดง `order-pay-waiting`; ออกจากกลุ่มแล้ว → `order-pay-closed` | pass |
| เลย `pay_deadline_at` → `order-pay-closed` | pass |
| redirect loop — chain 307 → 200 เพียง 1 hop ทุกเคส | pass |
| id แบบ path traversal/encoded (`..%2Fmemberships`, `%2F%2Fevil.example`, `<id>%3Fx%3D1` ฯลฯ) → 404 ไม่ redirect ออก origin | pass |
| เปิด details พร้อมกัน 2 แท็บ → ทั้งสองไปหน้าจ่าย | pass |

## ข้อสังเกต (ไม่ใช่ defect)
- ตอนยังไม่จ่าย การ์ดกลุ่มใน "คำสั่งซื้อของฉัน" มีแค่ `group-order-pay-link` (ตาม out of scope) — เข้าหน้า details ได้จาก URL ตรง/ลิงก์เก่าเท่านั้น
- `generateMetadata` ยังเรียก `retrieveOrder` ซ้ำกับ page เหมือนเดิม (60c ห้ามแค่ยิง GB-8 ซ้ำ)

## Defects
ไม่พบ

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #721
