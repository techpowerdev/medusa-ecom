# QA — CORE-116 (PR #771) ช่อง shipping/อีเมลตาม cart ล่าสุดในกรณีสองแท็บ

Spec: `docs/spec/01-core-medusa.md` กฎ 177 / AC-298 (คู่กฎ 110e) · prod build commit `09035e33` (backend `NODE_ENV=production`, `next start`)
Playwright 1.64.1 + chromium 1248 · 1280×720 และ 375×812 · หา element ด้วย `data-testid` · spec ของ qa 19/19, regression `sfui-26f` + `core-4j` 9/9, unit `core-116-shipping-sync` + `core-52-address-form-state` 9/9

**ผล: AC-298 ผ่าน ไม่พบ defect**

| AC / เคส | ผล | หลักฐาน |
|----|--------|----------|
| AC-298 (1) แท็บ 1 บันทึก A → แท็บ 2 บันทึก B + อีเมลใหม่ → แท็บ 1 กด "แก้ไข" → ช่องจัดส่งทุกช่อง = B, อีเมลใหม่, ไม่ reload, ไม่มี console error | ผ่าน (1280, 375) | ac298-two-tabs-1280.png, ac298-two-tabs-375.png |
| AC-298 (2) แบบข้อ 1 แล้วกด back กลับ `step=address` → ช่อง = B | ผ่าน (1280, 375) | ac298-browser-back-1280.png |
| กฎ 110e พิมพ์ค้างในช่องจัดส่ง/อีเมล → ใส่และลบโค้ดส่วนลด → ค่าที่พิมพ์ยังอยู่ | ผ่าน (1280, 375) | QA-3 |
| AC-298 (4) digital-only สองแท็บ: แท็บ 2 เปลี่ยนอีเมล → แท็บ 1 กดแก้ไข → `billing-email-input` ใหม่, billing คงเดิม, ไม่มีช่อง shipping | ผ่าน (1280, 375) | ac298-digital-only-email-1280.png |
| `AddressSelect` เติมช่องได้ + billing แยก (AC-295) ตาม cart หลังแท็บ 2 แก้ billing | ผ่าน (1280, 375) | ac295-address-select-billing-375.png |
| checkout ครั้งแรก (cart ยังไม่มีที่อยู่) พิมพ์ + ใส่/ลบโค้ด → ค่าไม่ถูกล้าง | ผ่าน (1280, 375) | QA-6a |
| บันทึกแล้ว server error (`address-error-message`) → ค่าที่พิมพ์ยังอยู่ | ผ่าน (1280, 375) | QA-6b |
| แท็บ 2 เปลี่ยนเฉพาะอีเมล → แท็บ 1 อีเมลใหม่ ที่อยู่คงเดิม | ผ่าน (1280, 375) | QA-7 |
| ดับเบิลคลิก `submit-address-button` → ไป `step=delivery` ไม่มี error | ผ่าน | EDGE-3 |

ข้อ (2) และ `AddressSelect` ไม่ได้รันเทียบบน develop (ข้อ 1 และ 4 builder พิสูจน์ red บน develop แล้ว)

## ข้อสังเกต (นอกขอบเขต AC-298 — ไม่ใช่ defect ของ PR นี้)
- O-1 (เสนอ task): checkbox `same_as_billing` ไม่ sync ข้ามแท็บ — แท็บ 1 บันทึก A (ติ๊ก) → แท็บ 2 เลิกติ๊ก บันทึก billing แยก → แท็บ 1 กด "แก้ไข" → `billing-address-checkbox` ยังติ๊ก (`aria-checked=true`) ถ้าบันทึกต่อ billing ที่แยกไว้ถูกทับด้วยที่อยู่จัดส่ง (กฎ 112/177 คุมเฉพาะค่าในช่อง)
- O-2 (ตามกฎ 177): ฟอร์มแท็บ 1 พิมพ์ค้าง → แท็บ 2 บันทึก B → แท็บ 1 ใส่/ลบโค้ด → ค่าที่พิมพ์ค้างถูกแทนด้วย B เพราะค่าใน cart เปลี่ยนจริง (110e ห้ามทับเฉพาะ cart refresh ค่าเดิม)
