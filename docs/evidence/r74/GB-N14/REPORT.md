# QA GB-N14 — การ์ดซื้อกลุ่มบนหน้าแรกเมื่อสินค้าอยู่ในแฟลชเซล (PR #1089)
Spec: `docs/spec/04-group-buying.md` กฎข้อ 67 · AC-598–599 · qa ตรวจที่ head `c03aae33` (develop `025b5d74`) โดยใช้ prod build ของทั้ง backend และ storefront

| AC | Result | Evidence |
|----|--------|----------|
| AC-598 | pass | unit `src/gb-n14-group-card-flash.test.tsx` ผ่าน 8/8 บน PR และเมื่อเอาโค้ดของ PR ออกไปใช้ของ develop จะล้ม 8/8 · `gb-7c-home-campaigns.test.ts` ผ่าน 2/2 · edge E2: action แฟลชถูกเรียกครั้งเดียว และ request นั้นมี variant ของทั้งการ์ดแฟลชและการ์ดกลุ่ม |
| AC-599 | pass | `after-home-390.png`, `after-home-1280.png`, `after-home-soldout-390.png` · e2e `gb-n14-group-card-flash.spec.ts` ผ่าน 4/4 · e2e เดิมที่ AC ระบุ (`group-buy-home-campaigns`, `core-30-login-return`, `sfui-21e-action-errors`, `fs-44-flash-campaign-card`) รวมกับ `group-buy-not-started` ผ่าน 20/20 |

## ภาพก่อน/หลัง: หน้าแรก `/th` ส่วน "แคมเปญที่กำลังจัด" (`home-campaigns`)
ทั้งสองฝั่งใช้ข้อมูลชุดเดียวกัน คือ Q อยู่ในแฟลช F (ราคา ฿1,000 ลดเหลือ ฿800) และมีแคมเปญกลุ่ม G2 · P ไม่มีแฟลชแต่มีกลุ่ม G1 · R อยู่ในแฟลช F2 (`total_cap: 1`) และมีกลุ่ม G3 · S อยู่ในแฟลช F3 ที่ยังไม่เริ่ม และมีกลุ่ม G4

| | 390px | 1280px |
|---|---|---|
| ก่อน (develop) | `before-home-390.png`: การ์ด G2 ของ Q แสดงราคากลุ่ม ~~฿1,000~~ ฿900 ใต้การ์ดแฟลชที่ขาย Q ราคา ฿800 · G3 ของ R ก็แสดงด้วย | `before-home-1280.png` |
| หลัง (PR) | `after-home-390.png`: การ์ด G2 และ G3 หายไป (สินค้ายังมีราคาแฟลชให้ซื้อ) ส่วน G1 และ G4 ยังแสดง | `after-home-1280.png` |
| หลัง: สิทธิ์แฟลชหมด | `after-home-soldout-390.png`: ขาย R ครบ `total_cap` แล้ว การ์ด F2 แสดงราคาปกติ ฿1,000 และการ์ด G3 กลับมาแสดง ส่วน G2 ยังซ่อนอยู่ | — |

## ตรวจเพิ่ม (negative/edge บน PR)
| รายการ | Result |
|---|---|
| E1 แฟลชที่ยังไม่เริ่ม (`starts_at` อยู่ในอนาคต) → การ์ดกลุ่ม G4 แสดง | pass |
| E2 server action ของแฟลชในส่วนแคมเปญถูกเรียก 1 ครั้งต่อการโหลดหน้า และ request นั้นมี variant ของ P, Q, R ครบ (หน้านี้มี action อื่นอีก 2 request แต่ไม่มี variant เหล่านี้) | pass |
| E3 action แฟลชล้ม (abort): การ์ดแฟลชยังแสดง ไม่มีการ์ดกลุ่มที่มีสินค้าแสดงเลย ไม่มี `pageerror` | pass |
| E4 เปิดหน้าค้างไว้แล้วจบแฟลช F → G2 ยังไม่แสดง (ไม่ประเมินซ้ำ ตามกฎ 67c) แต่ reload แล้ว G2 แสดง | pass |
| E5 ที่ 390 และ 1280 ไม่มีการเลื่อนแนวนอน (`scrollWidth - clientWidth = 0`) | pass |
| E6 ลิงก์กลุ่มของ pool G2 ยังเปิดหน้ากลุ่มได้ (e2e ของ PR) | pass |

CI artifact: `e2e-evidence-<i>` ของ run PR #1089 (HTML report ของทุก test และ trace เฉพาะ test ที่ล้ม)
