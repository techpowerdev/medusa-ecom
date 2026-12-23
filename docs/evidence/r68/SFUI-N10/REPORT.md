# QA SFUI-N10 — ลบที่อยู่ล้มแล้วปุ่มไม่ค้าง + ข้อความใต้ปุ่ม (PR #1030)
spec: `docs/spec/09-storefront-shadcn-ui.md` กฎข้อ 124, AC-540, AC-541 · head `955a5966` · prod build (backend `medusa start`, storefront `next start`, Stripe key ปลอม) · จอ 375 / 1280

| AC | Result | Evidence |
|----|--------|----------|
| AC-540 | pass | Vitest `src/sfui-n10-address-delete-error.test.tsx` ผ่าน 8/8 (action: 500→failed / 401→unauthorized / สำเร็จ→ok + revalidate; component: reject, `{error}`, unauthorized, ok, กดซ้ำระหว่าง pending) |
| AC-541 | pass | e2e `sfui-20-address.spec.ts` AC-541 (375px) และ (1280px) ผ่านบน PR; บน develop `b531f1a1` ล้มทั้ง 2 ตัวด้วย `aria-busy="true"` ค้าง (red → green) · `qa-ac541-500-375.png`, `qa-ac541-500-1280.png` |

## ตรวจจากมุมผู้ใช้ (spec ทดสอบของ qa 7/7 ผ่าน)
- ลบสำเร็จ: ลบที่อยู่อันกลางจาก 3 ที่ 375 การ์ดหายไป ไม่มีข้อความ error หลัง reload ก็ยังหาย (`qa-success-non-first-375.png`); ลบที่อยู่สุดท้ายที่ 1280 เหลือ 0 การ์ด ไม่มี error
- server action ตอบ 500 (375/1280): ข้อความ "ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" (`role="alert"`) ใต้ปุ่ม; ปุ่มไม่มี `aria-busy` และกดได้ ไอคอนกลับเป็นถังขยะ; reload แล้วที่อยู่ยังอยู่และข้อความหาย; กดลบซ้ำแล้วข้อความหายตั้งแต่ระหว่างส่ง และลบสำเร็จ
- backend ตอบ 4xx: ลบที่อยู่ผ่าน API ก่อน แล้วกดลบซ้ำในหน้า → backend 404 → ข้อความ fallback และปุ่มกดได้ (ผลวัดใน log; ภาพเหมือนเคส 500 ทุกพิกเซลจึงไม่แนบ) · backend 5xx จริงครอบด้วย unit (route mock ของ browser ยิงถึง backend ฝั่ง server ไม่ได้)
- 401 / session หมด (cookie `_medusa_jwt` ไม่ถูกต้อง, 375): "กรุณาเข้าสู่ระบบอีกครั้ง" ปุ่มกดได้; login ใหม่แล้วที่อยู่ยังอยู่และลบสำเร็จ (`qa-401-375.png`)

## Edge
- ดับเบิลคลิกแล้วคลิกซ้ำระหว่างลบ: ส่ง server action ครั้งเดียว
- จอ 375: ข้อความขึ้นบรรทัดใหม่ใต้ปุ่ม (`basis-full`) กว้าง 285px ในการ์ด 327px ไม่มี horizontal overflow; ปุ่มลบ 64.7×36 และแก้ไข 76.8×36 เท่ากับก่อนเกิด error
- จอ 1280: การ์ดสูงคงที่ 220px ข้อความดันแถวปุ่มขึ้น 20px ปุ่มไม่ผิดรูป
- keyboard / screen reader: focus ปุ่มลบแล้ว Enter ได้ ข้อความขึ้น ARIA snapshot `alert: ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง` (ตรงกฎ 124b); Enter อีกครั้งลบสำเร็จ
- computed style ปุ่มลบ/แก้ไข (ปกติ/hover/focus ที่ 375 และ 1280) เทียบ build ของ develop `b531f1a1` ตรงกันทุกค่า ต่างเฉพาะ `flex-wrap` ของ wrapper (`nowrap` → `wrap`) ที่ PR ตั้งใจ ขนาด wrapper เท่าเดิม

## Regression (prod build: 23 ผ่าน / 4 ล้มเพราะต้องใช้ Stripe จริง)
- ผ่าน: `sfui-20-address` ทั้งไฟล์ (รวม AC-487 (b), AC-500 (3), AC-541 ×2), `core-22-account-fixes`, `core-63-address-invisible`, `sfui-3a-dialog`, `sfui-21d-alert`, `sfui-30-address-phone-required`
- `sfui-19-button-size` 4 ตัว (AC-56/67 ที่หน้าจ่าย order, AC-57 ×2) ต้องใช้ Stripe จริง — step ที่อยู่ก่อนหน้าผ่าน รอ CI

## Defects
ไม่พบ

## ข้อสังเกต (ไม่ใช่ defect — follow-up)
- หลังลบล้ม focus หลุดไปที่ `body` เพราะปุ่มถูก `disabled` ระหว่างลบ (พฤติกรรมเดิมจาก AC-500 (3)) ผู้ใช้คีย์บอร์ดต้อง Tab กลับเอง ข้อความยังถูกอ่านผ่าน role alert

## Screenshot (ข้อมูลทดสอบ ไม่มีอีเมล/ข้อมูลส่วนตัว)
- `qa-ac541-500-375.png` — 500 ที่ 375: ข้อความใต้ปุ่มบนการ์ดที่ 2
- `qa-ac541-500-1280.png` — 500 ที่ 1280
- `qa-401-375.png` — 401: "กรุณาเข้าสู่ระบบอีกครั้ง"
- `qa-success-non-first-375.png` — ลบอันกลางสำเร็จ ไม่มีข้อความ error

CI artifact: `e2e-evidence-<i>` ของ run train (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
