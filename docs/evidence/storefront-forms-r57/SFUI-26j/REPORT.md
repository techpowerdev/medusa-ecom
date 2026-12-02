# QA — SFUI-26j (PR #736) spinner ของ shadcn + ปุ่ม loading

- spec: `docs/spec/09-storefront-shadcn-ui.md` หัวข้อรอบ 57 กฎ 105, AC-270
- production build ของ PR (`673e0823`) เทียบ production build ของ develop (`26fa9d48`) backend/DB เดียวกัน, 1280 + 375, Stripe test mode + `stripe listen`
- e2e `--repeat-each=3`: workers=1 (sfui-16, core-47, core-19c, core-4h, core-40) PR 45/45, develop 45/45; workers=2 (sfui-16, core-47, core-23b) PR 30/30, develop 29/30 (sfui-16 16d AC-46 flaky บน develop)
- e2e ที่ builder เห็นล้มตอน 2 worker ไม่ได้มาจาก PR — เวลาเท่า develop: AC-45 PR 31.6–32.7 วิ / develop 31.5–31.8 วิ; AC-49 PR 1.9–3.2 / develop 1.7–3.1; core-47 PR 3.9–11.3 / develop 3.9–6.4

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-270 | ปุ่ม `isLoading` แสดง spinner (`role=status` "กำลังโหลด") ก่อน "กำลังดำเนินการ..." ปุ่ม disabled — login, บันทึกที่อยู่, ยืนยันสั่งซื้อด้วยบัตร: สูง 36px spinner 16px ข้อความไม่ล้นที่ 375 | pass | 04-login-button-loading-375.png, 05-place-order-card-loading-375.png |
| AC-270 | spinner ในตะกร้า (เปลี่ยนจำนวน/ลบ) 16×16 ตำแหน่ง x/y สีเดียวกับ develop 1280/375 ไม่ล้นแนวนอน | pass | 01-cart-qty-spinner-375.png, 02-cart-delete-spinner-1280.png |
| AC-270 | `account-nav-pending` 12px, ml 8px, align-middle, สี muted-foreground เท่าเดิม | pass | 03-account-nav-pending-1280.png |
| AC-270 | static: ไม่มี `LoaderCircle`+`animate-spin`/"Loading" นอก `ui/`, `spinner.tsx` อยู่ใน `shadcn-ui.json`; e2e core-4h/core-40 | pass | `test:e2e:unit` + e2e |
| AC-270 | จ่ายบัตร 4242 สำเร็จถึง confirmed 1280/375; `elementFromPoint` ยืนยันจุดคลิกอยู่บนปุ่ม ไม่ตก iframe | pass | metric ของ qa (ภาพ confirmed มีอีเมลทดสอบจึงไม่แนบ) |
| AC-270 | spinner ราคาค่าส่ง (`shipping`) | ยืนยันจากหน้าจอไม่ได้ — seed มีแต่ option flat; พิสูจน์ด้วย static | — |

Screen reader: PR อ่าน "กำลังโหลด" ได้ทุกจุด (develop svg อยู่ใน `aria-hidden` ไม่มีชื่อ ยกเว้น nav pending)

## Edge case
| กรณี | ผล |
|------|----|
| dblclick ปุ่มลบสินค้า → server action 1 ครั้ง backend เหลือ 1 แถว | pass |
| dblclick login → action 1 ครั้ง | pass |
| dblclick "ยืนยันคำสั่งซื้อ" บัตร Stripe → order เดียว | pass |
| เปลี่ยนจำนวนที่ 375 Select ไม่ถูกเลื่อน | pass |
| `prefers-reduced-motion: reduce` → spinner ยังหมุน | ข้อสังเกต |

## ข้อสังเกต (ไม่ใช่ defect)
1. ระหว่าง loading ชื่อปุ่มอ่านเป็น "กำลังโหลด กำลังดำเนินการ..." (ซ้ำความ) + spinner เป็น live region อีกตัว — อาจให้ spinner ในปุ่มเป็น `aria-hidden`
2. spinner หมุนแม้ reduced motion (ไม่มี `motion-reduce:`)
3. nav pending เปลี่ยนรูปทรงจากวงแหวน border เป็น Loader2 ขนาด/สีเท่าเดิม (ตามกฎ 105)

## Defects
ไม่พบ

## Screenshot
`01-cart-qty-spinner-375.png`, `02-cart-delete-spinner-1280.png`, `03-account-nav-pending-1280.png`, `04-login-button-loading-375.png`, `05-place-order-card-loading-375.png` — ไม่มีอีเมล/ที่อยู่ลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #736
