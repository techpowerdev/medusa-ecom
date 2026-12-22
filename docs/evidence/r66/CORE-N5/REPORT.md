# QA CORE-N5 — PR #1000 (spec 01 กฎข้อ 186, AC-492)

ทดสอบบน prod build (backend `medusa start` + `next start`) head d4f50442 ที่ 375×812 และ 1280×720

| AC | Result | Evidence |
|----|--------|----------|
| AC-492 (1) login หลังเลื่อนลง → หัวข้อ/`mobile-account-nav` อยู่ใต้ header และในจอ | pass | qa-login-ok-375.png; ที่ 1280 วัดตำแหน่งด้านล่าง (ภาพ 1280 ไม่ commit เพราะมีอีเมลสังเคราะห์ของบัญชีทดสอบในหัว dashboard) |
| AC-492 (1) สมัคร (`?view=register`) regression CORE-N3/AC-484 | pass | qa-register-ok-375.png; ที่ 1280 วัดตำแหน่งด้านล่าง |
| AC-492 (2) frame แรกที่มี nav ของบัญชี scrollY = 0 (login + สมัคร) | pass | e2e core-n5 + core-n3 8/8 passed (`--repeat-each=2`); บันทึก scrollY ทุก frame ด้วย rAF ด้านล่าง |
| AC-492 (4) regression core-73, core-79, sfui-26b | pass | 7/7 passed |

ข้อมูลตำแหน่งที่วัดได้ (header bottom = 64px)
- 375: `overview-page-wrapper` top 445, `mobile-account-nav` top 112; 1280: หัวข้อ top 160 (ทุกตัว ≥ header bottom และ < innerHeight), scrollY หลังจบ = 0

## การกระโดดของหน้า (นับทุก frame ด้วย requestAnimationFrame)

| กรณี | scrollY ก่อนกด | frame ที่ฟอร์มยังอยู่ | frame แรกของ dashboard | frame หลังจากนั้น | frame ว่าง (ไม่มีทั้งฟอร์มและ nav) |
|---|---|---|---|---|---|
| login 375 | 399 | 399 ตลอด | 0 | 0 ตลอด | 0 |
| login 1280 | 423 | 423 ตลอด | 0 | 0 ตลอด | 0 |
| สมัคร 375 | 744 | 744 ตลอด | 0 | 0 ตลอด | 0 |
| สมัคร 1280 | 744 | 744 ตลอด | 0 | 0 ตลอด | 0 |

สรุป: ไม่มี frame ที่ฟอร์มขยับขึ้นก่อนสลับ และไม่มี frame ที่ dashboard แสดงที่ตำแหน่งเดิมแล้วค่อยเด้งขึ้น

## negative/edge (นอก spec)

| กรณี | Result | หมายเหตุ |
|---|---|---|
| login รหัสผิด (375/1280) | pass | ฟอร์มอยู่ทุก frame, ไม่มี nav, scrollY คงที่ 399/423, `login-error-message` แสดง — qa-login-wrong-password-375.png |
| สลับ login → สมัคร โดยไม่ submit | pass | scrollY คงเดิม (375: 459→459, 1280: 483→483) |
| สลับ สมัคร → login โดยไม่ submit | pass | 375: 804→804; 1280: 804→765 = browser clamp ที่ความสูงสูงสุดของหน้า login (765) ไม่ถูกดันขึ้น 0 |
| กด login ซ้ำสองครั้งเร็วๆ (dblclick, 375) | pass | ฟอร์มคง 399 → dashboard frame แรก 0, ไม่มี pageerror |

## ข้อสังเกตเรื่องวิธีทดสอบ (ไม่ใช่ defect)

ใน e2e ของ PR ฟอร์ม login สั้น พอเลื่อนลงสุดแล้วปุ่มหลุดจอ Playwright จึงเลื่อนหน้าขึ้นเองตอน click ทำให้ scrollY จริงก่อนกดต่ำกว่าที่ตั้งใจ (375 วัดได้ 83) test ยังพิสูจน์ข้อ (2) ได้เพราะค่าก่อนกดยัง > 0; การตรวจของ qa เลื่อนให้ปุ่มชิดใต้ header ก่อนกดเพื่อได้ค่าที่ผู้ใช้เห็นจริง

## Defect

ไม่มี

## Screenshot

qa-login-ok-375.png, qa-register-ok-375.png, qa-login-wrong-password-375.png
