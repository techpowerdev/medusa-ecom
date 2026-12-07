# QA — SFUI-28 (PR #766) ช่อง billing ใน checkout ตาม `cart.billing_address`

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 112 / AC-295 · prod build (backend `medusa start` จาก `.medusa/server`, storefront `next build` + `next start`)
Stripe test key (ไม่มีการชำระเงินในกรณีทดสอบ) · Playwright 1.64.1 + chrome-headless-shell 1243 (executablePath ชั่วคราว — เครื่องไม่มี build 1248) · หา element ด้วย `data-testid`

**ผล: ผ่าน ไม่พบ defect** — PR ผ่าน 14/14 กรณี (1280 + 375); develop ผ่าน 12/14 (ล้มเฉพาะกรณีสองแท็บ)

| AC / checklist | ผล | หลักฐาน |
|----|--------|----------|
| AC-295 (1) ติ๊ก → บันทึก → แก้ไข → เลิกติ๊ก → billing = ที่อยู่ที่บันทึก (1280, 375) | ผ่าน | ac295-01-pr-unticked-billing-375.png |
| AC-295 (2) พิมพ์ billing ค้าง → ใส่/ลบโค้ดส่วนลด → ค่าที่พิมพ์ยังอยู่ (1280, 375) | ผ่าน | QA spec C2 · `core-4j` AC-111 |
| AC-295 (3) ใบเสร็จแยก → บันทึก → กล่องสรุปถูก → แก้ไข → ค่าถูก (1280, 375) | ผ่าน | ac295-02-pr-separate-billing-summary-375.png |
| AC-295 (4) cart digital-only (EV-7c): แก้ไขหลังบันทึก, reload, สองแท็บ | ผ่าน | ac295-03-pr-digital-only-two-tab-375.png · `ev-7c` 2/2 |
| AC-266 (2) error ใต้ช่อง billing (regression) | ผ่าน | `sfui-26f` AC-266 (2) |
| e2e AC-295 ของ builder (`sfui-26f`) + regression `core-4j`, `ev-7c` | ผ่าน 8/8 | รันในเครื่อง |
| สองแท็บ: แท็บ B บันทึกใบเสร็จ Y ขณะแท็บ A ค้างที่ `step=address` → A ใส่โค้ด (cart refresh) → เลิกติ๊ก | **PR ผ่าน / develop ล้ม** | ac295-04-pr-two-tab-synced-1280.png (Y) · ac295-05-develop-two-tab-stale-1280.png (ค่าเก่า X) |

บน develop แท็บ A แสดงที่อยู่เก่า — ถ้ากดบันทึกต่อ ใบเสร็จที่แท็บ B บันทึกจะถูกทับเงียบๆ; PR แก้กรณีนี้แล้ว

## edge / ข้อสังเกต (ไม่ใช่ defect)
- กดบันทึกสองครั้งติดกัน → ไป `step=delivery` ไม่มี `address-error-message` ค่าใบเสร็จถูกต้อง (ผ่าน)
- แท็บ A พิมพ์ billing ค้าง (Z) ระหว่างแท็บ B บันทึก Y แล้ว A ใส่โค้ด → PR แทนด้วย Y ตามกฎ 112 (แบบเดียวกับ shipping); develop คง Z — ถ้าต้องการเก็บค่าที่พิมพ์ค้างต้องเปลี่ยนกฎ
- กล่องสรุปใบเสร็จอ่านจาก checkbox ในฟอร์ม (`sameAsBilling`) ไม่ใช่ cart — ฟอร์ม mount ใหม่ทุก step จึงไม่พบผลกระทบ
