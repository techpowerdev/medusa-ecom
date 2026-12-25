# FS-N6 — QA evidence (PR #1117)
ตรวจบน prod build: PR `43768461` เทียบ develop `12ca2246` · spec 03 "Follow-up r76b — FS-N6" กฎ 58 · AC-662–664
(หลังจากนั้น head เปลี่ยนเป็น `c1ee0f7a` แก้เฉพาะ e2e test (5) ตาม review/CI — ไม่แตะโค้ดแอป)

| AC | Result | Evidence |
|----|--------|----------|
| AC-662 | pass | unit `src/fs-n6-campaign-remaining-live.test.tsx` (builder) + browser: ข้อมูลสดล้ม → ค่าจาก server ไม่ pageerror |
| AC-663 | pass | ac663-1-before-develop-home-sold-out-390.png, ac663-2-after-home-sold-out-390.png, ac663-3-after-home-partial-390.png, ac663-5-after-home-sold-out-1280.png; e2e `fs-n6-campaign-remaining-live.spec.ts` 2/2 |
| AC-664 | pass | ac664-4-after-campaign-page-partial-390.png; e2e เดียวกัน (ขายครบ → ไม่มี `flash-campaign-page-remaining`, การ์ด quota-full) |

## Negative/edge
- ขายครบภายในช่วง cache: HTML ยัง "เหลือ 1 ชิ้น" → หัวการ์ดไม่มีบรรทัด + ทุกชิ้นสิทธิ์หมด (~0.2 วิ); develop ค้าง "เหลือ 1 ชิ้น" คู่ "สิทธิ์หมดแล้ว"
- ขายบางส่วน (cap 3 ขาย 1): cache "เหลือ 3" → แสดง "เหลือ 2 ชิ้น" ทั้งหน้าแรกและหน้า "ดูทั้งหมด"
- show_remaining=false → ไม่มีบรรทัดทั้งสองหน้า · ข้อมูลสดล้ม → "เหลือ 3 ชิ้น" จาก server ไม่ pageerror
- หน้า "ดูทั้งหมด" 390: หัวหน้า (จบ 408) < บรรทัด (440–464) < grid (480) ไม่ซ้อน · 320/390 เนื้อหาหลักไม่ล้นแนวนอน
- server action ต่อการโหลดหน้าแรก develop = PR (รวม 4 / ที่ส่ง variant ของ F 2)
- complete cart ซ้ำ → 200 order id เดิม · จบแคมเปญระหว่าง cache → ใช้ค่าจาก cache ตามกฎ 58d/g (ADR-017)
- regression: fs-44, fs-n5, fs-43, flash-sale-fs14, gb-n14, group-buy-home-campaigns ผ่าน 23/23 (worker เดียว)

## ข้อสังเกตนอกขอบเขต
- footer: ชื่อ collection ตัวเลขยาว (ข้อมูล e2e) ล้นแนวนอนที่ 320/390 ทั้ง develop/PR → e2e ขนานในเครื่องล้ม — เสนอ follow-up
- เพิ่ม 5 ชิ้นเมื่อโควตาเหลือ 2 → complete เป็น order ได้ (เหมือน develop) — ตรวจกับกฎ cap ของ spec 03

HTML report ทุก test และ trace เฉพาะ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #1117
