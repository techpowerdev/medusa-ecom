# QA — CORE-112 (PR #717) ตัวเลือกวิธีชำระเงินไม่เด้งกลับ + radio disabled ระหว่าง renew

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 173, AC-244
- production build (`next start` + `medusa start`), Stripe test mode + `stripe listen` ของ qa; เทียบกับ build ของ develop `d1ca5824`

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-244 | 173a: radio ทุกตัว disabled ระหว่าง `renewSession` (ทำ action ช้า 4 วินาที) | pass (develop: enabled = ล้มตาม spec) | ac244-1-renew-inflight-disabled.png |
| AC-244 | 173a: renew สำเร็จแต่ RSC refresh ช้า 12 วินาที → +3 วินาทียัง disabled, enabled ที่ ~10.3–10.4 วินาที (เพดาน 10 วินาที) | pass | log ของ qa spec |
| AC-244 | 173b: หลังเลิกรอ เลือก manual แล้ว refresh ช้ามาถึง (session บัตรใหม่) → ยังเป็น manual ไม่มี notice; สุ่มทุก 100ms 77 ครั้งไม่เด้ง → จ่ายจริง order provider `pp_system_default` | pass | ac244-2-manual-kept-after-slow-refresh.png |
| AC-244 | 173b: เคสเดียวกันแต่เลือกพร้อมเพย์ → ไม่เด้ง → review "พร้อมเพย์" → สแกน QR test → order provider `pp_stripe-promptpay_stripe` (600) | pass | ac244-3-promptpay-kept-after-slow-refresh.png |
| AC-244 | unit `core-112-payment-radio-renew`, `pay-16-payment-*`, `core-96-payment-summary` | pass (4 ไฟล์ 23 test) | ในเครื่อง |
| AC-244 | e2e `core-19f-switch-payment-method` (1), `pay-14-stale-session` (6), `sfui-3d-payment` (1), `core-89-payment-summary-mobile` (7) | pass 15/15 | Playwright HTML report |

## Edge case
| กรณี | ผล |
|------|----|
| renew ล้ม (ตัด action หลัง 2 วินาที): ระหว่างรอ disabled → ล้มแล้วกดได้ + notice → สลับพร้อมเพย์ → บัตร 4242 → order `pp_stripe_stripe` | pass (ac244-4-renew-failed-enabled.png) |
| มือถือ 375: สลับ บัตร→พร้อมเพย์→manual 8 ครั้ง ห่าง 150ms จบที่พร้อมเพย์ → 4 วินาทีสุดท้ายเป็นพร้อมเพย์ตลอด, `scrollWidth`=375, review "พร้อมเพย์", cart มี session พร้อมเพย์ (pending) ตัวเดียว | pass (ac244-5-mobile375-rapid-promptpay.png) |
| แก้ cart ยอดเปลี่ยน (600 → 1190) ระหว่างขั้น payment: Medusa ลบ session ทั้งหมด → กลับมาไม่มี radio ถูกเลือก (ตรง cart) → manual → order 1190 | pass |

## Defects
ไม่พบใน AC-244

- **D1 (มีอยู่เดิมบน develop — ไม่ใช่ regression; เสนอ follow-up task)**: cart มี session Stripe (บัตร/พร้อมเพย์) อยู่แล้ว → เลือก "ชำระเงินแบบแมนนวล" → กด "ไปขั้นตอนตรวจสอบคำสั่งซื้อ" ครั้งแรก → ค้างที่ `?step=payment` > 20 วินาที ไม่มี error ทั้งที่ cart มี session `pp_system_default` แล้ว ต้องกดครั้งที่สอง — เกิดทั้ง develop `d1ca5824` และ PR นี้; สาเหตุที่น่าจะเป็น (ยังไม่พิสูจน์): `PaymentWrapper` สลับจาก `StripeWrapper` เป็น `<div>` เมื่อ session ไม่ใช่ Stripe → `Payment` remount → ref `continueWhenSessionArrives` หาย

## Screenshot
ครอปเฉพาะส่วน "การชำระเงิน" ไม่มีอีเมล/ข้อมูลลูกค้า: `ac244-1…`–`ac244-5…`

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #717
