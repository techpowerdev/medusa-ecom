# QA — SFUI-24b (PR #641) กล่องทักทายที่อยู่ไม่เยื้อง + ตัวกรองข้าม "Default option"

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 51 กฎ 86–87, AC-76–77
- commit ที่ตรวจ: `e736b605` (`feat/SFUI-24b-greeting-default-option`)
- สภาพแวดล้อม: backend `NODE_ENV=production` จาก `.medusa/server` และ storefront `next build` + `next start`; DB ใหม่ (migrate + seed); Chromium ของ Playwright; ไม่ใช้ Stripe เพราะไม่มี spec ที่เกี่ยวข้องต้องใช้
- report/trace ฉบับเต็ม: CI artifact `e2e-evidence` ของ PR #641 (เก็บ 14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-76 | pass | checkout-greeting-1280.png, checkout-greeting-390.png, checkout-select-filled-390.png |
| AC-77 | pass | store-filters-1280.png, store-filters-390.png |

## ผลรัน
| ชุด | ผล |
|-----|----|
| unit Vitest `src/sfui-24b-default-option.test.ts` | ผ่าน 5/5 |
| e2e `e2e/sfui-24b-manual-findings.spec.ts` (AC-76 ที่ 1280 + 375, AC-77 แบบ route mock) | ผ่าน 2/2 |
| regression 17 spec | ผ่าน 52/52 (3.4 นาที) |
| QA จากมุมผู้ใช้ ข้อมูลจริงไม่ mock ที่ 1280×800 และ 390×844 (`isMobile` + `hasTouch`) | ผ่าน 5/5 |

regression ที่รัน:
- อ้าง `saved-address-greeting`: `core-4e-checkout-polish`, `sfui-9c-font`
- อ้าง address-select: `core-4g-checkout-polish`, `group-buy-join`, `sfui-11b-field-errors`, `sfui-18-thai-address`, `sfui-12c-feature-forms`, `sfui-21-forms`, `sfui-20-address`, `sfui-16-select`, `sfui-3c-select`
- อ้าง refinement ของ `/store`: `core-87-facet-heading`, `core-93-label-chip`, `sfui-19d-refinements`, `sfui-4-store`, `thai-ui-pages`, `core-15-store-search-error`

## สิ่งที่ตรวจจากมุมผู้ใช้
**checkout ของลูกค้าที่มีที่อยู่บันทึกไว้ 2 รายการ**
- ขอบซ้ายของกล่อง greeting, ข้อความ "สวัสดีคุณ… ใช้ที่อยู่ที่บันทึกไว้", trigger `shipping-address-select` และช่อง `shipping-first-name-input` เท่ากันที่ x = 24px ทั้ง 1280 และ 390
- ขอบขวาของ trigger ตรงกับช่องนามสกุล (680 / 366) กว้างเต็มฟอร์ม; trigger และ `submit-address-button` สูง 36px; ไม่ล้นแนวนอน

**Select ที่อยู่**: คลิก (1280) / แตะ (390) มี 2 ตัวเลือก; เลือก B ฟอร์มเติมตาม B และ trigger แสดง `address_1` ของ B; เลือกกลับ A ฟอร์มเติมตาม A

**`/th/store`**
- ข้อมูล: บัตรกำนัลที่สร้างผ่าน admin API แบบเดียวกับ `createDefaultOptionAndVariant` ของ dashboard 2.22.1 (option `Default option` ค่า `Default option value`) + สินค้า seed ที่มี option `ขนาด`
- ไม่มีหัวกลุ่มหรือ chip "Default option value"; บัตรกำนัลยังขึ้นในผล
- ตัวกรองอื่น: เลือก `M` → chip "ขนาด: M" (36px) ผลจาก 4 เหลือ 2; ยกเลิก/ลบด้วย chip ผลกลับเป็น 4; ไม่ล้นแนวนอนที่ 390

## Negative / edge case
| กรณี | ผล |
|------|----|
| option ชื่อ "Default option" แต่ค่าอื่น (`แดง`) | ยังแสดงกลุ่ม "Default option" ปุ่มเดียว `แดง(1)` ตรงตามกฎ 87 |
| deep link `?product[refinementList][option_values][0]=Default option:Default option value` | ผลเหลือบัตรกำนัล 1 ชิ้น และ chip แสดง "Default option: Default option value" (ลบได้) — ข้อสังเกต ไม่ใช่ defect: กฎ 87 ครอบเฉพาะ `groupItems` และเข้าได้เฉพาะ URL ที่พิมพ์เอง |
| สลับเลือกที่อยู่ไปกลับ | ฟอร์มเติมตามที่อยู่ล่าสุดทุกครั้ง ไม่มีค่าค้าง |

## Defect
ไม่พบ defect ของ AC-76 และ AC-77

ข้อสังเกต (นอก spec): chip ของ deep link ด้านบนยังแสดง "Default option: Default option value" — ถ้าต้องการให้หายทุกที่ ต้องมีกฎ/task ใหม่ (`current-refinements.tsx` `refinementLabel`)
