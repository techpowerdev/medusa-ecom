# qa FS-40 (#682) + FS-39 (#681) — nit รอบ 52 (spec 03 กฎข้อ 44/45, AC-46/AC-47)
ทดสอบที่ 4695d425 (FS-40) merge กับ e8bf33c6 (FS-39) ในเครื่อง ไม่ได้ push · prod build · Stripe test mode + stripe listen ชุด event เดียวกับ CI · report/trace ฉบับเต็มอยู่ใน CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-47 (a) manual: race 2 รอบติดกัน (limit 3, qty 3) ไม่ออกจากหน้า checkout → ทั้งสองรอบได้ FLASH_LIMIT_EXCEEDED + คำนวณใหม่ (flash_units 3→2→1, ยอด ฿2,410→2,610→2,810 = API); รอบละ placeOrder 1 + applyPromotions 1; 15 วินาทีหลังจบไม่มี action เพิ่ม; console error/warning 0; ไม่มีการเปิดเอกสารใหม่ | pass | 01-manual-race-round2-390.png |
| AC-47 (b) race ทางบัตรแล้วเปิด /th/cart → ราคาใหม่ภายใน 15 วินาทีโดยไม่ reload (`fs-38-cart-reprice-retry.spec.ts`) · ออกจากหน้าระหว่าง retry → applyPromotions หยุด · Vitest fs-35/fs-38 ผ่าน 31/31 | pass (ดู D-1) | e2e fs-38 1/1 |
| AC-47 (c) PDP เลือกจำนวน 3 → cart quantity 3 แบ่งเป็นแถว flash × 2 / ปกติ × 1, variant ตรง; core-24 3/3, sfui-16 7/7 × 3 รอบ | pass | 02-pdp-qty3-cart-split-1280.png |
| AC-47 e2e FS-13 ลบ collection ใน afterAll | pass | e2e flash-sale-fs13 3/3 |
| AC-46 (d) `?order_id=` คืนเฉพาะ line ของ order นั้น (2 order, line_item_id ตรงกับ order item); ลูกค้าอื่นได้ 404 ไม่มี line_item_id หรือ variant หลุด; ไม่ login ได้ 401; order ไม่มีจริงได้ 404; ไม่ส่ง id หรือส่งทั้งสอง id ได้ 400 | pass | e2e qa (API) |
| AC-46 (e) แคมเปญ flash หมดอายุ + automatic promo อื่นที่ active → cart ไม่มี adjustment, allocation `lines: []`, PDP/cart ไม่มีราคา flash; promo อื่นยังลดตามปกติ; jest unit FS-39 ผ่าน 45/45 | pass | 03-expired-campaign-regular-price-1280.png |

## re-check FS-33 (หลัง b6c55e3d)
| กรณี | 1280 | 390 |
|------|------|-----|
| ใช้สิทธิ์ครบจาก order → PDP "ใช้สิทธิ์ครบ…ราคาปกติ" → กดเพิ่ม → cart ราคาปกติ ไม่มี adjustment → reload PDP ยังเป็นข้อความใช้สิทธิ์ครบ (ไม่ใช่ in_cart) | pass | pass — 04-fs33-limit-used-after-add-390.png |
| ยังไม่เคยใช้สิทธิ์ → เพิ่ม flash ครบสิทธิ์ (2) จาก PDP → ข้อความ "อยู่ในตะกร้า" | pass | pass |

## Negative / edge
| กรณี | ผล |
|------|----|
| "สองรอบใน mount เดียว" จาก UI จริงทำไม่ได้: หลังคำนวณใหม่ Medusa ลบ payment session (ยอดเปลี่ยน) → ขึ้น review-payment-reset-notice → กดเลือกวิธีใหม่ทำให้ PaymentButton mount ใหม่ ทางเดียวที่ทดสอบได้จึงเป็น Vitest | ข้อสังเกต |
| D-1 key กลายเป็น null ระหว่าง retry (แก้จำนวนใน cart ทำให้ allocation ไม่ stale แล้ว) → loop เดิมยังยิงต่อตาม backoff เดิม (0.3/1.3/3.3/6.3/10.3/14.3 วินาที) · ถ้า retry สำเร็จจะ applyPromotions เพิ่ม 1 ครั้ง + จำ key เก่า + โชว์ notice + refresh · สาเหตุ: effect `return` ก่อน `++generation` เมื่อ `due` ว่าง | defect เล็ก — แก้ใน PR เดียวกัน (cbc045b3 + unit test ที่ล้มก่อนแก้; e2e fs-38/fs-35 ผ่าน 3/3) |
| O-1 race เกิดระหว่างที่ reset notice ขึ้นอยู่ → กดเลือกวิธีใหม่ → คำนวณใหม่บน checkout ทับ session ที่เพิ่งสร้าง → ยืนยันแล้วได้ `kind: failed` → ข้อความ fallback โผล่ราว 18ms แล้วกลับเป็น reset notice + notice "สิทธิ์…เปลี่ยน" · ลูกค้าเลือกใหม่แล้วไปต่อได้ น่าจะเป็นพฤติกรรมเดิมของ FS-35 | ข้อสังเกต (backlog) |
| webhook replay (`stripe events resend` payment_intent.succeeded ของ PI ใน race ของ fs-38) → 200, order 43 = 43, refund ยัง 1 รายการ, cart ไม่ complete | pass |
| sfui-16 รันแยก 3 รอบ + รันต่อท้ายชุด flash 1 รอบ | pass ทั้งหมด (ไม่พบ flaky) |

FS-39 (backend): jest unit 3 ไฟล์ผ่าน 45/45; (d)(e) ผ่านผ่าน API จริง; integration `fs-32` ยืนยันโดย CI
