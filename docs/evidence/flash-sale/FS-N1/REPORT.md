# QA FS-N1 — /store คงราคา flash ระหว่างรอชุดผลค้นหาใหม่ (PR #829)

Spec: `docs/spec/03-flash-sale.md` กฎข้อ 53/53a, AC-364–365
head ที่ตรวจ: `de35909b` (ผลสุดท้าย) — ก่อนหน้านี้ตรวจรอบแรกบน `34e12ac0` ด้วย
สภาพแวดล้อม: prod build ในเครื่อง (backend `NODE_ENV=production medusa start`, storefront `next build && next start`), DB/Redis แยกของ qa

| AC | Result | Evidence |
|----|--------|----------|
| AC-364 | pass | ac364-store-375.png, ac364-store-1280.png — บันทึกสถานะการ์ดทุกเฟรม (requestAnimationFrame) ขณะพิมพ์ต่อ (ชุดผลค้นหาเปลี่ยน 2 ครั้ง), ค้นซ้ำ + Enter, เปลี่ยนลำดับครบทุกตัวเลือก (ชุดผลค้นหาเปลี่ยน 4–5 ครั้ง) และ A→B→C เร็ว โดยหน่วง server action 1.5 วินาทีให้ช่วงรอยาวขึ้น: การ์ด X ไม่มีการเปลี่ยน flash → ราคาปกติเลยสักครั้ง, Y ไม่ได้ราคา flash ทุกเฟรม; unit `src/fs-n1-store-hits-flash-keep.test.tsx` 2/2 |
| AC-365 | pass | `e2e/flash-sale-fs14.spec.ts` บน de35909b: ทั้งไฟล์ `--repeat-each=2` 10/10 + `:203` และ `:294` `--repeat-each=15` 30/30 (บน 34e12ac0: 5/5 + 15/15 + 30/30); ac364-store-375.png ราคา flash และราคาขีดฆ่าอยู่ในกรอบการ์ดที่ 375px |

## ตัวควบคุมเชิงลบ (ยืนยันว่า test จับ bug ได้จริง)
- unit ของ PR รันกับ `store-hits/index.tsx` ของ develop → ล้ม 2/2
- e2e ตรวจการกระพริบของ qa (1280px) กับ prod build ที่ใช้ `store-hits` ของ develop → ล้ม: X กระพริบ flash → ราคาปกติ 8 ครั้งระหว่างพิมพ์ต่อ/เปลี่ยนลำดับ

## Negative / edge case
| กรณี | ผล |
|------|----|
| สินค้าเพิ่งเข้าผลค้นหา (ชุด [Y] → [X,Y]) | pass — X แสดงราคาปกติก่อน แล้วจึงเป็น ฿800 เมื่อข้อมูลชุดใหม่มา; Y ไม่ได้ราคา flash |
| ค้นเร็ว A→B→C ([X,Y] → [Y] → [X,Y]) | pass — X ที่กลับเข้ามาเริ่มจากราคาปกติ (ไม่ได้ราคาค้างจากชุด A); Y ไม่ได้ราคา flash |
| campaign หมดอายุระหว่างอยู่หน้า /store แล้วค้นชุดใหม่ | pass — X กลับเป็น ฿1,000 ไม่มี flash-price (edge-expired-1280.png); ระหว่างรอข้อมูลชุดใหม่ยังเห็นราคาที่คงไว้ตามกฎ 53 |
| server action ข้อมูล flash ล้ม (abort) ระหว่างค้นใหม่ | หน้าไม่พัง รายการสินค้ายังแสดง; มี `pageerror "Failed to fetch"` (promise ไม่มี catch — พฤติกรรมเดิมของ develop ไม่ใช่ของ PR นี้ → เสนอ follow-up) |

## CI artifact
Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: artifact `e2e-evidence-<i>` ของ CI run ของ PR #829
