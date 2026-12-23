# QA — SFUI-N14 (PR #1042) ฟอร์มซื้อกลุ่มมี `data-action-form` + ระยะ scroll-margin ตัวเดียว

- spec: `docs/spec/09-storefront-shadcn-ui.md` หัวข้อ "Follow-up r69" กฎ 128, AC-549
- commit ที่ตรวจ: `ad130068` (branch `feat/SFUI-N14-group-join-scroll`)
- สภาพแวดล้อม: macOS, Node 22, prod build ตาม `ci.yml` (backend `medusa start`, storefront `next start`), DB ของ task, Stripe key ปลอม (ไม่มี test ในชุดนี้ที่ใช้ Stripe)

## ตาราง AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-549 (1) ฟอร์มซื้อกลุ่ม: ช่องจำนวนว่างใต้ header → submit → ช่องได้ focus และอยู่ใต้ header (375) | pass | `ac549-375-group-join-focus.png`; e2e `sfui-27-focus-under-header.spec.ts` "AC-549 (1)" ผ่าน |
| AC-549 (2) `<form>` ใน `group-join.tsx` มี `data-action-form` (unit render ของจริง) | pass | Vitest `group-join.test.tsx` + `core-118-login-notice-scroll.test.tsx` 21/21 |
| AC-549 (3) `7rem` เป็น `--focus-scroll-margin` ตัวเดียว; computed `scroll-margin-top` ของช่องฟอร์ม login และ notice `session_expired` = 112px | pass | e2e "AC-549 (3)" ผ่าน; static `sfui-n14-scroll-margin.unit.spec.ts` 2/2; วัดเองได้ 112px ทั้งสองจุดที่ 375 และ 1280 |

regression (prod build): `sfui-27-focus-under-header`, `core-118-login-notice-under-header`, `group-buy-join`, `sfui-26l-group-join-layout` → 17 passed, 0 failed, 0 skipped; `evidence-budget` + `sfui-n14-scroll-margin` → 3 passed

## ตรวจจากมุมผู้ใช้ (375×812 และ 1280×800, header sticky ขอบล่าง 64px)

| กรณี | 375 | 1280 |
|------|-----|------|
| คลิกปุ่ม "เลือกวิธีจัดส่ง" จริง ขณะช่องจำนวนว่างอยู่ใต้ header | ช่องได้ focus ขอบบน 98px, `elementFromPoint` กลางช่องเป็นตัวช่อง | 108px |
| control: ถอด `data-action-form` ใน browser (= develop) | scroll-margin 0 ช่องค้างที่ 30px → โดน header บัง | เหมือนกัน |
| คีย์บอร์ด: ลบค่า → Tab ถึง "เลือกวิธีจัดส่ง" → Enter | ช่องจำนวนได้ focus ที่ 98px | 108px |
| ช่องผิดหลายช่อง (2 แถว) | focus แถวแรก; แก้แล้วส่งใหม่ → focus แถวสองที่ 112px | เหมือนกัน (`ac549-1280-multi-invalid-row2-focus.png`) |
| แก้ค่าเป็น 1 แล้วดับเบิลคลิก "เลือกวิธีจัดส่ง" | server action ยิง 1 ครั้ง | เหมือนกัน |
| scroll แนวนอน หน้ากลุ่ม + login | 0 | 0 |
| ฟอร์ม `data-action-form` เดิม (เพิ่มที่อยู่, profile, login) และ notice `session_expired` | 112px ทุกจุด | 112px ทุกจุด |

## Defects

ไม่พบ defect ที่ทำให้ AC-549 ล้ม

- **D1 (ต่ำ — follow-up ไม่ block)** ดับเบิลคลิกเร็วที่ "เลือกวิธีจัดส่ง" ขณะช่องจำนวนผิด → dropdown ที่อยู่เปิดขึ้นเอง
  - ทำซ้ำ: หน้ากลุ่ม (login แล้ว มีที่อยู่) → เพิ่มไซซ์ S → ลบจำนวนให้ว่าง → เลื่อนให้ช่องจำนวนอยู่ใต้ header → ดับเบิลคลิก "เลือกวิธีจัดส่ง"
  - คาด: ช่องจำนวนได้ focus ไม่มี control อื่นเปิด
  - จริง: คลิกแรก focus ช่องและหน้าเลื่อนขึ้น 82px → คลิกที่สองโดนปุ่มเลือกที่อยู่ที่เลื่อนมาอยู่ใต้เมาส์ → listbox เปิด (ทั้ง 375 และ 1280) ข้อมูลไม่เปลี่ยน กด Esc ปิดได้ — ผลทั่วไปของการเลื่อนหน้าตอน focus แบบเดียวกับฟอร์มอื่นของกฎ 111

## Screenshot

- `ac549-375-group-join-focus.png` — AC-549 (1) ที่ 375 ช่องจำนวนที่ผิดอยู่ใต้ header
- `ac549-375-control-without-attr-covered.png` — control: ไม่มี `data-action-form` (= develop) ช่องโดน header บัง
- `ac549-1280-group-join-focus.png` — AC-549 (1) ที่ 1280
- `ac549-1280-multi-invalid-row2-focus.png` — ช่องผิดหลายช่อง focus แถวสอง ไม่โดนบัง
- `edge-375-dblclick-opens-address-select.png` — D1

CI artifact: `e2e-evidence-<i>` ของ run ใน PR #1042
