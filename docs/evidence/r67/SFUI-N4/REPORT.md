# QA SFUI-N4 — PR #1015 (spec 09 กฎ 118, AC-499/500) head cfb7a65c

ทดสอบบน prod build ตาม `ci.yml` (backend `medusa start`, storefront `next start`, Stripe key ปลอม) ที่ 375 และ 1280

| AC | Result | Evidence |
|----|--------|----------|
| AC-499 (unit wrapper) | pass | vitest `button.test.tsx` + `sfui-n1-delete-button-label.test.tsx` ผ่าน 26/26 |
| AC-500 (1) unit DeleteButton | pass | vitest ชุดเดียวกัน |
| AC-500 (2) static | pass | `sfui-26-forms.unit.spec.ts` ผ่าน 24/24 |
| AC-500 (3) e2e: dropdown, /cart ที่ 1280/375, สมุดที่อยู่ | pass | `core-19c` และ `sfui-20-address` ผ่าน 20/20 บน PR; 4 test ของ AC-500 (3) ล้ม 4/4 บน build ของ develop (red ก่อน); ac500-cart-delete-busy-1280.png, ac500-cart-delete-busy-375.png, ac500-dropdown-delete-busy-1280.png, ac500-address-delete-busy-375.png |
| AC-500 (4) regression กฎ 135 spec 01 | pass | `core-77` AC-176 ผ่าน; หลังลบใน dropdown `nav-cart-link` เปลี่ยนเป็น (1) และไม่มี attribute `aria-busy` |

## ตรวจจากมุมผู้ใช้ (qa spec ของตัวเอง ไม่ commit; ผ่าน 22/22 แบบ --repeat-each=2)

- ปุ่มลบใน /cart (1280/375), ลบใน dropdown (1280), ลบที่อยู่ (1280/375), บันทึกชื่อในบัญชี (isLoading) และเพิ่มลงตะกร้า (isLoading) ที่ 1280/375:
  - ระหว่างทำงานมี `aria-busy="true"` และ disabled
  - ดับเบิลคลิกแล้วคลิกซ้ำแบบ force ยังส่ง server action ครั้งเดียว
  - ทำเสร็จแล้ว `getAttribute("aria-busy")` เป็น null (ไม่ใช่ "false")
- dropdown ที่ 375px ไม่แสดงเมื่อ hover ตาม design เดิม (N/A)
- accessibility snapshot ระหว่างทำงาน ชื่อปุ่มไม่ซ้ำและไม่มี "กำลังโหลด":
  - ปุ่มลบ /cart: `button "ลบ เสื้อยืด Medusa ออกจากตะกร้า" [disabled]`
  - ปุ่มลบใน dropdown: `button "ลบ เสื้อยืด Medusa ออกจากตะกร้า" [disabled]: ลบ`
  - ปุ่มลบที่อยู่: `button "ลบ" [disabled]`
  - ปุ่ม isLoading: `button "กำลังดำเนินการ..." [disabled]` (ข้อความเดิมตาม AC-270)
- computed style ตอนยังไม่กด (w/h/padding/font/สี/radius/opacity) เหมือน build ของ develop ทุกปุ่มที่ 1280/375 เช่น ปุ่มลบ /cart 36×36, ลบที่อยู่ 64.7×36 padding 8px 12px, ปุ่ม isLoading สูง 36
  - ระหว่างทำงาน opacity 0.5 และ pointer-events none จาก disabled ของ shadcn
  - ปุ่มลบที่อยู่เพิ่งได้ disabled ใน PR นี้ ตอนลบจึงจางลงเป็นครั้งแรก ตั้งใจตามกฎ 118b
- ผลพลอยได้: บน develop ปุ่มเพิ่มลงตะกร้ามี `aria-busy="false"` ค้าง (จาก `aria-busy={flash.loading}`) PR นี้แก้เป็นไม่มี attribute

## Edge: ลบที่อยู่แล้ว server action ตอบ 500 (route mock, 1280/375)

**D1 (ข้อสังเกต ไม่อยู่ใน AC, severity ต่ำ — follow-up):**
- ทำซ้ำ: มีที่อยู่ 1 รายการ → server action ตอบ 500 → กด "ลบ" → รอ 5 วินาที
- คาด: spinner หาย ปุ่มกดลองใหม่ได้ และมี error ภาษาไทย
- จริง: ปุ่มค้าง `aria-busy="true"` + disabled, spinner หมุนไม่หยุด, ไม่มีข้อความ error, เกิด unhandled `pageerror: Internal Server Error` ต้อง reload (reload แล้วที่อยู่ยังอยู่)
- สาเหตุ: `removeAddress` ใน `edit-address-modal.tsx` ไม่มี try/finally มาตั้งแต่ก่อน PR นี้ (บน develop spinner ก็ค้าง แต่ปุ่มไม่ disabled — อนุมานจาก diff)
- ภาพ: edge-address-delete-500-stuck-1280.png

## Defects

ไม่พบใน AC (D1 เป็น follow-up)

## Screenshot

- ac500-cart-delete-busy-1280.png
- ac500-cart-delete-busy-375.png
- ac500-dropdown-delete-busy-1280.png
- ac500-address-delete-busy-375.png
- edge-address-delete-500-stuck-1280.png

CI artifact: `e2e-evidence-<i>` ของ run PR #1015
