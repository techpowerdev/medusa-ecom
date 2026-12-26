# QA CORE-N46 (#1139) — ปลายทาง focus หลังยืนยันโค้ดแทนราคาแฟลช

PR นี้ไม่แก้โค้ดแอป (มีแค่ e2e + unit) → รันบน prod build ของ develop `3069c404` (โค้ดแอปเหมือน head `95f02f2f`) ด้วย spec ของ PR

| AC | Result | Evidence |
|----|--------|----------|
| AC-689 | pass | unit `src/core-n46-flash-confirm-focus.test.tsx` 2/2 |
| AC-690 | pass | e2e `e2e/core-n33-public-promo-flash-confirm.spec.ts` pass + QA e2e 7/7 (ไม่บังคับภาพ) |

## QA e2e (1280, ตะกร้ามีสินค้าแฟลช → `add-discount-button` → การ์ด "ใช้โค้ด" → ยืนยัน)
| หน้า | วิธียืนยัน | กล่องปิด + focus `add-discount-button` (และยังอยู่หลัง cart refresh) |
|---|---|---|
| /cart | คลิก | pass |
| /cart | Tab → Enter | pass |
| /checkout?step=address | คลิก | pass |
| /checkout?step=address | Tab → Enter | pass |
| notice จาก `/th/promo/<code>?to=/cart` → `pending-promo-apply` | คลิก | pass |
| notice จาก `?to=/checkout?step=address` | Enter | pass |

- ระหว่างส่ง focus ไม่เคยตกที่ `body`
- Negative: dblclick ปุ่มยืนยัน → `applyPromotions` 1 ครั้ง, `discount-row` 1 แถว

HTML report + trace (เฉพาะ test ที่ล้ม): CI artifact `e2e-evidence-<i>`
