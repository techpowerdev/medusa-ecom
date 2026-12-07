# QA — CORE-117 (PR #773) checkbox `same_as_billing` ตามสถานะที่บันทึกใน cart ข้ามแท็บ

Spec: `docs/spec/01-core-medusa.md` กฎ 178 / AC-299 · prod build commit `221738d9` (backend `NODE_ENV=production` จาก `.medusa/server`, storefront `next build` + `next start`)
Playwright 1.64.1 + chromium 1248 · 1280×720 และ 375×812 · หา element ด้วย `data-testid` · spec ของ qa 21/21 ผ่าน, regression `sfui-26f-checkout-field-errors` (รวม AC-266/295/298/299) + `core-4j-checkout-discount-address` 17/17 ผ่าน, unit `core-117-same-as-billing-sync` + `core-116-shipping-sync` + `core-52-address-form-state` 18/18 ผ่าน

**ผล: AC-299 ผ่านทั้ง (a)–(d) ไม่พบ defect** · ทำบั๊กซ้ำบน develop (`ed014acf`) ได้ 7/7 เคส และยืนยันว่าข้อมูล billing ถูกทับเงียบๆ

| AC / เคส | ผล | หลักฐาน |
|----|--------|----------|
| AC-299 (a) แท็บ 1 บันทึก A ติ๊ก → แท็บ 2 เลิกติ๊กบันทึก billing C → แท็บ 1 กด `edit-address-button` → `aria-checked=false`, ช่อง billing 7 ช่อง = C, ไม่ reload | ผ่าน (1280, 375) | ac299-a-tab1-edit-unchecked-1280.png, ac299-a-tab1-edit-unchecked-375.png |
| (a) ต่อ: แท็บ 1 บันทึกต่อโดยไม่แตะอะไร → `GET /store/carts/:id` billing ยังเป็น C (บั๊กต้นทาง) | ผ่าน (1280, 375) | Q1, D1 (`checkbox=false billing_after=C`) |
| AC-299 (b) กลับทิศ: บันทึกไม่ติ๊ก (C) → แท็บ 2 ติ๊กบันทึก → แท็บ 1 แก้ไข → `aria-checked=true` ไม่มี `billing-first-name-input`; บันทึกต่อ → billing = ที่อยู่จัดส่ง | ผ่าน (1280, 375) | Q2 |
| AC-299 (c) แท็บ 1 ที่ `step=delivery` → แท็บ 2 เลิกติ๊กบันทึก C → แท็บ 1 ใส่โค้ด → `billing-address-summary` = C; ลบโค้ด → ยัง C; กดแก้ไข → ไม่ติ๊ก | ผ่าน (1280, 375) | ac299-c-summary-follows-cart-1280.png |
| AC-299 (d) เลิกติ๊กค้าง + พิมพ์ billing ค้าง → ใส่โค้ด → ลบโค้ด → ยังไม่ติ๊ก ค่าที่พิมพ์อยู่; ติ๊กค้าง → ใส่โค้ด → ยังติ๊ก | ผ่าน (1280, 375) | Q4 |
| ปุ่ม back ของ browser (delivery → address) หลังแท็บ 2 เลิกติ๊ก → ไม่ติ๊ก ช่อง billing = C; บันทึกต่อ billing = C (ทั้งรอ 3 วินาทีและกดบันทึกทันที ×2 รอบ) | ผ่าน | E1/E1b (ภาพเหมือน ac299-a-tab1-edit-unchecked-1280.png ทุก byte — เก็บรูปเดียว) |
| ดับเบิลคลิก `submit-address-button` หลัง sync → ไป `step=delivery` ไม่มี `address-error-message`, billing = C | ผ่าน | E2 |
| เปลี่ยน billing ผ่าน Store API (ไม่ใช่ UI) → แท็บ 1 กดแก้ไข → ไม่ติ๊ก ช่อง billing = ค่าจาก API | ผ่าน | E3 |
| สามแท็บ: แท็บ 1 ฟอร์มเปิด (ไม่ติ๊ก) → แท็บ 3 ติ๊กบันทึก → แท็บ 1 ใส่โค้ด → ติ๊ก; แท็บ 2 เลิกติ๊กอีก → แท็บ 1 ลบโค้ด → ไม่ติ๊ก ช่อง = C | ผ่าน | E4 |
| แท็บ 2 เลิกติ๊กแต่ billing = shipping ทุก field → แท็บ 1 เห็นติ๊ก (spec ยอมรับ) | ผ่านตาม spec | E5 |
| digital-only สองแท็บ → แท็บ 1 แก้ไข: ค่าใหม่ตาม cart, ไม่มี checkbox, ไม่มี `pageerror` | ผ่าน | E6 |
| regression AC-295/AC-298/AC-266 (`sfui-26f`) + `core-4j-checkout-discount-address` | ผ่าน 17/17 | run-pr-regression |
| **develop `ed014acf`** (a)(b)(c) × 1280/375 + API: checkbox ค้างค่าเดิม (`Expected "false" Received "true"`, สรุปแสดง "ใช้ที่อยู่เดียวกับที่อยู่จัดส่ง"); บันทึกต่อ → billing C ถูกทับด้วยที่อยู่จัดส่ง | ทำซ้ำบั๊กได้ 7/7 | ac299-develop-stale-checked-1280.png, D1 (`checkbox=true billing_before=C billing_after=SHIP`) |

## ข้อสังเกต (ไม่ใช่ defect)
- O-1: กด back ของ browser แล้ว checkbox แสดงค่าเก่า (ติ๊ก) ชั่วครู่ < 100ms ก่อน sync เป็นไม่ติ๊ก (Next แสดง RSC จาก router cache ก่อนแล้วจึงได้ cart ใหม่) — กดบันทึกทันทีหลัง back 2 รอบก็ไม่ทับ billing จึงไม่ถือเป็น defect
- O-2: test ของ builder ไม่ได้ assert ผลต่อข้อมูล (บันทึกต่อจากแท็บ 1 แล้ว billing ใน cart ยังเป็น C) — qa ตรวจแล้วผ่าน (Q1/D1) เสนอเพิ่มใน AC-299 (a) เป็น follow-up ถ้าต้องการกัน regression ที่ต้นเหตุ
- screenshot เป็นภาพของ `addresses-section` ที่ mask ช่องอีเมล (สีชมพู) — ไม่มีอีเมลลูกค้า/secret
