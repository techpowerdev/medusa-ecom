# QA XP-N9 — PR #877 (spec 12 กฎ 31–32, AC-402–AC-404)

ตรวจที่ head 20260ba79 แบบ prod build (backend NODE_ENV=production build + start, storefront build + start) ใช้ Xendit จำลอง (tools/xendit-mock) และ key ปลอม
e2e รันด้วย --workers=1 · HTML report ทุก test และ trace เฉพาะ test ที่ล้มอยู่ใน CI artifact `e2e-evidence-<i>` ของ PR #877

| AC | Result | Evidence |
|----|--------|----------|
| AC-402 | pass | e2e `xp-9-portal-withdraw.spec.ts` "AC-402: เปิด dialog ฿530 → … above_maximum" ผ่าน; Vitest `withdraw-card.test.tsx` 32/32 (below_minimum/in_progress/above_maximum); 01-confirm-notice-above-maximum-375.png |
| AC-403 (1) | pass | e2e `xp-8a-payout-settings.spec.ts` 2/2 (`toEqual(promptpay)`); ไม่มีข้อความ "API รวม JSON" ในสองไฟล์ |
| AC-403 (2) | pass | e2e "AC-397/AC-403: ยอด ฿0 …" ผ่าน (ไม่มี -฿/−฿ และไม่มี affiliate-withdraw-net) |
| AC-403 (3) | รอ CI | integration `xendit-payout-conflict-guard.spec.ts` (job backend http) ไม่ได้รันในเครื่อง — ผลอยู่ใน CI ของ PR/train |
| AC-404 | pass | jest `xendit-ops-docs.unit.spec.ts` + `affiliate-account.unit.spec.ts` 56/56 |

## Negative / edge (spec ชั่วคราวของ qa ไม่ commit — ทุกเคสผ่าน)
| เคส | ผล | Evidence |
|-----|----|----------|
| E1 dialog เปิด (฿530) แล้ว entry ถูกลดเหลือ ฿100 → กดยืนยัน | pass: ข้อความยอดเปลี่ยน + notice `below_minimum` "ถอนได้เมื่อยอดถึงขั้นต่ำ ฿500" แสดงแค่ยอดถอนได้ ฿100 ปุ่ม disabled; force click และ Enter ไม่ส่ง action เพิ่ม (1 ครั้ง) และใน DB ไม่มี payout; ยกเลิกปิดได้แล้วการ์ดแสดง notice | 02-confirm-notice-below-minimum-375.png |
| E2 dialog เปิด แล้วแท็บที่สองขอถอนสำเร็จก่อน (submit ซ้ำจากสองแท็บ) | pass: แท็บแรกได้ error "มีคำขอถอนที่รอดำเนินการอยู่แล้ว" + notice `in_progress` ปุ่ม disabled; force click แล้ว payout ยังเป็น 1 รายการ; ยกเลิกปิดได้ | 03-confirm-notice-in-progress-375.png |
| E3 ถอนได้ปกติที่ 1280 กดยืนยันแบบ dblclick | pass: ไม่มี notice ปุ่มใช้ได้ สร้างคำขอ 1 ครั้ง (action 1 ครั้ง, payout ใน DB 1 รายการ) แถวสถานะแสดง | 04-confirm-normal-1280.png |
| E4 above_maximum ที่ 1280 | pass: notice อยู่ในกรอบ dialog ไม่ล้นแนวนอน ปุ่ม disabled force click แล้วไม่มี payout | 05-confirm-notice-above-maximum-1280.png |
| ฿0 / ยอดสุทธิติดลบ | pass: การ์ดและ dialog ทุกเคสไม่มี "-฿"/"−฿" | — |
| 375×812 และ 1280 | pass: scrollWidth ≤ innerWidth ทุก step, notice อยู่ในกรอบ dialog และ font ≥ 12px | ภาพ 01–05 |

## ข้อสังเกต (follow-up ไม่บังคับ)
- N1: เคส in_progress มีข้อความ error กับ notice ความหมายซ้ำกันสองกล่อง notice สีจางกว่า error และยังแสดง "โอนเข้า …" แม้ถอนไม่ได้ — ไม่ขัดกฎ 31

screenshot ไม่มีเลขบัญชีเต็ม (เห็นแค่ •••• 7890 ของเลขปลอม), อีเมล หรือ token
