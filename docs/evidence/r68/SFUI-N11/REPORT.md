# QA SFUI-N11 — ปุ่มค้นหาระหว่างรอผลกว้างเท่าเดิม (PR #1033)
spec: `docs/spec/09-storefront-shadcn-ui.md` กฎข้อ 125, AC-545 (Q-R68-1 = ก) · ตรวจที่ head ของ #1034 `c39a5ebf` (รวม N11 `2b45e49b`) · prod build (`medusa start` + `next start`, Stripe key ปลอม) · 375 / 1280 · เทียบ develop `daaf2146`

| AC | Result | Evidence |
|----|--------|----------|
| AC-545 (1) | pass | `n11-pending-375.png`, `n11-pending-1280.png` |
| AC-545 (2) | pass | `button.test.tsx` 16/16 (wrapper ไม่แก้) |
| AC-545 (3) | pass | `sfui-26-forms.unit` AC-500 (2)/AC-487 (b) ผ่าน; regression AC-514 (5) ผ่าน 49/50 (`core-50` AC-145 1280 ✕ ตาม spec — font บน macOS) |
| กฎ 115b (reduced motion) | pass | `n11-reduced-motion-1280.png` |

## ตรวจจากมุมผู้ใช้
- กั้น request ด้วย route mock แล้วกดค้นหา 3 แบบ (Enter, คลิก, Space ที่ปุ่ม) ที่ 375 และ 1280 ได้ผลเหมือนกัน:
  - ระหว่างรอ: ปุ่ม `aria-busy="true"` + disabled มี svg 1 ตัว (`aria-hidden="true"`) อยู่กึ่งกลางปุ่ม (ต่าง 0px ทั้ง x และ y) spinner หมุน ข้อความ "ค้นหา" ยังอยู่แต่สี `rgba(0,0,0,0)`
  - accessibility snapshot `button "ค้นหา" [disabled]` ไม่มี "กำลังดำเนินการ..." และไม่มี role=status
- ความกว้างก่อนกด / ระหว่างรอ / หลังผลขึ้น ต่าง 0px ทุกเคส: ปุ่ม 63.625px, ช่องค้นหา 255.375px (375) และ 504.375px (1280) — บน develop ปุ่มกว้างเป็น ~155px ระหว่างรอ
- หลังผลขึ้น: ปุ่มไม่มี svg ไม่มี aria-busy กดได้ ชื่อยัง "ค้นหา"
- prefers-reduced-motion: `animation-name: none` และ transform ห่าง 300ms ไม่เปลี่ยน
- computed style ปุ่มตอนยังไม่กด 17 ค่า (width, height, padding, font, สี, radius ฯลฯ) เท่ากับ develop ทั้ง 375/1280 — markup ต่างแค่ class `relative`

## Edge
- Enter 5 ครั้งติดแล้วคลิกระหว่างรอ: navigation 1 ครั้ง URL ถูก aria-busy ไม่ค้าง
- ค้นคำเดิม (URL เดิม) และคำว่าง (`?q=`): aria-busy ไม่ค้าง
- คำไทย "เสื้อ" และอักขระพิเศษ: encode ถูก หัวข้อและค่าในช่องตรงกับคำที่ค้น
- search drawer (AC-514 (2)): ระหว่างรอ `search-drawer-pending` (role=status) ปล่อยแล้ว drawer ปิดไปหน้า /search ได้

## Defects
ไม่พบ

## Screenshot
- `n11-pending-375.png`
- `n11-pending-1280.png`
- `n11-reduced-motion-1280.png` (เฉพาะปุ่ม)

CI artifact: `e2e-evidence-<i>` ของ run train
