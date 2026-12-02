# QA SFUI-26l — ชุดช่องเข้าร่วมกลุ่มใช้ react-hook-form + zod (PR #741)

- spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 107, AC-279
- production build + Stripe test mode เทียบ develop `43b2a7b2`; รอบแรกที่ `2a9411f4` พบ D1 → แก้ที่ `4dcd0a6c` แล้วตรวจหน้าตา/N1 ซ้ำ

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-279 (1) | unit `group-join.test.tsx` + schema | pass | vitest 22/22 |
| AC-279 (2) | static `<form>`/`Controller`/`useForm`/sync aff | pass | `sfui-26-forms.unit.spec.ts` |
| AC-279 (3) | e2e group buy เดิม (`group-buy-join`, `group-buy-group-page`, `group-buy-ui-polish`, `sfui-12c-feature-forms`) | pass | 18/18 chromium |
| กฎ 107a/b | จำนวนต่อแถว 0 / ว่าง / 150 / 1.5 → error ไทยใต้ช่อง + `aria-invalid` + description, focus ถูกช่อง, ไม่ยิง action, แก้ค่าแล้ว error หาย (1280 + 375) | pass | ac279-row-quantity-0-375.png |
| กฎ 107c | 409 `GB_UNITS_LIMIT_EXCEEDED` → `group-units-limit`, `group-join-error` = 0, focus ช่องจำนวนแรก | pass | ac279-server-units-limit.png |
| กฎ 107c | `GB_SHIPPING_PROFILE_NOT_COVERED` จาก backend จริง → error ใต้ช่องจัดส่ง + aria + focus | pass | ac279-shipping-not-covered.png |
| กฎ 107c | `GB_GROUP_FULL` → `group-join-error` เดิม | pass | e2e `group-buy-join` |
| กฎ 107d | เข้าร่วมผ่าน `/r/<affiliate>` → กลุ่มสำเร็จ → จ่ายบัตร 4242: S×2 + M×1 ฿1,593 + ส่ง ฿10 = ฿1,603 captured, `affiliate_token` ตรง cookie, มี commission entry | pass | ac279-paid-4242.png |
| กฎ 107d | dblclick เข้าร่วม = 1 join, dblclick เลือกวิธีจัดส่ง = 1 prepare; คีย์บอร์ดล้วนครบ | pass | spec สำรวจของ qa |
| หน้าตาเท่า develop | แถวรายการที่เลือก (`getComputedStyle` + กล่องจริง): 375 แถว 64px = develop, 1280 แถว 44px = develop; ช่องจำนวน 80×36 (develop 80×34 — Input สูง 36px ตามกฎ 99); font 16px@375 / 14px@1280 (default ของ Input โดยตั้งใจ); ชื่อสินค้าอ่านได้ ไม่ล้นแนวนอน; control อื่นเท่า develop | pass (หลังแก้ D1) | d1-fixed-selection-row-375.png |
| กฎ 99 (N1) | หลัง 409 ช่องจำนวนแรก `aria-invalid` + `aria-describedby` → `group-units-limit` (accessible description) แก้ค่าแล้วหาย | pass | ac279-server-units-limit.png |

e2e รอบหลังแก้: `sfui-26l-group-join-layout` + `group-buy-join` 9/9

## Edge case
- เกินสิทธิ์ทางช่องต่อแถว: ข้อความขึ้นทันที ปุ่มทั้งสอง disabled กด Enter ไม่ยิง action
- Enter ในช่องจำนวนก่อนโหลดวิธีจัดส่ง: ไม่ยิง action ไม่มี error ค้าง
- กลุ่มหมดเวลาระหว่างอยู่บนหน้า: กล่อง error ยังแสดงหลังปุ่มหาย
- ยังไม่ login: กดเข้าร่วม → หน้า login ไม่มี action
- ที่ 375 ข้อความ error ใต้ช่องจำนวนตัดสองบรรทัด (ช่องกว้าง 80px) อ่านได้ไม่ล้น

## Defects
- **D1 (major, หน้าตา) → แก้แล้วที่ `4dcd0a6c`**: ที่ 375 แถวรายการที่เลือกสูง 428px ชื่อถูกบีบเป็นคอลัมน์ตัวอักษรเดียว ช่องจำนวน 204px (`Field` แนวตั้ง `[&>*]:w-full` ทับ `w-20`) → `Field className="w-20 shrink-0"` + e2e layout
- **N1 (minor, a11y) → แก้แล้ว**
- หมายเหตุ: seed มีวิธีจัดส่งให้ t-shirt แค่ Standard — "เลือกวิธีจัดส่งอื่นแล้ว error หาย" ครอบเฉพาะ unit

## Screenshot
`ac279-row-quantity-0-375.png`, `ac279-server-units-limit.png`, `ac279-shipping-not-covered.png`, `ac279-paid-4242.png`, `d1-fixed-selection-row-375.png` (≤ 86KB ไม่มีอีเมล)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #741
