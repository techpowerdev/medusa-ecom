# QA SFUI-N13 — ปุ่ม busy คืน focus ให้ปุ่มเมื่อเสร็จ/ล้ม (PR #1043)

spec: `docs/spec/09-storefront-shadcn-ui.md` กฎข้อ 127, AC-547, AC-548 (Q-R69-1 = ข, Q-R69-2 = ก) · head `42126acb` · prod build (`medusa start` + `next start`, Stripe key ปลอม) · 375 / 1280 · เทียบ base `fc7c36cf`

| AC | Result | Evidence |
|----|--------|----------|
| AC-547 | pass | unit `src/components/button.test.tsx` 26/26; mutant ถอด `el.focus` → 4 test ล้ม |
| AC-548 (1) ลบที่อยู่ล้ม (คีย์บอร์ด/เมาส์) | pass | `n13-address-delete-fail-focus-375.png`, `n13-address-delete-fail-focus-1280.png` |
| AC-548 (2) ลบแถว /cart ล้มด้วยคีย์บอร์ด | pass | `n13-cart-row-delete-fail-focus-1280.png` (focus ring ของ theme จาง — ยืนยันด้วย `document.activeElement`) |
| AC-548 (3) search-submit (Tab+Enter/คลิก) + AC-546 | pass | `n13-search-submit-focus-375.png` (ยืนยันด้วย `document.activeElement`) |
| AC-548 (4) regression | pass | sfui-20-address + core-19c + sfui-n9 33/33; สุ่มตรวจ 11 ไฟล์ (sfui-19-button-size, core-23c, sfui-12a, core-4f, core-91, core-14, sfui-26-account, core-24, sfui-21-forms, core-73, sfui-27) ผ่าน (AC-57 ×2 skip — ต้องใช้ Stripe จริง รอ CI) |

## ตรวจจากมุมผู้ใช้ (375 และ 1280)

- ลบที่อยู่: Tab ไปปุ่ม "ลบ" → Space → server action ตอบ 500 → ข้อความ "ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" (`role="alert"`) และ focus กลับที่ปุ่มลบพร้อม focus ring, scroll ไม่ขยับ จากนั้นกด Enter อีกครั้งลบสำเร็จ — บน base focus อยู่ที่ body
- /cart: ลบแถวล้มด้วยคีย์บอร์ด → focus กลับปุ่มลบของแถวนั้น ข้อความ error `role="alert"` แถวยังอยู่ครบ
- ค้นหา: Tab ไป `search-submit` + Enter/Space หรือคลิก → หลังผลขึ้น focus อยู่ที่ปุ่ม; Enter จากช่องค้นหา → focus ยังอยู่ที่ช่อง (AC-546)
- login รหัสผิด: Tab ไป `sign-in-button` + Enter → หลังล้ม focus กลับที่ปุ่ม และ `login-error-message` เป็น `role="alert"` — บน base focus อยู่ที่ body
- เพิ่มลงตะกร้า (PDP) ด้วย Enter → หลังเสร็จ focus อยู่ที่ `add-product-button` — บน base อยู่ที่ body
- บันทึกชื่อในบัญชี: ระหว่างทำงานปุ่ม busy + disabled ส่งครั้งเดียว และสำเร็จ

## Negative / edge

- กดซ้ำระหว่าง busy (Enter, Space, ดับเบิลคลิก force, click force, dispatchEvent) ที่ปุ่มลบที่อยู่, login, บันทึกชื่อ, เพิ่มลงตะกร้า, ค้นหา → server action/navigation ยิงครั้งเดียว
- ระหว่าง busy ผู้ใช้ Tab ไปปุ่ม "แก้ไข" → หลังล้ม focus ยังอยู่ที่ "แก้ไข"; คลิก "เพิ่มที่อยู่ใหม่" (modal เปิด) → focus อยู่ใน modal ต่อ (`n13-no-focus-steal-modal-1280.png`); Shift+Tab กลับช่องค้นหาระหว่างรอ → focus ยังอยู่ที่ช่อง
- `aria-busy="true"` ระหว่างทำงาน หลังเสร็จไม่มี attribute
- ลบสำเร็จ (ปุ่มหาย) ใน dropdown และ /cart: ไม่มี error ใน console
- ไม่พบ hydration warning/error ใน console ทั้ง 9 หน้า (home, store, PDP, cart, search, account, profile, addresses, orders) และหน้า login
- computed style ตอนปกติของ `search-submit`, `address-delete-button`, `add-product-button`, `save-button` (375/1280) เท่ากับ base ทุกค่า (font, padding, สี, radius, ความสูง 36px, ความกว้าง)

## Defects

ไม่พบ

## ข้อสังเกต

- N-1: ถ้ากด Space ระหว่างรอ หน้าจะเลื่อน (focus อยู่ที่ body) พอคืน focus ด้วย `preventScroll` ปุ่มอาจอยู่นอกจอ — เป็นไปตามกฎ 127(b)
- N-2: บันทึกชื่อสำเร็จแล้ว panel หุบ (ปุ่ม inert) และลบสำเร็จใน dropdown/cart → focus ไปที่ body — นอกขอบเขต (Q-R69-2 = ก)
- N-3: 404 ของ RSC prefetch `/th/products/*` ใน console ที่ 1280 หลังเพิ่มสินค้า — มีบน base เหมือนกัน ไม่ใช่ของ PR นี้

## Screenshot

- `n13-address-delete-fail-focus-375.png` — ลบล้ม: focus ring ที่ปุ่ม "ลบ" + ข้อความ error
- `n13-address-delete-fail-focus-1280.png`
- `n13-cart-row-delete-fail-focus-1280.png`
- `n13-search-submit-focus-375.png`
- `n13-no-focus-steal-modal-1280.png` — เปิด modal ระหว่างรอ แล้วไม่ถูกดึง focus กลับ

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>`
