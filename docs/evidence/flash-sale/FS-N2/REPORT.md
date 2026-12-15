# QA FS-N2 — /store server action ข้อมูล flash ล้มฝั่ง browser (PR #839)

Spec: `docs/spec/03-flash-sale.md` หัวข้อ "Follow-up รอบ 62 — FS-N2", กฎข้อ 54, AC-371–372
head ที่ตรวจ: `0bb77e71`
สภาพแวดล้อม: prod build ในเครื่อง (backend `NODE_ENV=production medusa start`, storefront `next build && next start`), DB/Redis แยกของ qa

| AC | Result | Evidence |
|----|--------|----------|
| AC-371 | pass | unit `src/fs-n2-store-hits-action-error.test.tsx` 3/3 (กรณี 1–3) + `src/fs-n1-store-hits-flash-keep.test.tsx` 2/2 (ไม่แก้ไฟล์); eslint `store-hits/index.tsx` ไม่มี `react-hooks/exhaustive-deps` (เหลือ `react-hooks/refs` 2 จุดที่อยู่นอก scope ตาม spec) |
| AC-372 | pass | ac372-store-action-error-1280.png (จาก `e2e/fs-n2-store-action-error.spec.ts`), ac372-store-action-error-375.png — abort เฉพาะ action ข้อมูล flash แล้วค้นชุดใหม่ที่ยังมี X: ไม่มี `pageerror`, `products-list` แสดง, X แสดง ฿1,000 ไม่มี `flash-price`; spec ของ PR รันซ้ำผ่าน 7/7 รอบ, `e2e/flash-sale-fs14.spec.ts` ผ่าน 5/5 |

## ตัวควบคุมเชิงลบ (ยืนยันว่า test จับ bug ได้จริง)
- prod build ที่ใช้ `store-hits/index.tsx` ของ develop → `e2e/fs-n2-store-action-error.spec.ts` ล้มด้วย `pageerror ["Failed to fetch","Failed to fetch"]`
- e2e ของ qa กรณีล้มเฉพาะ `getActiveFlashSales` บน build เดียวกันล้มเช่นกัน

## Negative / edge case (spec ชั่วคราวของ qa, `--repeat-each=3` ผ่าน 15/15)
| กรณี | ผล |
|------|----|
| กรณีปกติ ค้นจาก [X,Y] เป็น [X] (กฎข้อ 53) ที่ 1280/375 | pass — บันทึกทุกเฟรม (rAF ~110 เฟรม) ราคา flash ไม่กระพริบเป็นราคาปกติเลย, X ค้างที่ ฿800 (rule53-normal-flash-1280.png) |
| action ล้มระหว่างค้นชุดใหม่ [X] เป็น [X,Y] ที่ 1280/375 | pass — ไม่มี pageerror, X และ Y แสดง ฿1,000; console error มีแค่ `Failed to load resource: net::ERR_FAILED` ซึ่งเป็น log เครือข่ายของ Chromium จาก request ที่ test สั่ง abort เอง (ไม่มี error จากโค้ดแอป) |
| action กลับมาใช้ได้แล้วค้นชุดใหม่ | pass — X ได้ ฿800 คืน (ยิงใหม่ตามกฎข้อ 23c) |
| ล้มเฉพาะ `getActiveFlashSales` (`listVariantIdsByProduct` ผ่าน) | pass — ราคาปกติ ไม่มี pageerror |
| ค้นเร็ว A→B→C โดย A, B ล้มแต่ C ผ่าน | pass — X ได้ ฿800 และค้างไว้ ไม่มี pageerror |
| ค้นเร็ว A→C→B โดยล้มเฉพาะ B ตัวสุดท้าย | pass — X แสดง ฿1,000 ไม่มี pageerror |
| กด Enter ซ้ำ 4 ครั้งด้วยคำเดิมขณะ action ล้ม | pass — ไม่มี pageerror และแสดงราคาปกติ |

## CI artifact
Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: artifact `e2e-evidence-<i>` ของ CI run ของ PR #839
