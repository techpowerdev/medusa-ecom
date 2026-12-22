# QA CORE-N3 — สมัครสำเร็จแล้ว dashboard เริ่มที่บนสุด (PR #985)

spec: `docs/spec/01-core-medusa.md` กฎข้อ 184, AC-484 · head `69d6608a` · prod build (backend + storefront) · Chromium

| AC | Result | Evidence |
|----|--------|----------|
| AC-484 (1) 375×812 | pass | ac484-dashboard-375.png · `e2e/core-n3-register-scroll-top.spec.ts` |
| AC-484 (2) 1280×720 | pass | ac484-dashboard-1280.png · `e2e/core-n3-register-scroll-top.spec.ts` |
| AC-484 (3) regression | pass | `sfui-29`, `sfui-26b`, `core-73`, `core-79` + `core-4f`, `core-4h`, `core-90`, `sfui-27`, `sfui-21d`, `thai-ui-account` ผ่าน 22/22 |

- ล้มบน develop: ใช้ `register/index.tsx` ของ `origin/develop` แล้ว build ใหม่ → spec ล้ม 2/2 (`belowHeader: false`); คืนโค้ด PR → ผ่าน 2/2
- รายงาน Playwright (screenshot ทุก step) ดู CI artifact `e2e-evidence-<i>`

## Negative/edge case (นอก spec)
| กรณี | 375 | 1280 | ผล |
|---|---|---|---|
| เลื่อนลงสุดแล้วสมัครสำเร็จ | scrollY 1204 → 0 | 1087 → 0 | pass |
| สมัครด้วยอีเมลซ้ำ: หน้าไม่ขึ้นบนสุด error อยู่ในจอ | 1204 → 428 (focus ช่องอีเมล — SFUI-27) | 1087 → 474 | pass (qa-email-exists-375.png) |
| back แล้ว forward หลังสมัคร | `/th` scrollY 0 → dashboard scrollY 0 | เหมือนกัน | pass |
| สลับ register → login หลังเลื่อนลง | ไม่ถูกบังคับขึ้นบนสุด | ไม่ถูกบังคับ | pass |
| dblclick ปุ่มสมัคร | dashboard บนสุด ไม่มีบัญชีซ้ำ | เหมือนกัน | pass |
| login หลังเลื่อนลงสุด | nav top -304 (หลุดจอ) | nav top 7 (ใต้ header 64) | นอก scope (กฎ 184 "ไม่แตะ login") · develop ได้ค่าเดียวกัน → follow-up |

## Defect
ไม่พบ
