# QA — CORE-96 (PR #700) สรุปขั้น payment ไม่ตัดคำทุกความกว้าง + บัตรของขวัญ + ล้าง renewedFrom

spec: `docs/spec/01-core-medusa.md` หัวข้อ Follow-up รอบ 43 — กฎข้อ 152 (a)–(d), AC-193
branch `feat/CORE-96-payment-summary-layout` @ `dc6399cb` · ทดสอบบน production build (backend `NODE_ENV=production medusa start`,
storefront `next build && next start`) + Stripe test mode (`stripe listen` ชุด event เดียวกับ CI) · 2026-12-01

## ตาราง AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-193 e2e: manual payment ขั้น review ที่ 640/700/1024/1280 — `payment-details-summary` กว้าง ≥ 240px, ข้อความสูง ≤ 2×line-height | pass | `e2e/core-89-payment-summary-mobile.spec.ts` 7/7 passed (รวม AC-186 ที่ 375/640/1280); 01-payment-summary-640.png, 01-payment-summary-1024.png |
| AC-193 static: ไม่มี `w-1/3` ที่ไม่มี prefix breakpoint (กฎ 152a–b รวมทางบัตรของขวัญ) | pass | grep ใน `payment/index.tsx` ไม่พบ; unit `(a)(b)` ผ่าน |
| AC-193 unit: สลับเป็น manual ระหว่างรอ refresh → `router.refresh` ≤ 1 ครั้ง (กฎ 152c) | pass | `src/core-96-payment-summary.test.ts` 4/4 passed; ลบ `setRenewedFrom(null)` (mutation) → test (c) ล้ม |
| AC-193 `prettier --check` (กฎ 152d) | pass | `All matched files use Prettier code style!` |

## ตรวจเพิ่มจากมุมผู้ใช้ (นอก e2e ของ spec)

| รายการ | Result | Evidence |
|--------|--------|----------|
| บัตร (Stripe 4242) ขั้น review ที่ 375/640/700/1024/1280: ทุกย่อหน้าในกล่องสรุปสูง 1 บรรทัด (22.4px), กล่องรายละเอียดกว้าง 327/464/524/272/528px | pass | qa-card-1024.png |
| พร้อมเพย์ ขั้น review ที่ 375/640/700/1024/1280: ทุกย่อหน้า 1 บรรทัด, กล่องรายละเอียดกว้าง 327/500/560/308/564px | pass | qa-promptpay-700.png |
| ระยะห่างคอลัมน์ `sm:gap-x-8` (เดิม `sm:gap-x-1`): วัดได้ 32px ทุกความกว้าง ≥ 640 — ดูด้วยตาแล้วเหมาะสม ใกล้เคียงระยะระหว่างคอลัมน์ของสรุปที่อยู่ด้านบน ไม่ทำให้ตัดคำ | pass (ด้วยตา) | 01-payment-summary-1024.png, qa-card-1024.png |
| PI ของบัตรถูกยกเลิก → renew session อัตโนมัติ → เลือก manual ระหว่างรอ refresh (จำลอง RSC ช้า 12 วินาที) → ใน 13 วินาที refresh 1 ครั้ง, ไม่มี `payment-session-reset-notice`; จากนั้นสลับพร้อมเพย์ → บัตร → ไม่มี notice ของวิธีเดิม และไปขั้น review แสดง "บัตรเครดิต/เดบิต" | pass | qa-renew-switch-review-card.png |
| เทียบ develop `dcffb69a` สถานการณ์เดียวกัน | develop refresh 2 ครั้ง (ล้ม) — PR แก้แล้ว | log ของ qa |

## ข้อสังเกต (ไม่ใช่ defect ของ PR นี้)

- O-1 (มีอยู่เดิม — เกิดบน develop ด้วย): เน็ตช้ามาก (RSC refresh ช้า ≥ 12 วินาที) แล้วลูกค้าเลือก manual ระหว่างรอ — พอ refresh กลับมา
  radio เด้งกลับเป็นบัตร (หน้าไม่ reload, ไม่มี notice) ถ้าเน็ตปกติไม่เกิด (manual ยังถูกเลือกอยู่หลัง 13 วินาที) → เข้า backlog
- O-2 (นอก scope): สรุป "ข้อมูลติดต่อ" ของขั้นที่อยู่ที่ 1024 ตัดอีเมลยาวกลางคำ (`...@example.c` / `om`) — ไม่ใช่ขั้น payment
- qa ตรวจที่ `dc6399cb`; commit `a1f1bc46` (แก้ตาม review: `await prettier.check` ในไฟล์ unit) ตามมาหลัง qa — ไม่แตะโค้ดหน้า

## รูป (5 รูป, PNG ≤ 300KB, ผ่าน `test:e2e:unit evidence-budget`)
- 01-payment-summary-640.png — manual, 640px (จาก e2e `E2E_SAVE_EVIDENCE=1`)
- 01-payment-summary-1024.png — manual, 1024px (ความกว้างที่ล้มบน develop)
- qa-card-1024.png — บัตร, 1024px
- qa-promptpay-700.png — พร้อมเพย์, 700px
- qa-renew-switch-review-card.png — หลัง renew + สลับวิธี กลับมาบัตร ขั้น review 1280px

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #700
