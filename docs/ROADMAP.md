# ROADMAP — milestone, ลำดับ PR, สถานะ

อัปเดตล่าสุด: 2026-12-27 (ปิด follow-up หลัง r79 (r80): SFUI-N25 #1172, SFUI-N26 #1173 ☑ + EV-N6 ✕ ผ่าน train r80 — ไม่มี migration/dependency ใหม่, ยังไม่ release; ก่อนหน้า: ปิด follow-up หลัง r78 (r79): EV-N5 #1168, SFUI-N23 #1169, SFUI-N24 #1170 ☑ ผ่าน train r79 — ไม่มี migration/dependency ใหม่, ยังไม่ release; ก่อนหน้า 2026-12-26: ปิด follow-up หลัง r77 (r78): FS-N9 #1164, GB-N41 #1165, EV-N4 #1166 ☑ + SFUI-N22 ✕ (owner "ยอมรับ") ผ่าน train r78 — ไม่มี migration/dependency ใหม่, ยังไม่ release; ก่อนหน้า: ปิด follow-up หลัง r76 (r77) บน develop `eaf7201d`: 28 task ☑ #1128–#1161 + CORE-N45 ✕ (ผ่าน stack #1138, train #1152 (รวม #1142/#1145/#1146), #1157, #1159, #1162) + PR ปิดรอบ;
spec 01 กฎ 227a/AC-719 เติม `customer_id`; follow-up หลัง r77 ตั้งเป็นแถว FS-N9, GB-N41, SFUI-N22, EV-N4 + งาน owner iOS Safari — ยังไม่ release) ·
2026-12-26 (ปิด follow-up r74 + r75 + r76 + r76b บน develop `36cf4536`: 29 task ☑ #1086–#1126 (train #1098, #1104, #1108, #1114, #1118, #1123) + เอกสาร #1085, #1088, #1091, #1097, #1113 + PR ปิดรอบ;
CORE-N39 ☐ ยังไม่เริ่ม; ถ้อยคำ AC-612/626/643(7)/653(✕), กฎ 57c, 77c, 78b, 210a1, 212c, 217a + Non-functional r76 ตรงโค้ด; follow-up หลัง r76 ตั้งเป็นแถว CORE-N40..N47, GB-N27..N37, FS-N7..N8, SFUI-N18..N20 — ยังไม่ release) ·
2026-12-25 (r74 Q-R74-5 = แบบ Shopee: เพิ่ม FS-N5 การ์ดแคมเปญ/หน้า "ดูทั้งหมด" ชิ้นสิทธิ์หมดจางทั้งการ์ด (ยังคลิกได้) + "สิทธิ์หมดแล้ว" ไม่มีป้ายกลุ่ม (AC-604–605);
แก้ตาม review #1088 — AC-591 ห้ามสตริง `flash-card-sold-out`) ·
2026-12-25 (r74 คำตัดสินที่สองของ owner: เอาป้ายสิทธิ์แฟลชหมดออกจากการ์ด + สิทธิ์หมดแสดงป้ายซื้อแบบกลุ่มได้ — เพิ่ม FS-N4 (AC-602–603), แก้ FS-N3 #1086 (กฎ 55b `flashPriceAbsent`), GB-N12..N15; Q-R74-5 ไม่ block) ·
2026-12-25 (ปิด follow-up r73 บน develop `b8833ad2`: 15 task ☑ #1068–#1084 (train #1077) + เอกสาร #1067, #1081 + PR ปิดรอบ; ถ้อยคำ AC-568/585/587/589,
กฎ 202b, spec 09 กฎ 131b, spec 06 กฎ 50h ตรงโค้ด; migration script 4 ตัวใน `production.md`; backlog หลัง r73 — ยังไม่ release) ·
2026-12-25 (เปิด follow-up r74 "ราคาซื้อแบบกลุ่มบนการ์ดสินค้า": 5 task FS-N3, GB-N12..N15 — AC-590–601; owner ตอบ Q-R74-1 = ค (ซ่อนการ์ดกลุ่มระหว่างแฟลช), Q-R74-2/3 = ก; Q-R74-4 มีเงื่อนไข) ·
2026-12-25 (r73 เพิ่ม 3 task: CORE-N27 รูปการ์ด order 64px, GB-N11 ชื่อ/รูปสินค้าในแถวซื้อกลุ่ม, CORE-N28 widget VAT ขึ้นบนสุด — AC-584–589; Q-R73-4 = ก + ADR-016 ภาคผนวก accepted) ·
2026-12-25 (เปิด follow-up r73 บน develop: 12 task จากผลทดสอบของ owner — AC-566–583, ADR-011 ภาคผนวก r73 accepted;
owner ตอบ Q-R73-1/2/3 = ก — CORE-N18 ปลดพัก, เพิ่ม CORE-N25 (ส่วนลดค่าส่ง fixed) + CORE-N26 (widget VAT); แก้ตาม review #1067 — ไม่มีคำถามค้าง) ·
2026-12-24 (ปิด follow-up r72 บน develop: PAY-N10 ☑ #1064 + เอกสาร #1063 + PR ปิดรอบ; (i)/(j) รันจริงใน CI shard 5/6 ไม่ skip, flaky 0;
ไม่มี qa; follow-up หลัง r72 3 ข้อ (ยังไม่มี task); smoke test จ่ายเงินยังรอ owner — ยังไม่ release) ·
2026-12-24 (เปิด follow-up r72 บน develop: PAY-N10 e2e Stripe จริง QR แรก → บัตร + แก้จำนวนระหว่าง QR — AC-564–565; เพิ่ม smoke test จ่ายเงินก่อน v0.9.0
ในหัวข้อ "รอบ 60–62 — งาน owner" — ไม่มีคำถามค้าง) ·
2026-12-24 (ปิด follow-up r71 บน develop: 4 task ☑ — train #1060 (CORE-N17 #1055, SFUI-N16 #1056, PAY-N8 #1057, PAY-N9 #1058) + CORE-N16 ✕ #1059
(สาเหตุคือ Segment Cache ของ Next.js 16.3.8 — ลิงก์ของเราถูก) + เอกสาร #1054 + PR ปิดรอบ; CI flaky 0, pay-19 + sfui-27 ผ่าน; ไม่มี UI เปลี่ยน (ไม่มี qa); follow-up หลัง r71 5 ข้อ (ยังไม่มี task) — ยังไม่ release) ·
2026-12-24 (เปิด follow-up r71 บน develop: 5 task SFUI-N16, CORE-N16..N17, PAY-N8..N9 — AC-559–563; คัด follow-up หลัง r69/r70 → 5 task + 6 ข้อ ✕;
แก้ nit review #1052 (บรรทัดสรุป r70, AC-557 (5)) — ไม่มีคำถามค้าง) ·
2026-12-24 (ปิด follow-up r70 บน develop: 3 task ☑ — PAY-N6 #1047, train #1051 (PAY-N7a #1049, PAY-N7b #1050) + เอกสาร #1046, #1048 + PR ปิดรอบ;
CI flaky 0 ทุกตัว, pay-19 รันผ่าน; ไม่มี UI (ไม่มี qa); follow-up หลัง r70 6 ข้อ (ยังไม่มี task) — ยังไม่ release) ·
2026-12-24 (r70: PAY-N6 ☑ #1047 · spec PAY-N7a (route แก้ cart — hook `validate` ของ refresh) + PAY-N7b (GB หมดเวลา) — กฎ 45–46, AC-555–558, ADR-015 ภาคผนวก 4;
แก้ถ้อยคำ "ลบไม่ครบ" ตาม review #1047 — ไม่มีคำถามค้าง) ·
2026-12-24 (เปิด follow-up r70 บน develop: PAY-N6 guard ยกเลิก PI ก่อนเปลี่ยน session — AC-552–554, ADR-015 ภาคผนวก 3;
owner ตอบ Q-R70-1 = ก (M1 — provider ของ Medusa, ไม่ใช้ M0/M2), Q-R70-2 = ก (PAY-N7 ⏸ หลัง PAY-N6) — ไม่มีคำถามค้าง) ·
2026-12-24 (ปิด follow-up r69 บน develop: 4 task ☑ — train #1041 (SFUI-N15 #1039, CORE-N15 #1040), SFUI-N14 #1042, SFUI-N13 #1043
+ เอกสาร #1038 + PR ปิดรอบ; CI flaky 0 ทุกตัว (pay-28, pay-19 รันผ่าน); ถ้อยคำกฎ 127 (b) spec 09 ตรงโค้ด; follow-up หลัง r69 7 ข้อ (ยังไม่มี task) — ยังไม่ release) ·
2026-12-23 (เปิด follow-up r69 บน develop: 4 task SFUI-N13..N15, CORE-N15 — AC-547–551; owner ตอบ Q-R69-1 = ข (คง `disabled` + คืน focus ให้ปุ่มเมื่อเสร็จ/ล้ม → SFUI-N13),
Q-R69-2 = ก (focus หลังลบสำเร็จยังไม่ทำ — backlog) — ไม่มีงานพัก; คัด backlog "ปิดรอบ 56–62" + follow-up หลัง r68 — ผล: หัวข้อ "ผลคัด backlog r69") ·
2026-12-23 (ปิด follow-up r68 บน develop: 6 task ☑ — train #1031 (PAY-N5 #1027, CORE-N14 #1028), train #1032 (CORE-N13 #1029, SFUI-N10 #1030),
train #1035 (SFUI-N11 #1033, SFUI-N12 #1034) + เอกสาร #1026 + PR ปิดรอบ; CI ทั้งสาม train flaky 0 ล้มจริง 0; follow-up หลัง r68 4 ข้อ (ยังไม่มี task) — ยังไม่ release) ·
2026-12-23 (เปิด follow-up r68 บน develop: 6 task SFUI-N10..N12, PAY-N5, CORE-N13..N14 — AC-540–546; owner ตอบ Q-R68-1 = ก (ปุ่มค้นหากว้างเท่าเดิม + spinner กลางปุ่ม), Q-R68-2 = ก (focus คงในช่องค้นหา) — ไม่มีงานพัก;
✕ ปิดไม่ตั้ง task: `core-50-nav-narrow` ในเครื่อง macOS, `control._names.mount` ของ RHF (ด่าน typecheck + unit AC-512 มีแล้ว)) ·
2026-12-23 (ปิด follow-up r67 บน develop: 10 task ☑ — train #1018 (SFUI-N7 #1009, PAY-N4 #1010, CORE-N9 #1011, SFUI-N5 #1012, CORE-N10 #1013,
SFUI-N6 #1014, SFUI-N4 #1015, OPS-N5 #1016), train #1023 (CORE-N12 #1020, SFUI-N9 #1021) + เอกสาร #1006, #1017 + PR ปิดรอบ; CORE-N11/SFUI-N8 ✕; CI ทั้งสอง train flaky 0;
follow-up หลัง r67 8 ข้อ (ยังไม่มี task) — ยังไม่ release) ·
2026-12-23 (r67 ปรับตาม owner: CORE-N11 ✕ ปิดไม่มีโค้ด (ทำซ้ำไม่ได้ — Q-R67-1 คำตอบ ก ยกเลิก, AC-510 ไม่ใช้) + task ใหม่ CORE-N12 (ค่าที่พิมพ์ก่อน hydrate หาย,
AC-511–512) และ SFUI-N9 (/search ค้างหลัง Enter — review #1014, AC-513–514); owner ตอบ Q-R67-3 = ก (`useActionForm` ทุกฟอร์ม), Q-R67-4 = ก
(spinner ที่ปุ่ม/drawer ด้วย `useTransition`, ไม่ใช้ `loading.tsx` — กลไกเปลี่ยนจาก `next/form` + `useFormStatus` ตาม review #1017); follow-up qa #1015 D1 (spec 09), review #1016 (spec 06)) ·
2026-12-23 (follow-up r67 บน develop: 9 task SFUI-N4..N7, OPS-N5, PAY-N4, CORE-N9..N11 + SFUI-N8 ✕ — AC-499–510 (AC-504 ไม่ใช้); owner ตัดสิน `aria-busy` ทุกปุ่มกำลังโหลด (spec 09 กฎ 118);
owner ตอบแล้ว: Q-R67-1 = ก (CORE-N11 ปลดพัก), Q-R67-2 = ก คงเดิม (SFUI-N8 ✕) — ฝั่ง feature XP-N39/N40 AC-530–531) ·
2026-12-23 (ปิด follow-up r66 บน develop: 7 task ☑ — OPS-N4 #994, SFUI-N3 #995, PAY-N3 #996, CORE-N7 #998, CORE-N6 #999, CORE-N5 #1000
(ทั้งหกผ่าน train #1001), CORE-N8 #1003 (e2e flaky core-n4) + เอกสาร #992 + PR ปิดรอบ; ถ้อยคำ AC-494 (1)/กฎ 186b ตรงกับ test/โค้ดจริง — ยังไม่ release) ·
2026-12-23 (follow-up r66 บน develop: 6 task CORE-N5..N7, PAY-N3, SFUI-N3, OPS-N4 — AC-492–498; ไม่มีคำถามค้าง · แก้ถ้อยคำ AC-484 (`.or().first()`) + U+200B ดิบ 3 จุดใน spec 09) ·
2026-12-23 (ปิด follow-up r65 บน develop: 9 task ☑ — PAY-N2 #975, SFUI-N2 #976 (train #977), OPS-N3 #978, PAY-N1 #979, CORE-N1 #981, CORE-N2 #983, CORE-N3 #985 (train #987),
SFUI-N1 #984, CORE-N4 #986 (train #988) + เอกสาร #970 + PR ปิดรอบ; GB-N9 #960; ถ้อยคำ AC-482/AC-484 ตรงกับ test จริง — ยังไม่ release) ·
2026-12-22 (follow-up r65 บน develop: คัด backlog → 9 task OPS-N3, CORE-N1..N4, PAY-N1/N2, SFUI-N1/N2 — AC-480–491; Q-R65-1 = ข) ·
2026-12-22 (follow-up r64 บน develop: GB-N9 — AC-470–471; XP-N30..N32c อยู่บน `feature/xendit-payout`) · 2026-12-15 (ปิดรอบ 62 — ยังไม่ release) · ก่อนหน้า 2026-12-15 (เปิดรอบ 62) · 2026-12-14 (ปิดรอบ 61) · 2026-12-10 (release v0.8.0 = รอบ 59)
ไฟล์นี้เก็บเฉพาะ "ตอนนี้" — ประวัติรายรอบ/ตาราง task ทุกตัวอยู่ที่ [`docs/roadmap/history.md`](roadmap/history.md) และ follow-up เก่า (รอบ 13–39) อยู่ที่
[`docs/roadmap/followups-archive.md`](roadmap/followups-archive.md)

## สรุปสถานะ (อ่านตรงนี้ก่อน)

- **release ล่าสุด**: v0.8.0 (2026-12-10, #802 `75ccd5a9`, tag `v0.8.0`) — รอบ 59 ทั้ง 16 task · ก่อนหน้า v0.7.1 (#775 — รอบ 58), v0.7.0 (#760 — รอบ 57 ที่เหลือ), v0.6.0 (#738 — รอบ 56 + train R57-a) ·
  v0.5.2 (#707 — รอบ 55), v0.5.1 (#696 — CORE-104), v0.5.0 (#693) (ตาราง: history หัวข้อ "รอบ 55" ถึง "รอบ 59")
- **ยังไม่ release (→ release ถัดไป v0.9.0 = รอบ 60–62)**: รอบ 60 LINE Login (18 task ☑ #805–#822 + เอกสาร #804, #823) + รอบ 61 (7 task ☑ #825–#831 + เอกสาร #824, #833) +
  รอบ 62 (4 task ☑ #836–#839 + เอกสาร #835 + PR ปิดรอบ) — owner 2026-12-13 Q-R60-C2: **ยังไม่ release รอ smoke test กับ LINE จริง (LINE-11 `production.md`)** ·
  owner **ยังไม่ go-live** · follow-up บน develop หลังรอบ 62 (AF-N4..N7, GB-N8, GB-N9 #960, r65 9 task #975–#986, r66 7 task #994–#1003,
  r67 10 task #1009–#1021, r68 6 task #1027–#1034, r69 4 task #1039–#1043, r70 3 task #1047, #1049–#1050, r71 4 task #1055–#1058, r72 1 task #1064, r73 15 task #1068–#1084, r74–r76b 29 task #1086–#1126, r77 28 task #1128–#1161) เข้า release ถัดไปด้วย ·
  **หมายเหตุ release ถัดไป (r70 PAY-N7b)**: GB หมดเวลาชำระ — session ที่ไม่รู้สถานะ PI เปลี่ยนจาก expire ทันทีเป็น retry → give_up หลัง 15 นาที (ops อาจเห็น alert `GROUP_BUY_PAYMENT_CHECK_GAVE_UP`)
  **หมายเหตุ release ถัดไป (r77)** — รายละเอียดในหัวข้อ "follow-up หลัง r76 (r77)" bullet "release note"
- **รอบปัจจุบัน**: ไม่มีรอบเปิด (ไม่มี follow-up ค้าง) · follow-up หลัง r79 (r80) ปิด 2026-12-27 (SFUI-N25 #1172, SFUI-N26 #1173 ☑ ผ่าน train r80; EV-N6 ✕) · follow-up หลัง r78 (r79) ปิด 2026-12-27 (EV-N5 #1168, SFUI-N23 #1169, SFUI-N24 #1170 ☑ ผ่าน train r79; บั๊กที่ลูกค้าเจอได้: ปุ่ม option ค่าไทยกดแล้วได้ตัวผิด, ลำดับปุ่มตัวเลข) · follow-up หลัง r77 (r78) ปิด 2026-12-26 (FS-N9 #1164, GB-N41 #1165, EV-N4 #1166 ☑ ผ่าน train r78; SFUI-N22 ✕ owner "ยอมรับ"; ไม่มีโค้ดหน้าร้านเปลี่ยนพฤติกรรม — ลบ hook ที่ไม่มีผู้ใช้ + testid + e2e) · follow-up หลัง r76 (r77) ปิด 2026-12-26 (28 task ☑ #1128–#1161 ผ่าน stack #1138 + train #1152/#1157/#1159/#1162; CORE-N45 ✕; ไม่มี migration/dependency ใหม่ (shadcn `progress` เพิ่มผ่าน CLI); ยังไม่ release) · follow-up r74/r75/r76/r76b ปิด 2026-12-26 (29 task ☑ #1086–#1126 ผ่าน train #1098/#1104/#1108/#1114/#1118/#1123 บางส่วน; migration script ใหม่ 1 ตัว GB-N18 + migration model GB-N21; dependency ใหม่ `embla-carousel-react`; ยังไม่ release) · follow-up r73 ปิด 2026-12-25 (15 task ☑ #1068–#1084 ผ่าน train #1077 บางส่วน; migration script 4 ตัว; ยังไม่ release) · follow-up r72 ปิด 2026-12-24 (1 task ☑ #1064; ยังไม่ release) · follow-up r71 ปิด 2026-12-24 (4 task ☑ #1055–#1058 ผ่าน train #1060; CORE-N16 ✕ #1059; ยังไม่ release) · follow-up r70 ปิด 2026-12-24 (3 task ☑ #1047, #1049–#1050 ผ่าน train #1051; ยังไม่ release) · follow-up r69 ปิด 2026-12-24 (4 task ☑ #1039–#1043 ผ่าน train #1041; ยังไม่ release) · follow-up r68 ปิด 2026-12-23 (6 task ☑ #1027–#1034 ผ่าน train #1031/#1032/#1035; ยังไม่ release) · follow-up r67 ปิด 2026-12-23 (10 task ☑ #1009–#1021 ผ่าน train #1018/#1023; CORE-N11, SFUI-N8 ✕; ยังไม่ release) · follow-up r66 ปิด 2026-12-23 (7 task ☑ #994–#1003; ยังไม่ release) · follow-up r65 ปิด 2026-12-23 (9 task ☑ #975–#986; ยังไม่ release) · รอบ 62 ปิด 2026-12-15 ที่ develop `c73f5fd2` (history หัวข้อ "รอบ 62") · รอบ 61 ปิด 2026-12-14 ·
  รอบ 43 "หลัง go-live" (เหลือ 8 task) และ backlog ด้านล่างรอ owner สั่ง
- **ค้างจาก r77**: follow-up หลัง r77 (หัวข้อ "follow-up หลัง r76 (r77)" bullet "backlog หลัง r77") · ถ้อยคำที่รอ owner ตัดสินจาก r76b (หัวข้อ "follow-up r76b" bullet สุดท้าย)
- **รอ owner**: ตั้งค่า LINE console + smoke test LINE จริง + smoke test จ่ายเงิน + ปัด carousel หน้าแรกบน iOS Safari จริง (หัวข้อ "รอบ 60–62 — งาน owner") แล้วตัดสิน release · backlog "ปิดรอบ 62"/"ปิดรอบ 61"/"ปิดรอบ 60"/"ปิดรอบ 59"/"ปิดรอบ 58"/"ปิดรอบ 57"/"ปิดรอบ 56" ·
  เรื่องก่อน go-live (Stripe live, ค่าส่ง, staging)
- **ขั้นต่อไป**: smoke test LINE จริง (owner) → release v0.9.0 (รอบ 60–62) · deploy production (จาก < v0.5.0 ต้องทำตาม runbook "อัปเกรด/ย้อนกลับ Medusa" —
  BullMQ 6 หยุดทุก instance + snapshot, downgrade ไม่ได้) → go-live (checklist ข้อ 1–17) → **v1.0.0**

### Release

| Release | สถานะ | วันที่ | PR / tag | เนื้อหาหลัก |
|---|---|---|---|---|
| v0.1.0 | 🚀 | 2026-11-11 | #342 (`15fce017`), tag `v0.1.0` | ร้านค้าหลัก + task ทุกตัวที่ merge ถึงวันนั้น (เงื่อนไข: CORE-12/12b/17/18, OPS-21, EV-15, CORE-55) |
| v0.2.0 | 🚀 | 2026-11-19 | #423 (`e274d387`), tag `v0.2.0` | task ใน milestone/Admin UI ที่ merge หลัง v0.1.0 ถึงรอบ 39 |
| v0.3.0 | 🚀 | 2026-11-24 | #521 (`47c3e545`), tag `v0.3.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.3.0) | แก้จากการทดสอบ manual (รอบ 40 = 32 task) + รอบ 41 (36 task; PAY-13 ✕) |
| v0.3.1 | 🚀 | 2026-11-25 | #561 (`88bb0b63`), tag `v0.3.1` | รอบ 42 (21 task 🚀 — history หัวข้อ "รอบ 42 — ผลจริง") + 4 task ก่อน go-live ของรอบ 43 (3 🚀 train #557 + OPS-39 🚀 #559; Q-R43-ฉ = ก แก้เพิ่ม + OPS-39 owner 2026-11-25) |
| v0.4.0 | 🚀 | 2026-11-30 | #603 (`e28133a7`), tag `v0.4.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.0) | OPS-40 #562 + รอบ 44 (#565–#581) + รอบ 45 (#583–#590) + รอบ 46 (#593–#599) + รอบ 47–48 (#600–#610) + SFUI-14 #612 + รอบ 49 (#614–#622) + รอบ 50 (#625–#638) + รอบ 51 (#639–#661) |
| v0.4.1 (hotfix) | 🚀 | 2026-12-01 | #683 (`80ddd368`), tag `v0.4.1`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.1) | รอบ 52 FS-29..FS-40 (#668–#682; train #672/#677/#680 — flash ส่วนเกินสิทธิ์/cap คิดราคาปกติ, ADR-038) + CI ADR-037 (#664–#666) + เอกสาร #667 |
| v0.4.2 | 🚀 | 2026-12-01 | #686 (`73c714c0`), tag `v0.4.2`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.2) | รอบ 53 ขั้น A: OPS-44 #685 (Medusa 2.22.7) + OPS-46 #684 (runbook อัปเกรด/ย้อนกลับ) — Q-R53-1 = ก |
| v0.5.0 | 🚀 | 2026-12-01 | #693 (`a80b4cf6`), tag `v0.5.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.5.0) | รอบ 53 ขั้น B: OPS-45 #687 (ถอด soft-delete ops-alert) + OPS-47 #688 (Medusa 2.23.1 + React 19/Express 5 + ภาคผนวก ADR-009) + เอกสาร #689 + รอบ 54: FS-41 #690, CORE-102 #691, CORE-103 #692 — owner สั่ง session หลัก merge + tag |
| v0.5.1 | 🚀 | 2026-12-01 | #696 (`c7fd49b0`), tag `v0.5.1`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.5.1) | รอบ 54: CORE-104 #694 (เพิ่มลงตะกร้าหลัง login กลับหน้าที่กด) + เอกสาร #695 — owner สั่ง session หลัก merge + tag |
| v0.5.2 | 🚀 | 2026-12-02 | #707 (`d2032fa0`), tag `v0.5.2`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.5.2) | รอบ 55: CORE-98 #698, SEC-2a #699, CORE-96 #700, PAY-25 #701, PAY-22 #702 (train #704), CORE-97 #703, SEC-2b #705 + เอกสาร #697, #706 — owner สั่ง session หลัก merge + tag |
| v0.6.0 | 🚀 | 2026-12-02 | #738 (`b1cdffaa`), tag `v0.6.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.6.0) | รอบ 56: FS-42 #712, CORE-99 #708, train #718 (CORE-109 #711, PAY-31 #713, CORE-113 #714, PAY-29 #715, PAY-30 #716), train #726 (FS-43 #719, CORE-112 #717, GB-34 #721), train #728 (CORE-107 #720, CORE-106 #723, CORE-108 #724, CORE-111 #727, CORE-105 #725), train #730 (CORE-110 #722, FS-44 #729), CORE-114 #731 + เอกสาร #709, #710, #732 (ปิดรอบ 56) + รอบ 57 train R57-a #737 (AF-29 #735, AF-30 #733, SFUI-26a #734, SFUI-26j #736) |
| v0.7.0 | 🚀 | 2026-12-02 | #760 (`9979c69a`), tag `v0.7.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.7.0) | รอบ 57 ที่เหลือ: train R57-b #747 (SFUI-26h #739, 26i #743), train R57-c #748 (AF-31 #740, 26g #742, 26l #741, 26b #746, 26c #745, 26d #744), train R57-d #753 (26e #749, 26f #751), train R57-e #758 (26n #754, 26o #755, 26m #756, 26k #757) + เอกสาร #750, #752 + #759 ปิดรอบ 57 |
| v0.7.1 | 🚀 | 2026-12-08 | #775 (`e9689fed`), tag `v0.7.1`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.7.1) | รอบ 58: PAY-32 #767, PAY-33 #769, PAY-34 #770, CORE-115 #764, CORE-116 #771, CORE-117 #773, SFUI-27 #765, SFUI-28 #766 + เอกสาร #762, #763, #768, #772 + #774 ปิดรอบ 58 |
| v0.8.0 | 🚀 | 2026-12-10 | #802 (`75ccd5a9`), tag `v0.8.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.8.0) | รอบ 59: SFUI-29/30, CORE-118–120, PAY-36/37, PAY-38a1–c, EV-29a/b, EV-30, SEC-3 (#779–#799) + เอกสาร #777, #778, #790, #794 + #801 ปิดรอบ 59 |
| v0.9.0 (ถัดไป) | ☐ ยังไม่ release (Q-R60-C2) | — | — | รอบ 60 LINE Login: LINE-1..11, N1, N2 (#805–#821) + เอกสาร #804 + ปิดรอบ #823 + LINE-N3 #822 · รอบ 61: OPS-N1 #825, LINE-N4 #827, train #832 (LINE-N5..N8, FS-N1 #826–#831) + เอกสาร #824 + ปิดรอบ #833 · รอบ 62: LINE-N9 #836, train #840 (LINE-N10 #838, LINE-N11 #837, FS-N2 #839) + เอกสาร #835 + ปิดรอบ — รอ smoke test LINE จริง |
| go-live | ☐ owner ยังไม่ go-live | — | — | Go-live checklist ข้อ 1–17 (OPS-40 🚀 v0.4.0) |
| v1.0.0 | ☐ | — | — | release แรกที่เปิดร้านจริง: Go-live checklist ครบ + smoke test บน production ผ่าน (Q-R43-จ owner 2026-11-25) |
| หลัง go-live | ☐ รอ owner สั่ง | — | — | รอบ 43 อีก 8 task (รวม OPS-41; 5 ตัวย้ายไปรอบ 55, CORE-99 ย้ายไปรอบ 56) |

ป้าย release ในหัวข้อ M3–M7 ของ history (v0.3.0 … v1.0.0 🎯) เป็นแผนเดิมก่อนรวม release — ไม่ผูกกับเลข release จริงในตารางนี้

### สัญลักษณ์

☐ ยังไม่ทำ · ◐ อยู่ใน PR · ☑ merge เข้า develop แล้ว · 🚀 release แล้ว · ✕ ปิด (owner ไม่ทำ / ไม่ต้องทำ) · ⏸ เลื่อนหลัง v1.0 · ∥ ทำขนานได้

- `docs/spec/*.md` คง ☑ = merge เข้า develop แล้ว **ไม่ sync ☑→🚀** — ROADMAP เป็นที่เดียวที่บอกสถานะ release (owner 2026-11-12)
- task ที่ merge หลัง v0.8.0 (รอบ 60–62) ใช้ ☑ จนถึง release ถัดไป · บันทึกประวัติคงสัญลักษณ์ ณ วันที่บันทึก

## รอบ 60–62 — งาน owner ก่อน release v0.9.0 (รอบ 60 ปิด 2026-12-13, รอบ 61 ปิด 2026-12-14, รอบ 62 ปิด 2026-12-15; ตาราง task อยู่ใน history หัวข้อ "รอบ 60", "รอบ 61", "รอบ 62")

- รอบ 62 (4 task ☑): LINE-N9 #836, LINE-N10 #838, LINE-N11 #837, FS-N2 #839 · merge #835 → #836 → train #840 (#837–#839) · ปิดที่ develop `c73f5fd2`
- รอบ 61 (7 task ☑): OPS-N1 #825, FS-N1 #829, LINE-N4 #827, LINE-N5 #831, LINE-N6 #826, LINE-N7 #828, LINE-N8 #830 · merge #824 → #825 → #827 → train #832 (#826, #828–#831)
- งาน owner ก่อน release (Q-R60-C2): ค่า LINE console ตาม spec 11 หัวข้อ "Env" (LIFF app ตัวเดียว endpoint `/th`, scope `openid profile email`,
  Add friend option = On (aggressive), Linked OA, Email address permission, ลิงก์ rich menu `/line` และ `/affiliate/line`) → smoke test ตาม `production.md`
  (browser ภายนอก + LINE app iOS/Android, ร้าน + portal; ยืนยัน Add friend option และ `getFriendship` บน browser ภายนอก)
- **smoke test จ่ายเงินก่อนออก v0.9.0** (owner 2026-12-24 — ด่านกันตัดเงินซ้ำ r70–r71; ทำรอบเดียวกับ smoke test LINE บนหน้าเว็บ; ใช้ Stripe **test mode** เพราะยังไม่มีบัญชี live):
  - วิธีดูสถานะ PI: Stripe Dashboard เปิด **Test mode** → Payments → หา PI ด้วย**เวลา + ยอด** (PI พร้อมเพย์เดิมของ (i)/(ii) ไม่อยู่ในหน้า order ของ admin เพราะ session ถูกลบแล้ว —
    id `pi_…` ในหน้า order มีแค่ของ PI ที่จ่ายจริง) → สถานะ `Canceled` = QR/ฟอร์มเดิมจ่ายไม่ได้แล้ว,
    `Succeeded` = ตัดเงินแล้ว; หน้า QR ใน test mode เปิดหน้าทดสอบของ Stripe (สแกนด้วยมือถือหรือเปิดลิงก์ในรูป QR) ให้กด authorize/fail ได้
  - (i) checkout เลือกพร้อมเพย์จน QR ขึ้น → "แก้วิธีชำระ" → บัตร `4242 4242 4242 4242` → จ่ายได้ order 1 รายการ; เปิดหน้าทดสอบของ QR เดิม → จ่ายไม่ได้ และ PI เดิมใน dashboard = `Canceled`
  - (ii) QR ขึ้นแล้วไป `/cart` แก้จำนวน (ยอดเปลี่ยน) → กลับไปชำระ → QR ใหม่ยอดใหม่, PI เดิม `Canceled` · ใส่โค้ดส่วนลดตอน QR ขึ้น → QR ใหม่ทันทีพร้อมข้อความยอดใหม่ ·
    ใส่โค้ดที่ใช้ไม่ได้/ยอดไม่เปลี่ยน → QR เดิมอยู่ต่อ (PI เดิมยัง `Requires action`)
  - (iii) ซื้อกลุ่มที่สำเร็จแล้วจ่ายผ่านลิงก์ `/th/account/orders/<id>/pay` ด้วยบัตร 1 ครั้ง และพร้อมเพย์ 1 ครั้ง (ลูกค้าคนละคน) → สมาชิกเป็น "ชำระแล้ว" และได้ order
  - (iv) ลำดับสำคัญ — กำหนดจ่ายคำนวณครั้งเดียวตอนกลุ่มสำเร็จ (`apps/backend/src/workflows/group-buy/group-outcome.ts:101`):
    ① ตั้ง `pay_within_hours` ของแคมเปญ = **1** (ค่าต่ำสุด — `api/admin/group-buy/validators.ts:24` จำนวนเต็มบวก; แก้ได้ตอนแคมเปญ active — `modules/group_buy/utils/campaign-status.ts:13`)
    **ก่อน**กลุ่มครบเป้า → ② ทำให้กลุ่มสำเร็จ → ③ ลูกค้าเปิดหน้า pay เลือกพร้อมเพย์ให้ QR ขึ้นแล้ว**ไม่จ่าย** → ④ รอ ≥ 1 ชั่วโมง + ไม่เกิน 1 นาที (job `group-buy-deadline` รันทุกนาที) →
    ⑤ ตรวจ: สมาชิก "ยกเลิก", อีเมลแจ้งหมดเวลา, PI ของ QR นั้นใน dashboard = `Canceled`, หน้า pay ไม่ให้จ่ายต่อ
  - ผล: บันทึกใน incident/โน้ตของ owner (ไม่ต้องเป็น PR); ถ้าข้อใดไม่ตรง แจ้ง session หลักเพื่อเปิด task ก่อน release
- **smoke test ปัด carousel หน้าแรกบน iOS Safari จริง** (r77 GB-N30 — spec 04 กฎ 86d; e2e ในเครื่องไม่มี webkit ของ Playwright): iPhone จริงเปิดหน้าแรก `/th` ส่วน `home-campaigns`
  → ปัดซ้าย/ขวาแล้วหยุดที่การ์ด, ปัดแนวตั้งบนการ์ดยังเลื่อนหน้าได้ (ไม่ติด carousel); เปิด "ลดภาพเคลื่อนไหว" (Settings → Accessibility → Motion) แล้วปัดใหม่ → ปล่อยนิ้วแล้วหยุดที่การ์ดทันทีไม่มี animation (กฎ 86b)
  · ไม่ตรง → แจ้ง session หลักเปิด task
- backlog ที่ owner ตัดสินแล้ว (2026-12-12): ปุ่มชวนเพิ่มเพื่อน OA ซ้ำ (`liff.requestFriendship`) · webhook `follow`/`unfollow` · แจ้งเตือนทาง LINE
  (voucher, ผลซื้อกลุ่ม, แจ้งชำระเงิน) · ตั้งรหัสผ่านให้บัญชี LINE อย่างเดียว (Q-R60-7)

## รอบ 43 (ปิดรอบ 42 2026-11-24; owner ตอบ Q-R43 2026-11-25)

ที่มา: follow-up ของ review/qa/builder #524–#551 ที่ยังจริงบน develop `599009b6` · เลขกฎ/AC อยู่ในหัวข้อ "Follow-up รอบ 43" ของแต่ละ spec ·
Depends "—" = เฉพาะ PR เอกสารปิดรอบ 42 · ทุกตัวขนานกันได้ (∥) เว้นที่ระบุ

### ก่อน go-live → v0.3.1 (🚀 release 2026-11-25, #561)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-36 | 07 | (PII) redact: ค่าลงท้าย backslash ไม่ทำให้ key ถัดไปหลุด + หลายท่อน | — | — | 🚀 #554 |
| PAY-23 | 06 | (เงิน) alert คืนเงิน: `source`, prefix log, เรียงใหม่ก่อน (Q-P23 = ก), `order_id` | — | — | 🚀 #555 |
| PAY-24 | 06 | (เงิน) ผู้ส่ง `OPS_ALERT_EMAIL` 3 ที่ใช้ `sendOpsAlert` | — | — | 🚀 #556 |
| OPS-39 | 07 | (PII) redact: `\'` ของ inspect ใน JSON escape 1–3 ชั้น + ค่า array ของ key PII + fuzz/ReDoS (owner 2026-11-25) | PR เอกสาร OPS-39 | — | 🚀 #559 |

OPS-36, PAY-23, PAY-24 merge ใน train #557 · OPS-39 เพิ่มหลัง train (review #554) #559 — release ใน v0.3.1 (#561)

### ก่อน go-live — ไม่อยู่ใน v0.3.1 (owner สั่งทำแล้ว 2026-11-25)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-40 | 07 | (PII) redact ค่าเดี่ยว: รูปเปิด key PII ในค่าอื่นไม่ทำให้ key ถัดไปหลุด + `\'` ที่มี `<pii-key>:` + fuzz สองทิศ/ReDoS (review #559) | PR เอกสาร OPS-40 | — | 🚀 #562 (v0.4.0) |

ไม่อยู่ใน v0.3.1 (release ไปก่อนแล้ว) — release ใน v0.4.0 (#603) · ต้อง merge ก่อน go-live (ข้อ 13) · ∥ งานหลัง go-live ทุกตัว · `redact-pii.ts` ไม่มี task อื่นแตะ

### หลัง go-live (☐ รอ owner สั่ง — CORE-96/97/98, PAY-22, PAY-25 ย้ายไปรอบ 55; CORE-99 ย้ายไปรอบ 56 — owner สั่ง 2026-12-02)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| CORE-100 | 01 | hygiene storefront: purity 3 ไฟล์, coverage/`COMPARE`, e2e chip, unit กฎ 151e | — | — | ☐ |
| FS-26 | 03 | e2e hygiene flash: `stripeRefunds`/`ok` ร่วม + catch ของ helper | — | — | ☐ |
| GB-33 | 04 | test hygiene: filter ของ AC-69b, เกณฑ์เวลาผูก `LOCK_TIMEOUT`, comment | — | — | ☐ |
| OPS-37 | 07 | runbook หลัง go-live (คำสั่ง DELETE) + log backend เต็มเป็น artifact CI | — | — | ☐ |
| OPS-38 | 07 | backend lint warning 4 ไฟล์ (ไม่เปลี่ยน id ของ step/workflow) | — | — | ☐ |
| ADM-49 | 08 | focus หลัง Mark as paid → แถวถัดไป/ปุ่ม Create payout | — | ✓ | ☐ |
| ADM-50 | 08 | test hygiene admin: static ผูกปุ่ม Save, unit hook, e2e campaign | — | — | ☐ |
| OPS-41 | 07 | (PII) `redactPii` แบบ parser นับความลึกวงเล็บ/ชั้น escape แทน regex — ปิดข้อยกเว้น d1/d2/d3 ของกฎ 22d + กรณีรู้แล้ว `cart_13rjFZ` (owner 2026-11-26; fixture ที่ `docs/spec/fixtures/OPS-41/`) | OPS-40 🚀 #562, spec/ADR ของ OPS-41 | — | ☐ |

- **ไฟล์ร่วม** (ตัวที่ merge ทีหลัง sync): `docs/ops/production.md` PAY-23 → OPS-37 · `components/common/*` ADM-49 ↔ ADM-50 ·
  (CORE-99 → รอบ 56) · `ci.yml` OPS-37 (SEC-2b ☑ #705 แล้ว — อ่าน `ci.yml` ปัจจุบัน)
- integration หนัก: GB-33 — จำกัดพร้อมกันตามเครื่อง
- ไม่ทำ/backlog ของรอบนี้ (พร้อมเหตุผล): history หัวข้อ "รอบ 42 — ผลจริง"

## follow-up บน develop (2026-12-19 — ไม่ผูกรอบ; เข้า release ถัดไป)

| Task | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|
| AF-N4 | bug เงิน: `scope` ของโปรแกรม affiliate แทนที่ทั้งก้อน (เดิม merge → `all: true` ค้าง ค่าคอมคิดทั้งร้าน) + ฟอร์ม admin เปิดแก้ด้วยค่าล่าสุด — spec 05 กฎ 56, AC-391 | — | — | ☑ |
| AF-N5 | การแก้โปรแกรม affiliate พร้อมกัน: lock ต่อโปรแกรม + `expected_updated_at` → 409 + toast ของฟอร์มแก้ และ API ปฏิเสธ `scope` ว่าง — spec 05 กฎ 57–58, AC-392–393 | AF-N4 | ✓ | ☑ |
| AF-N6 | `expected_updated_at` ของการแก้โปรแกรมรับเฉพาะวันเวลา ISO → `null`/ตัวเลข/ค่าผิดรูปได้ 400 แทน 409 — spec 05 กฎ 59, AC-398 | — | — | ☑ |
| AF-N7 | วันที่ใน body ของ admin affiliate (`starts_at`/`ends_at`, `period_from`/`period_to`) รับเฉพาะ ISO มี offset → ค่าอื่น 400 — spec 05 กฎ 60, AC-405 | — | — | ☑ |
| GB-N8 | วันที่ใน body ของ `POST /admin/group-buy/campaigns` รับเฉพาะ ISO มี offset (`starts_at` ยังรับ `null`) → ค่าอื่น 400 — spec 04 กฎข้อ 61, AC-406 | — | — | ☑ |
| GB-N9 | (r64) refine ช่วงวันที่ของแคมเปญเทียบเมื่อเป็น `Date` ทั้งคู่ + ล็อก refine กฎ 46 เมื่อ `application_method` ผิด — spec 04 กฎข้อ 62, AC-470–471 | — | — | ☑ #960 |

## follow-up r65 (develop — owner 2026-12-22 "ทำทั้งหมดเลย และแบ่ง branch และลำดับการเข้า develop ให้ดี"; ปิด 2026-12-23 ครบ 9 task)

ที่มา: backlog เก่าที่ตรวจกับโค้ดบน develop `f353ac08` แล้วยังจริง (ผลคัดทุกข้อ: หัวข้อ "ผลคัด backlog r65" ด้านล่าง) · AC-472–479 สงวนให้ planner ฝั่ง feature ·
Depends ทุกตัว = PR เอกสาร r65 · ทำขนานได้ทั้ง 9 (∥) — ไฟล์ร่วมเดียว `cart/components/item/index.tsx` (SFUI-N1 `:157`/`:195` Spinner × CORE-N4 `:36-44`/`:198` — ติดกัน ตัวที่ merge ทีหลัง sync เก็บทั้งสองฝั่ง) ·
evidence `docs/evidence/r65/<TASK>/`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| OPS-N3 | 07 | e2e: fixture `page` ถอด route ตอนจบ test + body ใน expect ของ support เฉพาะตอนล้ม + guard | `e2e/support/{fixtures,medusa,group-buy,admin,evoucher}.ts` | AC-480–481 | — | ☑ #978 |
| PAY-N1 | 06 | backend: ตรวจก่อนตัดเงินข้ามด่าน flash เมื่อ cart กำลัง complete + `invalid_data` เฉพาะจาก inventory | `api/store/carts/[id]/inventory-availability/route.ts` | AC-485 | — | ☑ #979 |
| PAY-N2 | 06 | poll/นับถอยหลังพร้อมเพย์หยุดเมื่อ session หลุดระหว่าง await + tick ก่อน await | `checkout/components/promptpay-payment/index.tsx` | AC-486 | — | ☑ #975 |
| CORE-N1 | 01 | `?page=` มหาศาลของ orders/vouchers ไม่ 500 (`MAX_PAGE`) | `lib/util/pagination.ts` | AC-482 | ✓ | ☑ #981 |
| CORE-N2 | 01 | หน้า order "การชำระเงิน" ไม่ตัดชื่อวิธีชำระกลางคำ (320/390) | `order/components/payment-details` | AC-483 | ✓ | ☑ #983 |
| CORE-N3 | 01 | สมัครสำเร็จแล้ว dashboard เริ่มบนสุด (เริ่มด้วย e2e red — ผ่านบน develop = ปิด) | `account/components/register` | AC-484 | ✓ | ☑ #985 |
| SFUI-N1 | 09 | a11y: spinner ในปุ่มไม่อ่านซ้ำ + `motion-reduce`, ชื่อสินค้าในปุ่มลบ, `autoComplete` ที่อยู่ | `components/button.tsx`, `delete-button`, ฟอร์มที่อยู่ | AC-487–489 | ✓ | ☑ #984 |
| SFUI-N2 | 09 | ลบ icon/keyframe/provider ideal+bancontact ที่ไม่มีผู้ใช้ | `lib/constants.tsx`, `globals.css`, `common/icons/*` | AC-490 | — | ☑ #976 |
| CORE-N4 | 01 | 401 ของแก้จำนวน/สร้าง session ชำระเงิน: ข้อความเดิม + ลิงก์ "เข้าสู่ระบบ" กลับหน้าเดิม (Q-R65-1 = ข) | `cart/components/item`, `checkout/components/payment` (ใช้ `AccountLink` เดิมของ CORE-103) | AC-491 | ✓ | ☑ #986 |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน — CLAUDE.md): PR เอกสาร r65 → OPS-N3 (แตะ fixture ที่ทุก e2e ใช้ — ลด flaky ให้ตัวถัดไป) → PAY-N1 → PAY-N2 →
  CORE-N1 → CORE-N2 → SFUI-N2 → SFUI-N1 (แตะ cart/ฟอร์มที่อยู่ — e2e regression กว้างสุด) → CORE-N4 (sync หลัง SFUI-N1 — `cart/components/item`) → CORE-N3 (อาจปิดโดยไม่มีโค้ด) · รวม train ได้ตามกติกาเดิม
- **SFUI-N1 × feature** (session หลักตัดสิน 2026-12-22): static AC-487 ("ทุก `<Spinner` มี `motion-reduce:animate-none`") จะครอบ Spinner 2 จุดบน `feature/xendit-payout`
  (`modules/affiliate/components/payee-documents/register-upload.tsx:68` ในปุ่ม, `payee-fields/payee-address-fields.tsx:116`) → task ฝั่ง feature **XP-N37** (planner ฝั่ง feature ตั้ง) เติม class + `aria-hidden` ตัวในปุ่ม ·
  **PR sync develop→feature ที่ตามหลัง SFUI-N1 merge ต้องมี XP-N37 merge บน feature แล้ว** (ไม่งั้น sync แดง) — SFUI-N1 ไม่ต้องรอ XP-N37 และไม่แตะไฟล์ KYC/payee
- ชนไฟล์กับ feature (แบบ GB-N9 — merge ได้ ตอนรวมเก็บทั้งสองฝั่ง): PAY-N1 × `integration-tests/http/pay-38-inventory-availability.spec.ts` (feature ติดตั้ง helper http-error — test ใหม่อ่านแค่ `e.response.status`/`data`) ·
  SFUI-N1 × `e2e/sfui-26-forms.unit.spec.ts` (feature เพิ่ม `FORM_FILES`)
- branch: `feat/<TASK>-<slug>` จาก `develop` (เช่น `feat/OPS-N3-unroute-fixture`, `feat/PAY-N1-skip-flash-completing`) · PAY-N1/N2 อยู่ใน closure `refund_email` → CI รัน pay-19
- ไฟล์ใกล้กัน: SFUI-N2 แก้ `lib/constants.tsx` ที่ CORE-N2 อ่าน (CORE-N2 ห้ามแก้) · SFUI-N1 แตะ className ของ Spinner ใน `modules/line/*` (ไม่เปลี่ยนพฤติกรรม LINE) ·
  `e2e/support/admin.ts` (OPS-N3 บรรทัดเดียว) — ถ้า `feature/xendit-payout` แตะ ตัวที่ merge ทีหลัง sync · OPS-N3 แก้ `support/evoucher.ts:129` (`JSON.stringify(done)` ของ complete cart — มีอีเมล)

## follow-up r66 (develop — owner 2026-12-23 "ทำทั้งหมดเลย แบ่ง branch และลำดับให้ดีเหมือนเดิม"; ปิด 2026-12-23 ครบ 7 task)

ที่มา: review/qa ของ r65 (#975–#986) ที่ตรวจบน develop `144b2d6e` แล้วยังจริง · AC-520 ขึ้นไปสงวนให้ฝั่ง feature · Depends ทุกตัว = PR เอกสาร r66 ·
ทำขนานได้ทั้ง 6 (∥ — ไม่มีไฟล์ร่วม) · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r66/<TASK>/`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| OPS-N4 | 07 | guard body-ใน-expect แบบ AST + `support/medusa.ts:235` ไม่ stringify complete cart | `e2e/sec-2-*.unit.spec.ts`, `e2e/support/medusa.ts` | AC-498 | — | ☑ #994 |
| PAY-N3 | 06 | (test-only) PAY-N2 เคส refunded เริ่มจากสถานะรอ order (`awaitOrder`) ให้ถึงกิ่ง `stopRefunded` + mutant + PAY-N1 (ฉ) cart อื่นยังถูกด่าน flash | `pay-n2-promptpay-poll-race.test.tsx`, `pay-38-inventory-availability.spec.ts` | AC-496 | — | ☑ #996 |
| SFUI-N3 | 09 | ลบคำ iDeal/Bancontact ที่ค้าง (test/comment) + guard ทั้ง `src/` | `user-messages-thai.test.ts`, `lib/data/cookies.ts` | AC-497 | — | ☑ #995 |
| CORE-N7 | 01 | `?page=` ที่ไม่ใช่จำนวนเต็มบวก → redirect URL ไม่มี `page` (orders/vouchers) | `lib/util/pagination.ts`, หน้า orders/vouchers | AC-495 | — | ☑ #998 |
| CORE-N6 | 01 | `sign-in-again-link` สูง ≥ 24px + เลิก warning exhaustive-deps + unit ทาง renew 401 | `cart/components/item`, `checkout/components/payment` | AC-493–494 | ✓ | ☑ #999 |
| CORE-N5 | 01 | login/สมัครสำเร็จ dashboard เริ่มบนสุดตั้งแต่ frame แรก (hook `useLayoutEffect` ร่วม; เริ่มด้วย e2e red) | `account/components/{login,register}`, `lib/hooks` | AC-492 | ✓ | ☑ #1000 |
| CORE-N8 | 01 | (test-only) แก้ e2e flaky `core-n4` checkout (จาก PR #1002) — เลิก `networkidle` ที่ค้างเพราะ request ของ Stripe.js → ตัด prefetch ก่อนเปิดหน้า + รอ hydrate | `e2e/core-n4-sign-in-again-link.spec.ts` | AC-491/493 (เดิม) | — | ☑ #1003 |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน — CLAUDE.md): PR เอกสาร r66 → OPS-N4 (guard ใน `lint-typecheck`) → PAY-N3 → SFUI-N3 → CORE-N7 → CORE-N6 → CORE-N5
  (e2e auth regression กว้างสุด — อาจปิดโดยไม่มีโค้ดถ้า e2e ผ่านบน develop) · รวม train ได้ตามกติกาเดิม (ตัวที่ไม่มี UI ก่อน)
- × feature: OPS-N4 guard อ่าน `support/*.ts` ของ feature เมื่อ sync (grep ไม่พบ offender ใหม่) · PAY-N3 ชนไฟล์ `pay-38-inventory-availability.spec.ts` (helper http-error บน feature — เก็บทั้งสองฝั่ง) ·
  SFUI-N3 ครอบสองจุดเดียวกันบน feature (ไม่ต้องมี task ฝั่ง feature) · ทุก task r66 อยู่ใน closure `refund_email` (PAY-N3, OPS-N4 `support/medusa.ts`, CORE-N6 `cart`/`checkout`,
  CORE-N5/N7, SFUI-N3 `src/lib/*`) → CI รัน pay-19
- ตัดทิ้ง (ตรวจแล้ว): spinner ปุ่ม "ลบ" แบบมีข้อความ (แก้แล้วใน #984 — `aria-hidden` ทั้งสองจุด) · ชื่อหน้าปัจจุบัน pagination orders vs vouchers (accessible name = "หน้า 2" ทั้งคู่ — `aria-label` ทับข้อความ) ·
  `aria-busy` ปุ่มลบ (owner ยังไม่ตัดสิน — ไม่รวม → owner 2026-12-23 ใส่ทุกปุ่มที่กำลังโหลด = r67 SFUI-N4)
- **ผลจริง**: merge #992 → train #1001 (#994–#996, #998–#1000) → CORE-N8 #1003 (flaky `core-n4` checkout ที่พบใน CI ของ sync feature #1002) · ปิด 2026-12-23

## follow-up r67 (develop — owner 2026-12-23 "เปิด r67 ทำทั้งหมด" แบ่ง branch/ลำดับแบบ r65/r66; ปิด 2026-12-23 ครบ 10 task (+ CORE-N11/SFUI-N8 ✕))

ที่มา: flaky/nit ของ r66 (ROADMAP "ปิด r66", review/qa #995–#999) + owner ตัดสิน `aria-busy` (spec 09 กฎ 118) · ตรวจบน develop `e5e553b9` · AC-499–514 (AC-504/510 ไม่ใช้; AC-520 ขึ้นไป = feature) ·
เพิ่ม 2026-12-23: CORE-N12 + SFUI-N9 (ตรวจบน `f22a97bb`) ·
Depends ทุกตัว = PR เอกสาร r67 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r67/<TASK>/`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| SFUI-N4 | 09 | `aria-busy` ทุกปุ่มกำลังโหลดผ่าน wrapper (`isLoading` + `busy`) + ปุ่มลบสองจุด + static/e2e | `components/button.tsx`, `delete-button`, `edit-address-modal` | AC-499–500 | ✓ | ☑ #1015 (train #1018) |
| SFUI-N5 | 09 | (test-only) `sfui-mobile-390` เลิก `networkidle` (Stripe.js) + guard allow-list | `e2e/sfui-mobile-390.spec.ts` | AC-501 | — | ☑ #1012 (train #1018) |
| SFUI-N6 | 09 | (test-only) หาสาเหตุ flaky AC-79 search drawer จาก artifact/ทำซ้ำ แล้วแก้ตามสาเหตุ | `e2e/sfui-25a-manual-findings.spec.ts` | AC-502 | — | ☑ #1014 (train #1018) |
| SFUI-N7 | 09 | guard SFUI-N3 ใช้ตัวอ่านไฟล์กลาง + comment `cookies.ts` ไม่อ้าง 404 | `e2e/sfui-n2-dead-code.unit.spec.ts`, `support/sfui-source.ts` | AC-503 | — | ☑ #1009 (train #1018) |
| OPS-N5 | 07 | (test-only) วัดสาเหตุ Vitest timeout ใต้โหลด → ย้าย import หนักออกจาก `it` (4 ไฟล์) | `src/{ev-7c,pay-32,fs-37,pay-16-payment-step-state}*.test.*` | AC-505 | — | ☑ #1016 (train #1018) |
| PAY-N4 | 06 | (test-only) กฎ 40a ของสถานะรอ order จาก `expire()` ที่ PI ชำระแล้ว + mutant | `src/pay-n2-promptpay-poll-race.test.tsx` | AC-506 | — | ☑ #1010 (train #1018) |
| CORE-N9 | 01 | (test-only) unit orders redirect ก่อน `listOrders` + e2e `?page=1` + AC-494 (1) ด้วย ESLint API | `src/core-n9-*.test.ts`, `core-108`, `core-n4-*.test.tsx` | AC-507–508 | — | ☑ #1011 (train #1018) |
| CORE-N10 | 01 | `sign-in-again-link` ที่ /cart ห่างข้อความ error ≥ 4px | `cart/components/item` | AC-509 | ✓ | ☑ #1013 (train #1018) |
| CORE-N11 | 01 | ✕ ปิดไม่มีโค้ด — ฟอร์ม login ไม่แวบ (ทำซ้ำไม่ได้ 4/4); ลิงก์คง `AccountLink` (กฎ 191) | — | ~~AC-510~~ | — | ✕ |
| CORE-N12 | 01 | ค่าที่พิมพ์ก่อน hydrate ไม่หาย — `useActionForm` คืนค่าจาก DOM ทุกฟอร์ม (กฎ 192; Q-R67-3 = ก) + comment `signInAgain` | `lib/hooks/use-action-form.ts`, `e2e/core-n12-*`, `e2e/core-n4-*.spec.ts` | AC-511–512 | ✓ | ☑ #1020 (train #1023) |
| SFUI-N8 | 09 | focus ring ลิงก์ข้อความทั้งเว็บ — ไม่ทำ (Q-R67-2 = ก คงเดิม) | — | ~~AC-504~~ | — | ✕ |
| SFUI-N9 | 09 | /search: ขนาน `getRegion` ∥ ค้น + feedback หลัง Enter: `useTransition` ที่ฟอร์ม /search + drawer (กฎ 123; Q-R67-4 = ก) | `search/page.tsx`, `search-form`, `layout/components/search` | AC-513–514 | ✓ | ☑ #1021 (train #1023) |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน — CLAUDE.md): PR เอกสาร r67 → SFUI-N7 (static ใน `lint-typecheck`) → SFUI-N5 → OPS-N5 → PAY-N4 → CORE-N9 →
  SFUI-N6 (แก้ flaky ก่อน train ตัวที่มี e2e กว้าง) → CORE-N10 → SFUI-N4 (e2e regression กว้างสุด — ปุ่มทั้งเว็บ) → PR เอกสารนี้ (CORE-N11 ✕ + CORE-N12 + SFUI-N9) →
  CORE-N12 (หลัง CORE-N10 — ไฟล์ร่วม `core-n4-*.spec.ts`; regression ฟอร์มทั้ง 13 ไฟล์) → SFUI-N9 (หลัง SFUI-N4 + SFUI-N6) · รวม train ได้ตามกติกาเดิม (ตัวที่ไม่มี UI ก่อน)
- ไฟล์ร่วม: ไม่มีระหว่าง 8 ตัวแรก (∥ ทั้งหมด) · CORE-N12 × CORE-N10 (`e2e/core-n4-sign-in-again-link.spec.ts`) · SFUI-N9 ใช้ `busy` ของ SFUI-N4 และเปลี่ยนจังหวะปิด drawer ที่ AC-79
  (SFUI-N6) รอ · CORE-N12 ∥ SFUI-N9 (ไม่มีไฟล์ร่วม)
- closure `refund_email` (CI รัน pay-19): SFUI-N4, SFUI-N7, OPS-N5 (`pay-16-payment-*`), PAY-N4, CORE-N10, CORE-N12 (`src/lib/*`) · ไม่อยู่: SFUI-N5, SFUI-N6, CORE-N9, SFUI-N9
- **ผลจริง**: merge #1006 → train #1018 (SFUI-N7 #1009, PAY-N4 #1010, CORE-N9 #1011, SFUI-N5 #1012, CORE-N10 #1013, SFUI-N6 #1014, SFUI-N4 #1015, OPS-N5 #1016) →
  เอกสาร #1017 (CORE-N11 ✕ + CORE-N12/SFUI-N9) → train #1023 (CORE-N12 #1020, SFUI-N9 #1021) · CI ทั้งสอง train flaky 0 · qa ผ่าน: CORE-N10, SFUI-N4, CORE-N12,
  SFUI-N9 (ตรวจซ้ำที่ head สุดท้าย) · ฝั่ง feature: XP-N39 #1008, XP-N40 #1022 · ปิด 2026-12-23 (ยังไม่ release)
- **follow-up หลัง r67** (→ **r68** 2026-12-23: ข้อ 1 SFUI-N10, ข้อ 2 PAY-N5, ข้อ 3 SFUI-N11, ข้อ 4 SFUI-N12, ข้อ 5 CORE-N13, ข้อ 6 CORE-N14, ข้อ 7–8 ✕ — หัวข้อ "follow-up r68"):
  - (spec 09) qa #1015 D1 `removeAddress` (`edit-address-modal.tsx`) ไม่มี try/finally → action 500 แล้วปุ่มลบค้าง busy/disabled ไม่มี error
  - (spec 06) review #1016 `pay-32-completed-cart.test.tsx` assert "ไม่มี `checkout-button`" ผ่านเสมอ — fixture `COMPLETED` ไม่มี `region` (OPS-N5 merge แล้ว)
  - (spec 09) qa #1021 N-1 `search-submit` กว้าง 63.6 → 155px ระหว่าง pending ("กำลังดำเนินการ..." ของ `isLoading`) ช่องค้นหดชั่วคราว
  - (spec 09) qa #1021 ค้นคำใหม่แล้ว focus ไป `body` (input remount `key={query}`) — เท่ากับ no-JS; ผู้ใช้คีย์บอร์ดต้อง Tab กลับเอง
  - (spec 01) qa #1020 `cartReadyForPayment` (`e2e/support/medusa.ts`) สร้างที่อยู่ไม่มีตำบล/จังหวัด (ช่องบังคับของ checkout)
  - (spec 01) ตัวรอ hydrate 4 สำเนา (`expectHydrated` ใน `core-n4`, `core-n12`, `sfui-n9` + ท่อนใน `line-6c`) → รวมไว้ `e2e/support/`
  - (spec 09) e2e `core-50-nav-narrow` AC-145 ที่ 1280 ล้มในเครื่อง macOS (`nav-menu-button` ต่าง 1.27px — font) ทั้งบน develop; CI ผ่าน
  - (spec 01) review #1020 `useActionForm` อ่าน `control._names.mount` (ภายใน RHF 7.92.0 — มี comment) → ตรวจตอน bump `react-hook-form`
- × feature: SFUI-N4 → ฝั่ง feature **XP-N40** (ปุ่มสมัคร affiliate ระหว่างอัปโหลดเอกสารได้ `aria-busy` ผ่าน `SubmitButton` → `busy`) หลัง PR sync develop → feature ที่มี SFUI-N4;
  static AC-500 (2) ไม่แดงบน PR sync (spinner ของ `UploadingLabel` ไม่อยู่ใต้ปุ่มใน JSX ของไฟล์ตัวเอง — grep `b51985a2`) · SFUI-N7 export ใหม่ใน `support/sfui-source.ts` — feature ไม่แก้ไฟล์นี้
- ตัดทิ้ง (ตรวจแล้ว — รายละเอียดใน spec): networkidle บนหน้า Stripe อื่น (ไม่มี — 10 ไฟล์อยู่บนหน้าที่ไม่ import `PaymentWrapper`, `sfui-19-button-size` มี timeout+catch) ·
  `pay-16-payment-container.test.ts` (import แบบ static — ไม่เข้าสมมติฐาน OPS-N5) · `phraseLineCount` ซ้ำโครง `wordLineCount` (feature — callback ของ `evaluate` serialize แยกกัน
  รวมต้องส่ง source ของฟังก์ชันเข้าไป ซับซ้อนกว่าที่ได้) · nit ปิด r65 (ถ้อยคำ AC-484, U+200B ดิบ, ADR-037/AC-57 `--project`) แก้แล้วใน r66 ·
  qa XP-N33 N4 (U+2060 กับ screen reader) — ไม่มีเกณฑ์เครื่อง (ไม่รับตั้งแต่ r65)

## follow-up r68 (develop — owner 2026-12-23 "ทำรอบ r68 ต่อเลย"; ปิด 2026-12-23 ครบ 6 task)

ที่มา: "follow-up หลัง r67" 8 ข้อ (ข้างบน) ตรวจกับโค้ดบน develop `5917bca8` · AC-540–546 (AC-515–519, 532–539 สงวน; 520–531 = feature) ·
Depends ทุกตัว = PR เอกสาร r68 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r68/<TASK>/`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| PAY-N5 | 06 | (test-only) fixture /cart ที่ complete แล้วมี `region` + self-check มีปุ่มเมื่อ cart ปกติ | `src/pay-32-completed-cart.test.tsx` | AC-542 | — | ☑ #1027 (train #1031) |
| CORE-N13 | 01 | (test-only) ที่อยู่ของ `cartReadyForPayment` ผ่าน `addressSchema` + option legacy ให้ AC-51 | `e2e/support/medusa.ts`, `sfui-18-thai-address` | AC-543 | — | ☑ #1029 (train #1032) |
| CORE-N14 | 01 | (test-only) ตัวรอ hydrate ตัวเดียว `e2e/support/hydration.ts` แทน 4 สำเนา + guard | `support/hydration.ts`, `core-n4`, `core-n12`, `sfui-n9`, `line-6c` | AC-544 | — | ☑ #1028 (train #1031) |
| SFUI-N10 | 09 | ลบที่อยู่ล้ม → ปุ่มไม่ค้าง + ข้อความใต้ปุ่ม; action คืน `ActionResult` (เดิมกลืน error เงียบ) | `lib/data/customer.ts`, `edit-address-modal.tsx` | AC-540–541 | ✓ | ☑ #1030 (train #1032) |
| SFUI-N11 | 09 | `search-submit` ระหว่าง pending กว้างเท่าเดิม: `busy` + spinner กลางปุ่ม + "ค้นหา" โปร่งใส (Q-R68-1 = ก) | `search-form`, `sfui-n9-search-pending` | AC-545 | ✓ | ☑ #1033 (train #1035) |
| SFUI-N12 | 09 | focus คงในช่องค้นหาหลังค้นคำใหม่ด้วย JS — ถอด `key={query}` (Q-R68-2 = ก) | `search/page.tsx`, `search-form`, `sfui-n9` | AC-546 | ✓ | ☑ #1034 (train #1035) |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน — CLAUDE.md): PR เอกสาร r68 → PAY-N5 (unit ล้วน) → CORE-N14 (guard ใน `test:e2e:unit`; ต้องมาก่อน SFUI-N11/N12) →
  CORE-N13 (ข้อมูล cart ของ e2e 60+ ไฟล์ — regression กว้าง) → SFUI-N10 (UI + qa) → SFUI-N11 → SFUI-N12 · รวม train ได้ตามกติกาเดิม (ตัวที่ไม่มี UI ก่อน)
- ไฟล์ร่วม: CORE-N14 × SFUI-N11 × SFUI-N12 (`e2e/sfui-n9-search-pending.spec.ts`) · SFUI-N11 × SFUI-N12 (`search-form/index.tsx`) · ที่เหลือ ∥ (CORE-N13 ไม่แก้ `core-n4` แต่ core-n4 ใช้ helper —
  ตัวที่ merge ทีหลังระหว่าง CORE-N13/N14 sync แล้วรัน core-n4 ซ้ำ)
- closure `refund_email` (`tools/ci/classify-changes.sh` — CI รัน pay-19): CORE-N13 (`e2e/support/medusa.ts`), SFUI-N10 (`src/lib/data/customer.ts`) ·
  ไม่อยู่: PAY-N5, CORE-N14 (`support/hydration.ts` ต้องไม่ถูก import จากไฟล์ใน closure — spec 01 กฎ 194d), SFUI-N11, SFUI-N12
- × feature: ไม่มีไฟล์ร่วมกับ `feature/xendit-payout` ที่รู้ (ไม่แตะ affiliate/payee) · guard AC-544 (1) จะตรวจ `e2e/**` ของ feature ตอน PR sync develop → feature
  (ถ้า feature มี `__reactFiber` ในไฟล์ของตัวเอง ต้องย้ายมาใช้ helper บน feature ก่อน sync)
- ✕ ปิดไม่ตั้ง task (ตรวจแล้ว — รายละเอียดใน spec): `core-50-nav-narrow` AC-145 ที่ 1280 ล้มในเครื่อง macOS (font ต่าง 1.27px; baseline วัดบน CI ที่เป็นค่าจริง — ขยาย tolerance = เลิกจับ class `small:`) ·
  `useActionForm` อ่าน `control._names.mount` (RHF pin `7.92.0` ตรงตัว; ตอน bump `pnpm typecheck` + unit AC-512 (1) ล้มเองถ้า field หาย/เปลี่ยนความหมาย — guard เพิ่มซ้ำ)
- **ผลจริง**: merge #1026 (spec r68 + Q-R68-1/2 = ก) → train #1031 (PAY-N5 #1027, CORE-N14 #1028) → train #1032 (CORE-N13 #1029, SFUI-N10 #1030) →
  train #1035 (SFUI-N11 #1033, SFUI-N12 #1034 — stack บน #1033) · CI ทั้งสาม train flaky 0 ล้มจริง 0 · qa ผ่าน: SFUI-N10, SFUI-N11, SFUI-N12 · ปิด 2026-12-23 (ยังไม่ release)
- **follow-up หลัง r68** (→ **r69** 2026-12-23: ข้อ 1–3 SFUI-N13 (Q-R69-1 = ข), ข้อ 4 CORE-N15, ข้อ 5 ✕ บันทึกเฉยๆ — หัวข้อ "follow-up r69"):
  - (spec 09) qa #1030 ลบที่อยู่ล้มแล้ว focus หลุดไป `body` — ปุ่มลบ `disabled` ระหว่างลบ (เดิมจาก AC-500 (3)); ต้อง Tab กลับ, ข้อความยังอ่านผ่าน role alert
  - (spec 09) review #1034 กด `search-submit` เอง (เมาส์/Tab แล้ว Enter) focus หลุดไป `body` — ปุ่ม `disabled` ระหว่าง pending (เดิม, นอก AC-546)
  - ข้อ 1–2 เรื่องเดียวกัน (ปุ่ม disabled ระหว่างทำงาน → focus หลุด) → อาจรวมเป็น task เดียวระดับ wrapper/แนวทางกลาง — กระทบปุ่มทั้งเว็บ ต้องให้ owner ตัดสิน
  - (spec 01) nit review #1029 `e2e/core-n13-cart-address.unit.spec.ts:12` cast ผ่าน `unknown` — import `cartAddress` ตรงได้แล้ว
  - (spec 09) nit review #1033 `aria-label` บน Spinner ที่ `aria-hidden` ไม่มีผล — คงไว้ตาม pattern เดิม (บันทึกเฉยๆ)

## follow-up r69 (develop — owner 2026-12-23 "ทำรอบ r69 แก้ focus หลุดเลย แล้วมีงานค้างอื่นที่ทำได้เลยอีกไหม"; ปิด 2026-12-24 ครบ 4 task)

ที่มา: "follow-up หลัง r68" + backlog ที่ตรวจกับโค้ดบน develop `4d71fc02` แล้วยังจริง (ผลคัด: หัวข้อ "ผลคัด backlog r69") · AC-547–551 (AC-515–519, 532–539 สงวน; 520–531 = feature) ·
Depends ทุกตัว = PR เอกสาร r69 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r69/<TASK>/`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| SFUI-N13 | 09 | ปุ่ม busy ไม่ทำ focus หลุด — คง `disabled` + wrapper คืน focus เมื่อเสร็จ/ล้ม ถ้าถือ focus ตอนเริ่ม (Q-R69-1 = ข) | `components/button.tsx` + e2e 3 ไฟล์ | AC-547–548 | ✓ | ☑ #1043 |
| SFUI-N14 | 09 | ฟอร์มซื้อกลุ่มมี `data-action-form` (ช่องผิดไม่โดน header บัง) + `7rem` เป็น custom property ตัวเดียว | `group-join.tsx`, `globals.css`, `login-template.tsx` | AC-549 | ✓ | ☑ #1042 |
| SFUI-N15 | 09 | (test/comment) ถอด `LEGACY_SPINNER_PENDING` + comment `common/components/input` ล้าสมัย + guard | `e2e/sfui-26-forms.unit.spec.ts` + comment 5 จุด | AC-551 | — | ☑ #1039 (train #1041) |
| CORE-N15 | 01 | (test-only) `cartAddress` import ตรง (nit #1029) + `createPromotion` local 3 ไฟล์ → `support/promotion.ts` + guard | `e2e/core-n13-*`, `core-14g`, `core-40`, `pay-28` | AC-550 | — | ☑ #1040 (train #1041) |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน — CLAUDE.md): PR เอกสาร r69 → train A (ไม่มี UI): SFUI-N15 + CORE-N15 → SFUI-N14 (UI + qa) →
  SFUI-N13 (wrapper ของทุกปุ่ม — e2e regression กว้างสุด เข้าท้าย) · ทั้ง 4 ตัวเริ่มได้ทันที
- ไฟล์ร่วม: SFUI-N14 × SFUI-N15 (`src/styles/globals.css` คนละบรรทัด — ตัวที่ merge ทีหลัง sync) · SFUI-N13 × SFUI-N10/N11 เดิม (e2e `sfui-20-address`, `sfui-n9-search-pending` — merge แล้ว ไม่ชน) · ที่เหลือ ∥
- closure `refund_email` (CI รัน pay-19): SFUI-N13 (`src/components/*`) · ไม่อยู่: SFUI-N14, SFUI-N15, CORE-N15
- × feature: ไม่แตะ portal payouts/xendit/payee/KYC, `playwright.config.ts`, `ci.yml` · guard AC-550/551 ตรวจ `e2e/**` ของ feature ตอน PR sync develop → feature
  (ถ้า feature ประกาศ `createPromotion` เองหรือมีคำ `common/components/input` ต้องแก้บน feature ก่อน sync) · SFUI-N13 ไม่เปลี่ยน API ของ wrapper (ปุ่มฝั่ง feature ได้ผลเองเมื่อ sync)
- Q-R69-1 = ข: กลไกกันกดซ้ำเดิม (`disabled`) ไม่เปลี่ยน — test เดิมที่ล็อก `disabled` ระหว่างทำงานต้องผ่านโดยไม่แก้ (AC-547 (2), AC-548 (4))
- **ผลจริง**: merge #1038 (spec r69 + Q-R69-1 = ข, Q-R69-2 = ก) → train #1041 (SFUI-N15 #1039, CORE-N15 #1040 — pay-28 รันจริงผ่าน) → SFUI-N14 #1042 → SFUI-N13 #1043
  (pay-19 รันผ่าน) · CI flaky 0 ทุกตัว · qa ผ่าน: SFUI-N13, SFUI-N14 (`docs/evidence/r69/SFUI-N13/`, `SFUI-N14/`) · ปิด 2026-12-24 (ยังไม่ release)
- **follow-up หลัง r69** (→ **r71** 2026-12-24 — ผลคัดต่อข้อ; หัวข้อ "follow-up r71"):
  - (spec 09) qa #1042 D1 (ต่ำ) ดับเบิลคลิกเร็ว "เลือกวิธีจัดส่ง" ขณะช่องจำนวนผิด → หน้าเลื่อน 82px แล้วคลิกที่สองเปิด listbox ที่อยู่ (ข้อมูลไม่เปลี่ยน — ผลของ scroll-margin กฎ 111) → **✕**
  - (spec 09) review #1043 nit: อ่าน focus ใน `useLayoutEffect` ยืนยันแค่ Chromium (Firefox/WebKit ยังไม่ตรวจ — แย่สุดเท่า develop); ถ้อยคำกฎ 127 (b) แก้ให้ตรงโค้ดแล้วใน PR ปิดรอบ → **✕**
  - (spec 09) review #1043 nit: PR body อ้าง hydrate เพิ่ม — ไม่จริง (บันทึกเฉยๆ); `asChild` + `isLoading` ไม่คืน focus (remount) — ยังไม่มี call site → **✕**
  - (spec 09) qa #1043 N-1: Space ระหว่างรอทำให้หน้าเลื่อน → ปุ่มอาจอยู่นอกจอหลังคืน focus (`preventScroll`) → **✕**; N-3: 404 ของ RSC prefetch `/th/products/*` ที่ 1280 (มีบน develop เดิม) → **CORE-N16**
  - (spec 09) review #1042 nit: `labelBelowHeader` ใน e2e AC-549 (1) น้ำหนักน้อย (label sr-only); test AC-549 (3) ไม่ห่อ `step` → **SFUI-N16**
  - (spec 01) review #1040 nit: guard AC-550 ตรวจแค่ `e2e/*.spec.ts` ชั้นบน ไม่ครอบ `e2e/support/` (ยอมรับได้) → **CORE-N17**
  - × feature: PR sync develop → feature ต้องแก้ไฟล์ฝั่ง feature ให้ผ่าน guard AC-551 (`common/components/input` เช่น `affiliate-portal.spec.ts:273`) และ AC-550 (`createPromotion` local)
  - (qa #1043 N-2 = Q-R69-2 focus หลังบันทึก/ลบสำเร็จ — อยู่ใน "ผลคัด backlog r69" แล้ว)

## follow-up r70 (develop — owner 2026-12-24 "ตามที่คุณแนะนำ": กันจ่ายซ้ำ — "ยกเลิกก่อนแล้วค่อยเปลี่ยน"; ปิด 2026-12-24 ครบ 3 task)

ที่มา: TOCTOU ของ guard PAY-6 (ADR-015 "ความเสี่ยงที่เหลือ") ตรวจบน develop `9c1e87eb` · AC-552–558 (AC-515–519, 532–539 สงวน; 520–531 = feature) ·
กฎข้อ 44–46 spec 06 + ADR-015 ภาคผนวก 3–4 · branch `feat/PAY-N6-cancel-before-switch`, `feat/PAY-N7a-refresh-cancel-before-delete`, `feat/PAY-N7b-gb-cancel-before-expire` ·
evidence `docs/evidence/r70/PAY-N6-tests.txt`, `PAY-N7-tests.txt`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|---|---|
| PAY-N6 | 06 | guard อ่านสถานะ → ยกเลิกเฉพาะ PI ที่ยังไม่จ่ายผ่าน provider ใต้ lock ก่อน `next()` (`processing` ห้ามยกเลิก → 409); ยกเลิกล้ม → ตรวจซ้ำ → 409 / fail closed | `payment-collections/stripe-session-guard.ts` + integration/unit | AC-552–554 | PR เอกสาร r70 | — | ☑ #1047 |
| PAY-N7a | 06 | ย้ายตรรกะ guard ไป `src/lib/` + hook `validate` ของ `refreshPaymentCollectionForCartWorkflow` ยกเลิก PI เฉพาะเมื่อจะลบ session (ยอด/สกุลเงินเปลี่ยน) | `lib/stripe-session-guard.ts`, `workflows/hooks/refresh-payment-collection-paid-guard.ts` | AC-555–556 | PR เอกสาร PAY-N7 | — | ☑ #1049 (train #1051) |
| PAY-N7b | 06 | GB หมดเวลา: `checkMembershipPaymentStep` ยกเลิก PI ก่อนตัดสิน `unpaid`; ยกเลิกล้ม → ตรวจซ้ำ (paid → capture, ไม่ชัด → retry) | `workflows/group-buy/membership-payment.ts` | AC-557–558 | PAY-N7a | — | ☑ #1050 (train #1051) |

- ลำดับ: PR เอกสาร r70 → PAY-N6 → PR เอกสาร PAY-N7 → PAY-N7a → PAY-N7b (stack บน N7a)
- closure `refund_email` + `backend` (`api/store/payment-collections/*`) → CI รัน backend-tests + pay-19 · storefront ไม่แก้ (e2e พร้อมเพย์/บัตร = regression AC-554)
- ครอบ: checkout, renew QR (PAY-27), ยกเลิก QR ตอนสต็อกหมด (PAY-38c), หน้า order pay — ใช้ route เดียวกัน · route แก้ cart (ADR-036) → PAY-N7a, GB หมดเวลา (ADR-024) → PAY-N7b · ทุก task อยู่ใน closure `refund_email` → CI รัน pay-19
- × feature: ไม่แตะ portal payouts/xendit/payee/KYC, `playwright.config.ts`, `ci.yml` · AC-552–554 ว่างบน feature (session หลักยืนยัน)
- owner ตอบแล้ว (2026-12-24): Q-R70-1 = ก (M1; M0 PI เดียวหลายวิธี/M2 SDK ตรง ไม่เลือก — ADR-015 ภาคผนวก 3) · Q-R70-2 = ก (PAY-N7a/N7b) · ไม่มีคำถามค้าง · AC-555–558: session หลักยืนยันว่าว่างบน feature ก่อน merge เอกสาร
- **ผลจริง**: merge #1046 (เอกสาร r70) → PAY-N6 #1047 (CI flaky 0, pay-19 ผ่าน) → #1048 (เอกสาร PAY-N7 — review รอบ 2) → train #1051 (PAY-N7a #1049 + PAY-N7b #1050 stack;
  CI ครบทุก job flaky 0, pay-19 ผ่าน) · ไม่มี UI → ไม่มี qa · ปิด 2026-12-24 (ยังไม่ release)
- **follow-up หลัง r70** (→ **r71** 2026-12-24 — ผลคัดต่อข้อ; หัวข้อ "follow-up r71"):
  - (spec 07) `e2e/support/evidence-rules.ts:16` TASK_ID ไม่รับ `PAY-N7a` (suffix ตัวเล็ก) → evidence ต้องรวมเป็น `PAY-N7-tests.txt` — ขยาย regex หรือเลิกใช้ suffix ใน task id → **✕** (เลิกใช้ suffix)
  - (spec 06) review #1049 nit: handler ของ hook query `payment_collection` 2 ครั้ง (ตรวจ ADR-025 + ตรวจ session) รวมเป็นครั้งเดียวได้ → **PAY-N8**
  - (spec 06) review #1050: กรณี "สถานะไม่รู้จัก → `error`" (กฎ 46a) มีแค่ unit — ควรเพิ่ม integration → **PAY-N9**
  - (release/ops) GB session ที่ไม่มีสถานะ PI: expire ทันที → retry → give_up หลัง 15 นาที (หมายเหตุใน "สรุปสถานะ" — ใส่ `docs/ops/production.md` ใน PR เอกสารไม่ได้เพราะนับเป็นโค้ด) → คงเป็นหมายเหตุ release (ไม่ใช่ task)
  - (spec 06) review #1046 nit 3: race ระดับ ms ที่ route ของ Medusa ลบ PI ใหม่ของอีก request (lock ครอบแค่ guard — พฤติกรรมเดิม, D เป็นตาข่าย) → **✕**
  - (ADR-015 ภาคผนวก 3) จองสต็อก/สร้าง order ก่อนแสดง QR (`pending_authorization`) — owner ยังไม่สั่ง → ไม่อยู่ใน r71 (รอ owner สั่ง)
  - (review #1052 nit) บรรทัดสรุป "r70 3 task" + AC-557 (5) ระบุ test ที่ไม่แก้ให้ครบ → **แก้แล้วใน PR เอกสาร r71**

## follow-up r71 (develop — owner 2026-12-24 "เริ่มเลย": คัด follow-up หลัง r69/r70 ที่ทำได้โดยไม่ต้องตัดสิน; ปิด 2026-12-24 — 4 task ☑ + CORE-N16 ✕)

ที่มา: "follow-up หลัง r69" + "follow-up หลัง r70" ข้างบน ตรวจบน develop `26d6d296` · AC-559–563 (AC-515–519, 532–539 สงวน; 520–531 = feature) ·
Depends ทุกตัว = PR เอกสาร r71 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r71/<TASK>-tests.txt` · task id ไม่มี suffix ตัวอักษร

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| SFUI-N16 | 09 | (test-only) AC-549 (1) ตรวจช่อง + error ใต้ header แทน label sr-only + ห่อ AC-549 (3) ด้วย `step` | `e2e/sfui-27-focus-under-header.spec.ts` | AC-559 | — | ☑ #1056 (train #1060) |
| CORE-N16 | 01 | 404 ของ prefetch ลิงก์สินค้าที่ 1280 หลังเพิ่มสินค้า — e2e red ก่อน แล้วปิดตามกฎ 196 (ทำซ้ำได้ 3/3 แต่สาเหตุนอกลิงก์ของเรา) | `e2e/core-n16-product-link-prefetch.spec.ts` | AC-560 | — | ✕ #1059 (Segment Cache ของ Next.js 16.3.8 — evidence) |
| CORE-N17 | 01 | (test-only) guard `createPromotion` ครอบ `e2e/support/` | `e2e/core-n15-e2e-helpers.unit.spec.ts` | AC-561 | — | ☑ #1055 (train #1060) |
| PAY-N8 | 06 | hook PAY-N7a query `payment_collection` ครั้งเดียว + ลบ `checkCollectionStripeSessions` ที่ไม่มีผู้ใช้ | `workflows/hooks/refresh-payment-collection-paid-guard.ts`, `lib/stripe-session-guard.ts` | AC-562 | — | ☑ #1057 (train #1060) |
| PAY-N9 | 06 | (test-only) integration กฎ 46a สถานะไม่รู้จัก/ไม่มีสถานะ → retry/give_up | `integration-tests/http/group-buy-payment-check.spec.ts` | AC-563 | — | ☑ #1058 (train #1060) |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน — CLAUDE.md): PR เอกสาร r71 → train A (ไม่มี UI): SFUI-N16 + CORE-N17 + PAY-N8 + PAY-N9 → CORE-N16 (e2e red; ถ้าแก้โค้ดต้องผ่าน qa) · ทั้ง 5 ตัวขนานได้ (∥ — ไม่มีไฟล์ร่วม)
- closure `refund_email` (CI รัน pay-19): PAY-N8 (`src/workflows/hooks/*`, `src/lib/*stripe*`), CORE-N16 ถ้าแก้ `modules/cart/*` · ไม่อยู่: SFUI-N16, CORE-N17, PAY-N9 (`integration-tests/` — `backend=true` อย่างเดียว)
- × feature: ไม่แตะ portal payouts/xendit/payee/KYC, `playwright.config.ts`, `ci.yml` · guard AC-561 ตรวจ `e2e/support/` ของ feature ตอน PR sync develop → feature
- ✕ ปิดไม่ตั้ง task (ตรวจแล้ว):
  - D1 ดับเบิลคลิก "เลือกวิธีจัดส่ง" — ผลปกติของการ focus ช่องที่ผิดพร้อม scroll-margin (กฎ 111 ที่ owner รับ) ข้อมูลไม่เปลี่ยน Esc ปิดได้; แก้ = เลิกเลื่อนไปช่องที่ผิด ซึ่งขัดกฎ 111
  - Firefox/WebKit ของ SFUI-N13 — ต้องเพิ่ม project browser ใน `playwright.config.ts` (พื้นที่ feature + เพิ่มเวลา CI ทุก PR) และร้านทดสอบแค่ Chromium; แย่สุดเท่าก่อน SFUI-N13
  - `asChild` + `isLoading` ไม่คืน focus — ไม่มี call site (grep `asChild` คู่ `isLoading`/`busy` ใน `src/` เจอแค่ตัว wrapper `components/button.tsx` เอง) ไม่สร้างกลไกก่อนมีผู้ใช้ (CLAUDE.md ข้อ 3)
  - N-1 Space ระหว่างรอแล้วปุ่มหลุดจอ — ถ้าเลื่อนกลับตอนคืน focus ผู้ใช้เมาส์ที่เลื่อนหน้าระหว่างรอจะถูกดึงกลับ (หน้ากระโดด) ซึ่งแย่กว่า; กด Tab/Shift+Tab ครั้งถัดไป browser เลื่อนหา focus เอง → คง `preventScroll` ตามกฎ 127 (b)
  - TASK_ID ไม่รับ `PAY-N7a` — เลิกใช้ suffix ตัวอักษรใน task id ของ follow-up (`<PREFIX>-N<เลข>` ตาม CLAUDE.md) จึงไม่ต้องขยาย regex
  - race ระดับ ms ระหว่างสอง request สร้าง session — การลบ/สร้าง session อยู่ใน route ของ Medusa ที่ lock ไม่ครอบ; PI ใหม่เพิ่งสร้าง ลูกค้าแทบไม่มีเวลาจ่าย, D เป็นตาข่าย — ปิดได้แค่ด้วยการเขียน route สร้าง session เอง (ขัด CLAUDE.md ข้อ 1)
- **ผลจริง**: merge #1054 (เอกสาร r71 — review รอบ 2) → train #1060 (CORE-N17 #1055, SFUI-N16 #1056, PAY-N8 #1057, PAY-N9 #1058; CI ครบทุก job flaky 0, pay-19 + sfui-27 ผ่าน) →
  CORE-N16 ✕ #1059 (ทำซ้ำได้ 3/3 แต่ 404 มาจาก Segment Cache ของ Next.js 16.3.8 — `href` ของเรา = 200, ผลแค่ console; reviewer + session หลักแนะนำไม่ตั้ง task `prefetch={false}`) ·
  ไม่มี UI เปลี่ยน → ไม่มี qa · ปิด 2026-12-24 (ยังไม่ release)
- **follow-up หลัง r71** (ยังไม่มี task):
  - (spec 01 — งาน bump Next.js) ตอน bump `next` ลอง probe CORE-N16 ซ้ำตามวิธีใน `docs/evidence/r71/CORE-N16-tests.txt` (ไม่มีหัวข้อ checklist bump Next ใน spec 07/ROADMAP — บันทึกไว้ที่นี่และท้าย Tasks r71 ของ spec 01)
  - (spec 06) review #1058: GB — PI ที่เคยมี `status` แล้วต่อมาไม่มี → นับ `unpaid`/ยกเลิก (ไม่เสี่ยงเงิน: cancel atomic; Stripe API คืน `status` เสมอ)
  - (spec 06) review #1057: mock `query.graph` ที่ไม่ใช้ใน `src/lib/__tests__/stripe-session-guard.unit.spec.ts:19-21`
  - (spec 09) review #1056: `top(error)` เป็น strict locator — ถ้าวันหลังมี error หลายแถวต้องระบุแถว
  - (spec 01) review #1055: filter `.ts` ของ guard นับ `support/*.unit.spec.ts` ด้วย (ยอมรับ)

## follow-up r72 (develop — owner 2026-12-24 "ตามที่คุณเสนอ": e2e Stripe จริงของด่านกันตัดเงินซ้ำ + smoke test ก่อน v0.9.0; ปิด 2026-12-24 ครบ 1 task)

ที่มา: สำรวจ e2e Stripe test mode ที่ครอบ r70–r71 บน develop `302f0dc8` (spec 06 "Follow-up r72" หัวข้อ "สาเหตุ") · AC-564–565 · กฎข้อ 49 spec 06 ·
Depends = PR เอกสาร r72 · branch `feat/PAY-N10-promptpay-switch-qty-e2e` · evidence `docs/evidence/r72/PAY-N10-tests.txt`

| Task | spec | งาน (สั้น) | ไฟล์หลัก | AC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| PAY-N10 | 06 | (test-only) e2e Stripe จริง: QR แรก → บัตร 4242 (PI เดิม canceled) + QR ขึ้นแล้วแก้จำนวนที่ `/cart` → พร้อมเพย์ใหม่ยอดใหม่ | `e2e/pay-27-promptpay-amount-changed.spec.ts` (ใช้ helper เดิมของไฟล์) | AC-564–565 | — | ☑ #1064 |

- closure: `code=true` (storefront e2e) · ไม่รัน backend-tests · ไม่อยู่ใน `refund_email` (pay-19 skip) · รันจริงใน shard ที่มี Stripe secret (ในเครื่องต้องมี key + `stripe listen`)
- ไม่ตั้ง task: ลำดับ "ยกเลิกก่อนลบ/สร้าง" และ race "จ่ายระหว่างยกเลิก" (integration mock SDK ครอบแล้ว — AC-552/555/557) · job หมดเวลาชำระ GB แบบ e2e (รอเป็นชั่วโมง — integration AC-557 + smoke test (iv))
- smoke test จ่ายเงินของ owner (i)–(iv): หัวข้อ "รอบ 60–62 — งาน owner ก่อน release v0.9.0" ข้างบน (ไม่ใช่ task; `docs/ops/production.md` ไม่แก้ในเอกสารนี้เพราะนับเป็นโค้ด backend)
- × feature: ไม่แตะ
- **ผลจริง**: merge #1063 (เอกสาร r72 — review รอบ 2) → PAY-N10 #1064 (review รอบ 2) — evidence บันทึกผล CI run 51488509133 shard 5/6: (i) ✓ 8.0s, (j) ✓ 16.5s รันจริงไม่ skip
  (annotation ของ (j) = `payment`); CI head สุดท้าย `7d1a8fff` ทุก job SUCCESS/SKIPPED flaky 0 · ไม่มี UI → ไม่มี qa · ปิด 2026-12-24 (ยังไม่ release)
- **follow-up หลัง r72** (ยังไม่มี task):
  - (spec 06) review #1064 nit: fallback ขั้น delivery ที่ `pay-27-promptpay-amount-changed.spec.ts:444-446` ซ้ำกับ `chooseDelivery` (`e2e/support/mixed-cart.ts:112`) — ใน CI ไม่ถูกใช้
  - (spec 06) predicate `'"quantity":2'` (`:421`) กว้างกว่า `isUpdateBody` (`sfui-16-select.spec.ts:218`, `core-n4-sign-in-again-link.spec.ts`) — ย้าย matcher เข้า `support/server-action.ts` เมื่อมีผู้ใช้ที่ 3
  - (spec 06) mutant ของ (j) ยืนยันในเครื่องไม่ได้ (ต้อง key จริง) — ข้อจำกัดเดิมของกฎ 49 (e2e พิสูจน์ "PI เดิมใช้ไม่ได้" ไม่ใช่ลำดับยกเลิกก่อนลบ)

## follow-up r73 (develop — owner 2026-12-25 อนุมัติ 10 เรื่องจากผลทดสอบ + CORE-N25/N26 + CORE-N27/N28/GB-N11; ปิด 2026-12-25 ครบ 15 task)

ที่มา: ผลทดสอบของ owner ตรวจบน develop `c6176bdb` · AC-566–583 (AC-515–519, 532–539 สงวน; 520–531 = feature — 566–580 ยืนยันแล้วใน review #1067, 581–583 session หลักยืนยันกับ feature) ·
แก้ตาม review #1067 แล้ว · owner ตอบ Q-R73-1/2/3 = ก (2026-12-25) — ไม่มี task พัก ·
Depends ทุกตัว = PR เอกสาร r73 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r73/<TASK>/`

| Task | spec | งาน (สั้น) | AC | Depends (เพิ่ม) | ~LOC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|---|
| CORE-N18 | 01 | promotion fixed (items/order/buy-get) สกุลรวมภาษี → `is_tax_inclusive: true` เสมอ + migration script (กฎ 198, ADR-011 ภาคผนวก accepted) | AC-566–567 | — | 100+230 | — | ☑ #1073 |
| CORE-N25 | 01 | (test-first) ส่วนลดค่าส่ง fixed: probe → หักเกิน = 400 ให้ใช้ % + script log ของเดิม / ไม่เกิน = ✕ (กฎ 205) | AC-581–582 | CORE-N18 | 60+150 | — | ☑ #1078 |
| CORE-N26 | 01 | widget admin "ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT" list + detail (กฎ 206) | AC-583 | CORE-N18 | 50+80 | ✓ admin | ☑ #1080 |
| CORE-N19 | 01 | `/checkout` ไม่มี JWT → login + `return_to` (กฎ 199) | AC-568 | — | 10+60 | ✓ | ☑ #1070 |
| CORE-N20 | 01 | "ยกเลิกแล้ว" หน้า detail + badge สถานะในรายการ order (กฎ 200) | AC-569–570 | — | 50+120 | ✓ | ☑ #1072 (train #1077) |
| CORE-N21 | 01 | `/buy` ผิด → `/cart?error=buy_*` ข้อความไทยไม่มีรหัส (กฎ 201) | AC-571 | — | 50+120 | ✓ | ☑ #1069 (train #1077) |
| CORE-N22 | 01 | เพดานจำนวน `min(10, สต็อก)` PDP + `/cart` + notice (กฎ 202) | AC-572–573 | — | 120+200 | ✓ | ☑ #1075 (train #1077) |
| CORE-N23 | 01 | migration script return reason ไทย 5 รายการ (กฎ 203) | AC-574 | — | 40+80 | — | ☑ #1068 |
| CORE-N24 | 01 | ฟอร์มคืนบังคับเลือกเหตุผล schema เดียว (กฎ 204) | AC-575 | CORE-N23 | 60+150 | ✓ | ☑ #1076 (train #1077) |
| SFUI-N17 | 09 | AlertDialog ยืนยันก่อนลบที่อยู่ (กฎ 131) | AC-576 | — | 40+150 | ✓ | ☑ #1074 (train #1077) |
| PAY-N11 | 06 | poll อ่าน PI ทุก tick → "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…" ทันที (กฎ 50) | AC-577–578 | — | 40+200 | ✓ | ☑ #1071 (train #1077) |
| GB-N10 | 04 | ซ่อน membership ที่จ่าย+แปลงแล้ว + ป้าย "ซื้อกลุ่ม" ใน `order-card` (กฎ 63) | AC-579–580 | CORE-N20 | 40+150 | ✓ | ☑ #1079 |
| CORE-N27 | 01 | การ์ด order รูปสินค้า thumbnail 64px (`OrderItemsPreview` + shadcn `Item`) (กฎ 207) | AC-584–585 | PR เอกสาร r73 นี้ (#1081) | 70+170 | ✓ ก่อน/หลัง | ☑ #1082 |
| GB-N11 | 04 | GB-8 คืน `order.items` + แถวซื้อกลุ่มแสดงชื่อ/รูปสินค้า (กฎ 64, ADR-016 ภาคผนวก accepted) | AC-586–587 | CORE-N27 | 30+170 | ✓ ก่อน/หลัง | ☑ #1084 |
| CORE-N28 | 01 | migration script default layout ให้ widget VAT ขึ้นบนสุด list/detail ไม่ทับของเดิม (กฎ 208) | AC-588–589 | CORE-N26 (#1080) | 40+140 | ✓ admin | ☑ #1083 |

- **ลำดับ merge ที่แนะนำ** (ทีละตัว sync develop ก่อน): PR เอกสาร r73 → CORE-N23 → CORE-N18 → CORE-N25 → CORE-N19 → CORE-N21 → CORE-N20 → GB-N10 → SFUI-N17 → PAY-N11 → CORE-N22 →
  CORE-N24 → CORE-N26 (หลัง N18; หลัง N25 ถ้า N25 ใช้ 205b) · รวม train ได้ตามกติกาเดิม (ตัวไม่มี UI ก่อน)
- **เพิ่ม 2026-12-25 (owner อนุมัติ — PR เอกสาร `docs/r73-order-list-ux`)**: CORE-N27 → GB-N11 (ใช้ `OrderItemsPreview`) · CORE-N28 หลัง CORE-N26 (#1080) ∥ CORE-N27 ·
  qa เก็บภาพก่อน (develop)/หลัง 390 + 1280 ของ CORE-N27, GB-N11 · CORE-N28 migration script ตัวที่ 4 รันตอน deploy · Q-R73-4 (ชื่อแคมเปญ) ไม่ block — default (ก)
- ไฟล์ร่วม: **`e2e/support/sfui-baseline.json` CORE-N21 → PAY-N11 → GB-N10** (ตัวหลัง sync เก็บทั้งสองฝั่ง) · `order-card/index.tsx` CORE-N20 → GB-N10 · middleware promotion + `src/api/middlewares.ts` +
  `docs/guides/admin-promotions.md` CORE-N18 → CORE-N25 · หน้า `/cart` CORE-N21 × CORE-N22 (ตัวหลังรัน e2e ที่อ้าง `cart-error-notice`/`product-select-button`) · CORE-N24 แก้ e2e ที่กด `return-submit-button` ·
  SFUI-N17 แก้ e2e ที่กด `address-delete-button` · PAY-N11 แก้ fixture ของ `pay-38c-*`/`pay-n2-*` (spec 06 กฎ 50g)
- closure `refund_email` (pay-19): CORE-N19–N22, N24, PAY-N11, GB-N10 · backend-tests: CORE-N18, N23, N25, N26, N28 · migration script ใหม่ 4 ตัว (CORE-N18, N23, N25, N28) รันตอน deploy ถัดไป
- × feature: ไม่แตะ payout/payee/KYC/WHT, `playwright.config.ts`, `ci.yml` · CORE-N18/N25 × `src/api/middlewares.ts`, CORE-N26 × `src/admin/i18n/json/*` ของ feature ตอน sync (เก็บทั้งสองฝั่ง)
- **ผลจริง**: เอกสาร #1067 (spec r73) + #1081 (spec CORE-N27/GB-N11/CORE-N28) → CORE-N23 #1068, CORE-N19 #1070, CORE-N18 #1073, CORE-N25 #1078, GB-N10 #1079,
  CORE-N26 #1080, CORE-N27 #1082, CORE-N28 #1083, GB-N11 #1084 + train #1077 (CORE-N21 #1069, PAY-N11 #1071, CORE-N20 #1072, SFUI-N17 #1074, CORE-N22 #1075, CORE-N24 #1076)
  · ปิดที่ develop `b8833ad2` 2026-12-25 (ยังไม่ release) · migration script ใหม่ 4 ตัว (N23, N18, N25, N28) รันตอน deploy ถัดไป — `docs/ops/production.md` หัวข้อ "ลำดับ release"
- PR ปิดรอบแก้ถ้อยคำให้ตรงโค้ด: AC-568 (testid), AC-585 (สินค้า seed มีรูป), AC-589 (poll 10 วิ), AC-587 (เคสที่พิสูจน์), กฎ 202b (clamp ตอน render), spec 09 กฎ 131b
  (คลิกนอก = dialog คงเปิด), spec 06 กฎ 50h + AC-12b (เลิกกล่อง error ของทางสำรอง)
- **บทเรียน r73** (session หลักย้ายเข้า CLAUDE.md): grep e2e ตาม **path ของหน้า** (เช่น `account/orders`) ไม่ใช่แค่ testid (#1082 CI แดงเพราะพลาด `sfui-19`) ·
  local stack ตั้ง `STRIPE_API_KEY` ปลอม (`sk_test_placeholder_<TASK>`) ก่อน `db:migrate` ไม่งั้น `db:migrate:search` ล้ม · task id ห้ามมีตัวอักษรต่อท้าย `N<เลข>` (TASK_ID regex — เกือบใช้ GB-N12a)
- **รอบถัดไป / backlog หลัง r73** (ยังไม่มี task):
  - ผลทดสอบของ owner ที่ยังไม่ทำ: ข้อ 6 ข้อความโค้ดใช้ไม่ได้ไม่แยกเหตุผล · 7 โค้ดส่งฟรีก่อนเลือกวิธีจัดส่ง · 8 ป้ายโปรโมชันบนหน้าสินค้า (ราคากลุ่มอยู่ใน r74) ·
    9 สมาชิกกลับมาเห็นฟอร์มเข้าร่วม · 10 ฟอร์มกลุ่มหมดเวลาค้างบนหน้าที่เปิดไว้ · 13 บัตรกำนัลมี "ที่อยู่จัดส่ง" ว่าง (รอข้อมูลคนทดสอบ) · 14 หน้าที่อยู่ว่างไม่มีข้อความ ·
    17 ราคาแฟลชหน้าแรกขึ้นช้า (FS-N3 r74 ทำแค่สัญญาณ `ready` — ยังไม่แก้ความช้า) · รีเซ็ต/เปลี่ยนรหัสผ่าน
  - (spec 01) login แล้วไม่มี cart เปิด `/checkout` ยัง 404 (คงตาม AC-568)
  - (spec 06) หน้าจ่าย order ซื้อกลุ่ม (`order-pay/pay-buttons.tsx`) ใช้กฎ 50 แบบ PAY-N11
  - (spec 06) PAY-N11: poll ได้ action=complete → `finish()` ไม่ผ่าน `awaitOrder()` ไม่นับเพดาน (network ล้มซ้ำ = รอตลอด ไม่ขึ้น delayed) — มีมาก่อน r73
  - (spec 06) PAY-N11: helper `stale` ซ้ำกับ `recheckStock` (ใช้ 2 ที่แล้ว — รวมได้)
  - (spec 06) PAY-N11: comment ที่ `promptpay-payment/index.tsx:205` ล้าสมัยหลังกฎ 50(h) (review #1087)
  - (spec 01) CORE-N19: unit "ไม่มี JWT ไม่เรียก `retrieveCart`" + e2e ตรวจ `?step=payment` หลัง login
  - (spec 01) CORE-N23: `THAI_RETURN_REASONS` export ไม่มีผู้ใช้
  - (spec 01) CORE-N22: PDP cap ยังไม่หักจำนวนที่อยู่ในตะกร้า · รวม `setStocked` (4 สำเนา) + `createStockedProduct` ไป `e2e/support/`
  - (spec 01) CORE-N24: error เหตุผลค้างเมื่อจำนวนกลับเป็น 0 (`form.trigger`) · ชื่อ step AC-83 ใน `sfui-25b:85`
  - (spec 01) CORE-N27: ชื่อสินค้ายาว (~100 ตัว) ที่ ≥1024 แถวสูง 102px (พิจารณา line-clamp 2) · ชื่อตัดบรรทัดที่ ~300px · กรอบ placeholder ขาวต่างจากกรอบรูปเทา · e2e พึ่ง S3 ภายนอก
  - (spec 09 กฎ 79) selector `[data-variant][data-size]` จับ element ที่ไม่ใช่ปุ่ม (shadcn `Item`) — ทบทวน selector แทนล้าง attribute ทีละจุด (#1082)
  - (spec 09) SFUI-N17: e2e สั้นคลิก overlay แล้ว dialog คงเปิดและไม่มี action (กฎ 131b)
  - (spec 01) CORE-N26: unit ใช้ regex ตรวจ source ของ widget (เปราะ) · ยังไม่มีเคส buy-get
  - (spec 01) CORE-N28: หน้า admin กระโดด ~60px ตอนโหลด layout (41–195ms)

## follow-up r74 (develop — owner 2026-12-25 "ราคาซื้อแบบกลุ่มบนการ์ดสินค้า" + Q1–Q4; ปิด 2026-12-26 ครบ 7 task)

ที่มา: คำขอ owner 2026-12-25 ตรวจบน develop `a594972b` (FS-N4/N5: `9179c3e4`) · spec 03 กฎ 55 (FS-N3), 56 (FS-N4), 57 (FS-N5) + spec 04 กฎ 65–68 · AC-590–605 · ไม่มี ADR ใหม่ · ไม่แก้ backend ·
Depends ทุกตัว = PR เอกสาร r74 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r74/<TASK>/`

| Task | spec | งาน (สั้น) | AC | Depends (เพิ่ม) | ~LOC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|---|
| FS-N3 | 03 | `ready` ข้อมูลแฟลชของการ์ด + ราคาแฟลชในสินค้าที่เกี่ยวข้อง (กฎ 55; **แก้ใน #1086**: `flashPriceAbsent`; e2e ห้ามสตริง `flash-card-sold-out`) | AC-590–591 | — | 70+230 | ✓ ก่อน/หลัง | ☑ #1086 |
| FS-N4 | 03 | เอาป้าย `flash-card-sold-out` ออกจากการ์ดสินค้า (ยกเว้นการ์ดแคมเปญ/หน้า "ดูทั้งหมด"); PDP คงเดิม (กฎ 56) | AC-602–603 | FS-N3 | −12+270 | ✓ ก่อน/หลัง | ☑ #1090 |
| FS-N5 | 03 | การ์ดแคมเปญหน้าแรก + หน้า "ดูทั้งหมด" แบบ Shopee: ลบป้ายระดับแคมเปญ, ชิ้นสิทธิ์หมดจางทั้งการ์ด (คลิกได้) + "สิทธิ์หมดแล้ว" (กฎ 57) | AC-604–605 | FS-N4 | 95+340 | ✓ ก่อน/หลัง | ☑ #1100 |
| GB-N12 | 04 | `cardGroupPrice` + ป้าย/ราคา + token สี + หมวดหมู่/คอลเลกชัน/ค้นหา; สิทธิ์หมด → ป้ายกลุ่มได้ ยกเว้นหน้า "ดูทั้งหมด" (กฎ 65) | AC-592–595 | FS-N5 | 150+340 | ✓ ก่อน/หลัง | ☑ #1105 |
| GB-N13 | 04 | rail หน้าแรก + สินค้าที่เกี่ยวข้อง ตัดสินฝั่ง client (กฎ 66) | AC-596–597 | GB-N12 | 70+235 | ✓ ก่อน/หลัง | ☑ #1112 (train #1114) |
| GB-N14 | 04 | การ์ดกลุ่มหน้าแรก: ซ่อนเมื่อมีราคาแฟลชที่ยังซื้อได้/ไม่ ready; สิทธิ์หมด → แสดง + ไม่มีหัวข้อเปล่า (กฎ 67) | AC-598–599 | FS-N3 | 60+225 | ✓ ก่อน/หลัง | ☑ #1089 |
| GB-N15 | 04 | หน้า `/store` (`StoreHits`) ใช้ตัวคำนวณ/ป้ายเดียวกัน (กฎ 68 + spec 03 กฎ 55f) | AC-600–601 | GB-N12 | 90+265 | ✓ ก่อน/หลัง | ☑ #1110 (train #1114) |

- **คำตัดสินที่สองของ owner (2026-12-25, หลังดูภาพ qa #1086)**: ป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" บนการ์ด "งงเปล่าๆ" → การ์ดแสดงราคาปกติเฉยๆ (PDP คง `flash-sold-out`);
  กติกาข้อ 2 → "แฟลชชนะเฉพาะตอนที่ยังมีราคาแฟลชให้ซื้อ" — สิทธิ์หมดแสดงป้ายซื้อแบบกลุ่มได้ (spec 03 กฎ 55b, 56; spec 04 กฎ 65–68)
- **Q-R74-5 = แบบ Shopee (owner 2026-12-25, แทนคำตอบ ก)**: การ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" แสดงจนนับถอยหลังจบ (โค้ดไม่ซ่อนอยู่แล้ว), ลบป้ายระดับแคมเปญ,
  ชิ้นสิทธิ์หมดจางทั้งการ์ด (รูป opacity + ข้อความสี muted, contrast ≥ 4.5:1) แต่ยังคลิกเข้า PDP ได้ + ราคาแฟลช + "สิทธิ์หมดแล้ว" บรรทัดเดียว (owner 2026-12-25), ไม่มีป้ายซื้อแบบกลุ่มในบริบทนี้; ที่อื่นตามคำตัดสินที่สอง; PDP คง `flash-sold-out`
- **ลำดับ merge**: PR เอกสาร r74 (ฉบับแก้) → FS-N3 (#1086 แก้ตามกฎ 55b + AC-591) → FS-N4 → FS-N5 → GB-N12 → GB-N13 ∥ GB-N15 · GB-N14 หลัง FS-N3 ขนานกับ FS-N4/N5 ได้
  (merge ทีละตัว sync develop; train ได้ตามกติกาเดิม)
- แยก task: FS-N3+N4 เกิน ~400 (#1086 ผ่าน qa แล้ว) · FS-N4+N5 ~650 LOC · FS-N5 ก่อน GB-N12 เพราะ GB-N12 ใช้ `flashCampaignId` ข้ามป้ายกลุ่มบนหน้า "ดูทั้งหมด"
- ไฟล์ร่วม: `flash-sale/index.tsx` + `lib/util/flash-sale.ts` FS-N3 → FS-N4 → FS-N5 · `product-preview/index.tsx` + `paginated-products.tsx` FS-N5 → GB-N12 → GB-N13 · `e2e/support/group-buy.ts` GB-N11 (r73) × GB-N12 · `sfui-baseline.json` ตัวหลัง sync เก็บทุกฝั่ง ·
  e2e เดิมที่อ่าน `price` ของการ์ด seed `t-shirt` ต้องปรับใน GB-N12 (spec 04 กฎ 65j — ไม่นับ flaky)
- qa: ภาพก่อน (develop)/หลังทุกหน้า 390 + 1280 (+ 320 ป้าย) — commit ≤ 5 รูป/task, ที่เกินส่ง owner ในแชทพร้อมชื่อหน้า (spec 04 "Test plan (r74)") ·
  FS-N4: การ์ดสิทธิ์หมด ก่อน = มีป้าย / หลัง = ราคาปกติ + PDP ยังมีข้อความ · FS-N5: การ์ดแคมเปญหน้าแรก + หน้า "ดูทั้งหมด" ที่มีชิ้นสิทธิ์หมด ≥ 1 ก่อน/หลัง 390 + 1280 · GB-N12/N13/N15: การ์ดสิทธิ์หมด + มีแคมเปญกลุ่ม → ป้ายกลุ่ม · GB-N14: การ์ดกลุ่มของสินค้าสิทธิ์หมดแสดง
- closure: storefront เท่านั้น (ข้าม backend-tests) · × feature: ไม่แตะ · owner ตอบ Q-R74-1 = ค (ส่วน "รวมสิทธิ์หมด" ยกเลิกโดยคำตัดสินที่สอง), Q-R74-2/3 = ก;
  Q-R74-4 มีเงื่อนไข (default ก) · Q-R74-5 = แบบ Shopee (owner 2026-12-25) → FS-N5 (spec 03 กฎ 57) · ไม่มีคำถามค้างอื่น
- **ผลจริง**: เอกสาร #1085 + #1088 → FS-N3 #1086, GB-N14 #1089, FS-N4 #1090, FS-N5 #1100, GB-N12 #1105 + train #1114 (GB-N13 #1112, GB-N15 #1110 — รวม GB-N22 ของ r75) · ปิด 2026-12-26
  (GB-N12 diff เกินเกณฑ์แยก PR — reviewer รับเหตุผล โค้ด 194 บรรทัด แจ้ง owner แล้ว) · PR ปิดรอบแก้ถ้อยคำ spec 03 กฎ 57c (`CampaignCardFlashPrice` ถูกลบใน FS-N5)

## follow-up r75 (develop — owner 2026-12-25 "ปรับ UX ซื้อแบบกลุ่มตามแบบใหม่ + กันกรณีขอบของ backend"; ปิด 2026-12-26 ครบ 11 task)

ที่มา: แบบใหม่ของ owner + ผลตรวจโค้ดบน develop `9179c3e4` · spec 04 กฎ 69–80, AC-606–628 · ADR-055, ADR-009 ภาคผนวก r75 (accepted owner 2026-12-25) ·
Depends ทุกตัว = PR เอกสาร r75 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r75/<TASK>/`

| Task | งาน (สั้น) | AC | Depends (เพิ่ม) | ~LOC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| GB-N16 | สร้างกลุ่ม: แคมเปญเต็ม / อยู่กลุ่มอื่น → 409 (กฎ 69) | AC-606–607 | — | 50+180 | — | ☑ #1092 (train #1098) |
| GB-N17 | join ปิดรับเมื่อครบเป้าใต้ lock `GB_GROUP_TARGET_REACHED` (กฎ 70) | AC-608–609 | — | 40+180 | — | ☑ #1095 (train #1098) |
| GB-N18 | ค่าที่ไม่มีทางครบเป้า → 400 สร้าง/แก้ + migration script log (กฎ 71) | AC-610–612 | — | 110+250 | — | ☑ #1096 (train #1098) |
| GB-N19 | ฟอร์ม admin แสดง error ใต้ช่องที่ขัดกัน (กฎ 72) | AC-613 | GB-N18 | 60+150 | ✓ admin | ☑ #1101 |
| GB-N20 | `sold_out` ใน Campaign สาธารณะ (กฎ 73) | AC-614–615 | — | 70+190 | — | ☑ #1093 (train #1098) |
| GB-N21 | `failed_at` + `closed_early` "ร้านปิดก่อน" (กฎ 74) | AC-616 | — | 50+150 | — | ☑ #1094 (train #1098) |
| GB-N22 | `cardGroupPrice` ข้ามแคมเปญ `sold_out` (กฎ 75) | AC-617 | GB-N12, GB-N20 | 15+90 | ✓ | ☑ #1109 (train #1114) |
| GB-N23 | หน้ารายการกลุ่ม `/<cc>/group-buy/<id>` นับถอยหลังต่อกลุ่ม (กฎ 76–77) | AC-618–620 | GB-N22 | 170+330 | ✓ | ☑ #1116 |
| GB-N24 | การ์ดหน้าแรก: กลุ่มใกล้ครบ + "ดูอีก N กลุ่ม" + สิทธิ์หมดจาง + ไม่มีกลุ่มรับ + ไม่มีสินค้า (กฎ 78) | AC-621–623 | GB-N14, GB-N23 | 110+320 | ✓ | ☑ #1119 (train #1123) |
| GB-N25 | `home-campaigns` มือถือปัด / เดสก์ท็อป 2 ใบต่อแถว (shadcn carousel) (กฎ 79) | AC-624–625 | GB-N24, FS-N5 | 60+220 | ✓ | ☑ #1125 |
| GB-N26 | `/g/`: ร้านปิดก่อน, เข้าร่วมไม่ได้ก่อนกด, ลิงก์ดูกลุ่มอื่น, สินค้าไม่ขายใน region (กฎ 80) | AC-626–628 | GB-N21, GB-N23 | 120+330 | ✓ | ☑ #1121 (train #1123) |

- **ลำดับ merge** (ตรง spec 04 "Tasks (r75)"): PR เอกสาร r75 → backend GB-N16 ∥ GB-N17 ∥ GB-N18 ∥ GB-N20 ∥ GB-N21 → GB-N19 (หลัง GB-N18) · storefront หลัง r74 ที่เกี่ยว merge:
  GB-N22 (หลัง GB-N12 + GB-N20) → GB-N23 → (GB-N24 หลัง GB-N14 ∥ GB-N26 หลัง GB-N21) → GB-N25 (หลัง GB-N24 + FS-N5) · merge ทีละตัว sync develop; train ได้ตามกติกาเดิม (ตัวไม่มี UI ก่อน)
- GB-N20 นับ membership ด้วย method GROUP BY เดียว (`countActiveMembershipsByCampaign`) — `campaigns/active` query คงที่ ≤ 3 ห้าม N+1 · GB-N23/N24/N26 ถ้าเกิน ~400 LOC แยก PR (test/helper ก่อน)
- GB-N25: `shadcn add carousel` ห้าม overwrite `ui/button.tsx` + อัปเดต `e2e/support/shadcn-ui.json` (spec 09 AC-19)
- backend 5 ตัวขนานกันได้ (∥) ไม่ชน r74 · ไฟล์ร่วม: `public-campaign.ts` GB-N20 ↔ GB-N21, `group-join-error.ts` GB-N17 ↔ GB-N26, `campaigns/*` GB-N14 → GB-N24 → GB-N25,
  `group-page.ts` GB-N12 → GB-N22 → GB-N26, `e2e/support/group-buy.ts` ตัวหลัง sync เก็บทุกฝั่ง · ต้องใช้ `cardGroupPrice`/`flashPriceAbsent` (GB-N12) และ client wrapper (GB-N14) ไม่เขียนเงื่อนไขซ้ำ
- qa: ภาพก่อน (develop)/หลังที่ **390 + 1280** ทุก task ที่มี UI — commit ≤ 5 รูป ที่เกินส่ง owner ในแชท (spec 04 "Test plan (r75)") · migration script ใหม่ 1 ตัว (GB-N18) + migration model (GB-N21) รันตอน deploy
- × feature: ไม่แตะ · dependency ใหม่ `embla-carousel-react` (GB-N25 — ADR-055)
- **ผลจริง**: เอกสาร #1091 → train #1098 (GB-N16 #1092, GB-N20 #1093, GB-N21 #1094, GB-N17 #1095, GB-N18 #1096) → GB-N19 #1101 → train #1114 (GB-N22 #1109) → GB-N23 #1116 →
  train #1123 (GB-N24 #1119, GB-N26 #1121) → GB-N25 #1125 · ปิด 2026-12-26 · AC-608–612, 614–616 ติ๊กตอนปิดรอบตาม evidence `docs/evidence/group-buying/GB-N18|N20|N21-tests.txt` และ `r75/GB-N17-tests.txt`
  · PR ปิดรอบแก้ถ้อยคำ AC-612 (อยู่ใน `integration-tests/http`), AC-626 (mine + full ไม่มีลิงก์ — กฎ 80b/80c), กฎ 77c (`sold_out` ไม่มี `group-list-empty`), กฎ 78b (`li` → `div`)

## follow-up r76 (develop — owner 2026-12-25 "ให้ลูกค้ารู้ว่ามีโค้ดส่วนลดอะไรบ้าง": ข. ลิงก์ใส่โค้ดอัตโนมัติ + ค. รายการโค้ดสาธารณะ; ปิด 2026-12-26 ครบ 6 task)

ที่มา: คำขอ owner 2026-12-25 ตรวจบน develop `025b5d74` · spec 01 หัวข้อ "Follow-up r76" กฎ 209–216 · AC-640–654 · ADR-056 (accepted owner 2026-12-25) · Q-R76-1..5 = ก ทุกข้อ (owner 2026-12-25) ·
Depends ทุกตัว = PR เอกสาร r76 · branch `feat/<TASK>-<slug>` จาก `develop` · evidence `docs/evidence/r76/<TASK>/`

| Task | spec | งาน (สั้น) | AC | Depends (เพิ่ม) | ~LOC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|---|
| CORE-N29 | 01 | helper "โค้ดสาธารณะ" + `GET /store/promotion-codes` สาธารณะ ≤ 2 query, กรองใน DB มีเพดานแถว (กฎ 209–210) | AC-640–642 | — | 120+280 | — | ☑ #1099 |
| CORE-N30 | 01 | guard `metadata.storefront_public` บน `POST /admin/promotions(/:id)` (กฎ 211) | AC-643 | CORE-N29 | 90+200 | — | ☑ #1102 (train #1104) |
| CORE-N31 | 01 | widget admin สวิตช์แสดงโค้ด + ลิงก์แชร์ (base จาก `GET /admin/storefront-url` อ่าน `STOREFRONT_URL` runtime) (กฎ 212) | AC-644 | CORE-N30 | 140+180 | ✓ admin | ☑ #1107 (train #1108) |
| CORE-N32 | 01 | การ์ดโค้ดสาธารณะ `/cart` + checkout + ปุ่ม "ใช้โค้ด" (กฎ 213–214) | AC-645–647 | CORE-N29 | 150+230 | ✓ 390/1280 | ☑ #1103 (train #1104) |
| CORE-N33 | 01 | เตือนก่อนใช้โค้ด: แฟลช = dialog ยืนยัน, ซื้อกลุ่ม = ปุ่มปิด (กฎ 215) | AC-648–650 | CORE-N32 | 70+200 | ✓ | ☑ #1106 (train #1108) |
| CORE-N34 | 01 | ลิงก์ `/<cc>/promo/<code>?to=/<path ไม่มี cc>` + cookie 24 ชม. + ใช้อัตโนมัติหลัง login (กฎ 216, 219) | AC-651–652, 654, 661 | CORE-N36 (r76b; เดิม N33) | 160+240 | ✓ | ☑ #1124 |

- **ลำดับ merge**: PR เอกสาร r76 → CORE-N29 → (CORE-N30 → CORE-N31) ∥ (CORE-N32 → CORE-N33 → CORE-N35 → CORE-N36 → CORE-N34 — r76b) · train ได้ตามกติกาเดิม (ตัวไม่มี UI ก่อน)
- ไฟล์ร่วม: `discount-code/index.tsx` N32 → N33 → N34 · `src/api/middlewares.ts` + `admin/promotions/group-buy-lock.ts` N30 · `src/admin/i18n/json/*` N31 ·
  ตัวหลังรัน e2e ทุก spec ที่อ้าง path `/cart`, `/checkout` และ testid `discount-*`/`flash-not-combinable`
- closure: N29–N31 backend-tests (+ admin e2e N31) · N32–N34 storefront (closure `refund_email` → pay-19) · ไม่มี migration script ใหม่ · release: N32 กับ N33 ออกพร้อมกัน
- × feature: `src/api/middlewares.ts` (route payout), `src/admin/i18n/json/*` — ตอน sync เก็บทั้งสองฝั่ง · ไม่แตะ payout/KYC/WHT
- **ผลจริง**: เอกสาร #1097 → CORE-N29 #1099 → train #1104 (CORE-N30 #1102, CORE-N32 #1103) → train #1108 (CORE-N31 #1107, CORE-N33 #1106) → (r76b) → CORE-N34 #1124 · ปิด 2026-12-26 ·
  PR ปิดรอบแก้ถ้อยคำกฎ 210a1 ทาง ① (take 200 + `created_at DESC` + warn — ทางที่ CORE-N29 ใช้), Non-functional (log ใหม่ตัวเดียว), AC-643 (7) → เคส (2)(3)(4)(6), กฎ 212c (hint `inactive` ไม่ขึ้นกับสวิตช์)
  · ยอมรับ: race เปิดธง ∥ แก้ code เป็น affiliate (ผลกระทบต่ำ — route สาธารณะกรองซ้ำ 210c; review #1102) · Medusa คิด % หลังหัก fixed (10% + ฿50 = ฿104 — พฤติกรรม Medusa)

## follow-up r76b (develop — owner 2026-12-26: รายการโค้ดไม่แสดงในหน้าตลอด → dialog + หัวการ์ดแฟลช "เหลือ N ชิ้น" ค้างจาก cache; ปิด 2026-12-26 ครบ 5 task — CORE-N39 ☑ ใน r77)

ที่มา: ตรวจบน develop `2bf9fcd0` · spec 01 หัวข้อ "Follow-up r76b" กฎ 217–219 + spec 03 หัวข้อ "Follow-up r76b — FS-N6" กฎ 58 · AC-655–664 · ไม่มี ADR ใหม่ ·
Q-R76B-1..5 = ก, Q-R76B-6 = ข (owner 2026-12-26) · Depends ทุกตัว = PR เอกสาร r76b · evidence `docs/evidence/r76/<TASK>/`

| Task | spec | งาน (สั้น) | AC | Depends (เพิ่ม) | ~LOC | UI/qa | สถานะ |
|---|---|---|---|---|---|---|---|
| CORE-N35 | 01 | ช่องกรอกโค้ด + การ์ดโค้ดสาธารณะย้ายเข้า dialog "โค้ดส่วนลด", ปิดเมื่อสำเร็จ (กฎ 217) | AC-655–658 | CORE-N33 | 110+380 | ✓ ก่อน/หลัง 390/1280 | ☑ #1115 (train #1118) |
| CORE-N36 | 01 | ยืนยันแฟลชเป็นหน้าในกล่องเดียวกัน แทน `AlertDialog` ซ้อน (กฎ 218) | AC-659–660 | CORE-N35 | 60+170 | ✓ 390 | ☑ #1120 (train #1123) |
| FS-N6 | 03 | "เหลือ N ชิ้น" บนหัวการ์ดหน้าแรก + หน้า "ดูทั้งหมด" จาก response สดเดิมของชิ้นสินค้า (กฎ 58) | AC-662–664 | — | 110+340 | ✓ ก่อน/หลัง | ☑ #1117 (train #1118) |
| CORE-N37 | 01 | hotfix: e2e AC-267 (D1) flaky ที่ 375 — วัดหลัง transition ของปุ่มใช้โค้ดจบ (develop แดงหลัง #1118) | AC-267 | — | 5 | — | ☑ #1122 |
| CORE-N38 | 01 | bug (D-1 qa #1120/#1124): โค้ด `draft`/`inactive`/campaign ไม่อยู่ในช่วง ทำให้แฟลชหลุด → นับเฉพาะโค้ดที่ active (กฎ 220, ภาคผนวก ADR-009 2026-12-26) | AC-665 | — | 15+210 | — | ☑ #1126 |
| CORE-N39 | 01 | (ทาง ข) โค้ด active ที่ไม่ผ่าน rule/limit/งบ ไม่ทำให้แฟลชหลุด — dry run `computeActions` ใน hook (กฎ 221 แทน 220d) | AC-666–667 | CORE-N38 | 30+230 | — | ☑ #1128 (stack #1138 — r77) |

- **ลำดับ**: CORE-N33 → CORE-N35 → CORE-N36 → CORE-N34 (stack — แตะ `discount-code/index.tsx` ทุกตัว) · FS-N6 ขนานได้ · release: CORE-N32–N36 ออกพร้อมกัน
- CORE-N35 แก้ e2e/unit เดิมราว 20 ไฟล์ผ่าน helper ใหม่ `e2e/support/discount.ts` (รายการใน AC-658) — รัน e2e ทุก spec ที่อ้าง `/cart`, `/checkout`, `discount-*` ก่อน push
- ไฟล์ร่วม: FS-N6 × r75 GB-N24/GB-N25 (`home/components/campaigns/*`) ตัวหลัง sync เก็บทั้งสองฝั่ง · × feature: ไม่แตะ · ไม่มี migration/dependency ใหม่
- **คำตัดสิน owner 2026-12-26** (spec 01/03 "Open questions (r76b)"): Q-R76B-1 ก ปิด dialog เมื่อใส่สำเร็จ · Q-R76B-2 ก ยืนยันแฟลชในกล่องเดียว (ไม่ซ้อน) ·
  Q-R76B-3 ก Dialog เดียวทุกจอ · Q-R76B-4 ก "เพิ่มโค้ดส่วนลด" + "มี N โค้ดให้เลือก" · Q-R76B-5 ก notice ลิงก์โค้ดในสรุปเหนือปุ่ม · Q-R76B-6 ข แก้หน้า "ดูทั้งหมด" ด้วย
  · Q-CORE-N38 "ก แล้วค่อย ข" — CORE-N38 นับเฉพาะโค้ดที่ active (ทาง ก) แล้ว CORE-N39 dry run (ทาง ข) ภายหลัง
- **ผลจริง**: เอกสาร #1113 → train #1118 (CORE-N35 #1115, FS-N6 #1117) → hotfix CORE-N37 #1122 (develop แดงหลัง #1118) → train #1123 (CORE-N36 #1120 + GB-N24/GB-N26) → CORE-N34 #1124 → CORE-N38 #1126 ·
  ปิด 2026-12-26 ที่ develop `36cf4536` · AC-653 ✕ (แทนด้วย AC-661) · PR ปิดรอบแก้ถ้อยคำกฎ 217a (`sfui-19` ต้องคาด `data-slot="dialog-trigger"`) · ลำดับ ฟอร์ม → conflict → รายการ (217c) ตรงโค้ดหลัง CORE-N36 แล้ว
- **backlog หลัง r76** (ทำครบใน r77 — เลข PR ในหัวข้อ "follow-up หลัง r76 (r77)"; ตาราง "Follow-up หลัง r76" ของ spec 01/03/04/09):
  - (spec 01) CORE-N40 `/store/products?id=` คืนสินค้าที่ถอดจาก sales channel ☑ (ยอมรับพฤติกรรม Medusa + runbook, AC-669) · ☑ CORE-N41 โค้ด rule region/country/sales channel/currency แสดงทุกคน · ☑ CORE-N42 test `expireSession` ลบ cookie โค้ดค้าง ·
    ☑ CORE-N43 test gap backend r76 · ☑ CORE-N44 hint `expired` ไม่ดู `starts_at` · ✕ CORE-N45 e2e `core-n32` รอ cache นาน · ☑ CORE-N46 focus หลังยืนยันแฟลชใน dialog · ☑ CORE-N48 hygiene หลัง r77 (CORE-N45 ✕) · CORE-N47 nit CORE-N39 (spec 07 ข้อ 21, `now` แยกกัน — Depends CORE-N39) ☑ (กฎ 222)
  - (spec 03) ☑ FS-N7 flaky `fs-33-pdp-regular-price:152` · ☑ FS-N8 PDP `flash-remaining` ใช้ helper เดียว · (qa #1117 ตะกร้า 5 ชิ้นโควตาเหลือ 2 → 2 ชิ้นราคาแฟลช + 3 ราคาปกติ = ถูกต้องตาม ADR-038 ข้อ (2) / กฎ 34 — ไม่ใช่บั๊ก ไม่ตั้ง task)
  - (spec 04) ☑ GB-N27 `/g/` ไม่รู้ status แคมเปญ (ended ก่อน `ends_at` → ลิงก์ 404 + ฟอร์ม join ยังขึ้น) · ☑ GB-N28 ซ่อน `group-share-link` เมื่อเข้าร่วมไม่ได้ · ☑ GB-N29 ข้อความ 409 ซ้ำสองที่ ·
    ☑ GB-N30 carousel `prefers-reduced-motion` + iOS Safari · ☑ GB-N31 e2e `gb-n25` ที่ 768 · ☑ GB-N32 shadcn `progress` ของ `/g/` + หน้ารายการ · ☑ GB-N33 `CreateTeamButton` login กลับหน้าแรก ·
    ☑ GB-N34 หน้ารายการเรียก memberships ตอนไม่ login (401) · ☑ GB-N35 test/hygiene backend r75 · ☑ GB-N36 `clearErrors` ฟอร์ม admin + ถ้อยคำ · ☑ GB-N37 hygiene storefront r74/r75 (ข้ามเลข GB-N38 — ชนกับ code ทดสอบ) · ☑ GB-N39 `/g/` แคมเปญไม่ live แสดงแค่สิ้นสุดแล้ว · ☑ GB-N40 hygiene กลุ่มหลัง r77
  - (spec 09) ☑ SFUI-N18 ปุ่ม `isLoading` ขยายแบบ animate (แก้ที่ wrapper) · ☑ SFUI-N19 footer ชื่อ collection ยาวล้น 320/390 · ☑ SFUI-N20 `line-link` AlertDialog focus · ☑ SFUI-N21 hygiene หน้าร้านหลัง r77
  - รอ owner ตัดสินถ้อยคำ (ไม่ตั้ง task): หัวข้อ "โค้ดส่วนลดที่ใช้:" เป็น h2 ใต้ h2 "สรุปคำสั่งซื้อ" (ควร h3?) · sr-only description ของ `discount-dialog` พูดถึงรายการแม้ไม่มีโค้ด ·
    หัว "โค้ดส่วนลด" ซ้ำกับ label ช่อง · "มี N โค้ดให้เลือก" นับรวมโค้ดที่ใช้แล้ว (ตามกฎ 217b/d) — qa #1103, #1115 ·
    hint `inactive` "แสดงเมื่อเปิดใช้งาน" แสดงแม้สวิตช์ storefront_public ปิด — ควรเพิ่มเงื่อนไขสวิตช์ไหม (review #1107 nit 1; กฎ 212c ตอนนี้เขียนตามโค้ด)

## follow-up หลัง r76 (r77) (develop — owner 2026-12-26 "ไล่ทำ follow-up ให้หมดเลย ไล่ตามความสำคัญ"; ปิด 2026-12-26 ครบ 28 task + CORE-N45 ✕)

ที่มา: ตาราง "Follow-up หลัง r76" ของ spec 01/03/04/09 (ตั้งใน #1127) + hygiene ที่สะสมระหว่างรอบ (CORE-N48, GB-N40, SFUI-N21) · กฎ spec 01 221–227, spec 03 59–60, spec 04 81–93, spec 09 132–135 ·
AC-666–734 ☑ ทั้งหมด ยกเว้นเลขที่จองแล้วไม่ใช้ AC-670–671, AC-704–705 · ADR-009 ภาคผนวก CORE-N39, ADR-056 ภาคผนวก CORE-N41 · evidence `docs/evidence/r76/`, `docs/evidence/r77/`, `docs/evidence/group-buying/GB-N35|GB-N36-tests.txt`

| Task | spec | งาน (สั้น) | AC | สถานะ |
|---|---|---|---|---|
| CORE-N39 | 01 | โค้ด active ที่ไม่ผ่าน rule/currency/limit/งบ ไม่ทำให้แฟลชหลุด — dry run `computeActions` (กฎ 221) | AC-666–667 | ☑ #1128 (stack #1138) |
| CORE-N47 | 01 | เช็กลิสต์ bump ข้อ 21 + `now` แยกกันของ context exclusivity (กฎ 222) | AC-668 | ☑ #1129 (stack #1138) |
| CORE-N40 | 01 | `/store/products?id=` คืนสินค้าที่ถอดจาก sales channel = พฤติกรรม Medusa → runbook ซ่อนด้วย draft | AC-669 | ☑ #1138 |
| CORE-N44 | 01 | hint "ยังไม่เริ่ม" ของ widget รายการโค้ดของร้าน (กฎ 224) | AC-680 | ☑ #1130 (train #1146 → #1152) |
| CORE-N43 | 01 | test gap backend r76 — link กลุ่มซื้อ, `pagination.order`, render widget จริง | AC-681–683 | ☑ #1131 (train #1146 → #1152) |
| CORE-N41 | 01 | โค้ดที่ผูก region/ประเทศ/ช่องทางการขาย/สกุลเงินไม่เป็นโค้ดสาธารณะ (กฎ 223) | AC-684–686 | ☑ #1141 (train #1146 → #1152) |
| CORE-N46 | 01 | ล็อกปลายทาง focus หลังยืนยันโค้ดแทนราคาแฟลช = `add-discount-button` (กฎ 225) | AC-689–690 | ☑ #1139 (train #1145 → #1152) |
| CORE-N42 | 01 | unit `expireSession` ลบ cookie โค้ดที่รอใช้จริง (กฎ 226) | AC-718 | ☑ #1156 (train #1159) |
| CORE-N48 | 01 | hygiene backend/admin/เอกสาร: สกุลเงิน `===`, allow-list rule, guard `rules/batch`, unit widget, runbook ค้นหา, `fillDatePicker` th (กฎ 227) | AC-719–724 | ☑ #1158 (train #1159) |
| CORE-N45 | 01 | e2e `core-n32` รอ cache นาน | — | ✕ ใน #1158 (session หลักตัดสิน (ง) — เวลารอจริง ≤ ~65 วิ) |
| FS-N8 | 03 | PDP "เหลือ N ชิ้น" ใช้ `flashRemainingText` + ตัวนับนิ่งหลัง poll (กฎ 59) | AC-712–713 | ☑ #1153 (train #1159) |
| FS-N7 | 03 | PDP ใส่ `?v_id=` ด้วย History API — root cause flaky fs-33 375px (กฎ 60) | AC-714–715 | ☑ #1154 (train #1159) |
| GB-N27 | 04 | `/g/` รู้ว่าแคมเปญจบจาก `campaign.live` (กฎ 81) | AC-672–674 | ☑ #1132 (train #1142 → #1152) |
| GB-N28 | 04 | ซ่อนลิงก์แชร์เมื่อกลุ่มเข้าร่วมไม่ได้ (กฎ 82) | AC-675–676 | ☑ #1133 (train #1142 → #1152) |
| GB-N29 | 04 | ข้อความเข้าร่วมไม่ได้ไม่ซ้ำกับ error ของ join (กฎ 83) | AC-677–678 | ☑ #1134 (train #1142 → #1152) |
| GB-N34 | 04 | หน้ารายการกลุ่มไม่อ่าน membership ตอนไม่ login (กฎ 84) | AC-679 | ☑ #1135 (train #1142 → #1152) |
| GB-N33 | 04 | สร้างทีมโดยไม่ login แล้วกลับหน้าที่กด (กฎ 85) | AC-691–692 | ☑ #1140 (train #1145 → #1152) |
| GB-N39 | 04 | `/g/` แคมเปญไม่ live แสดงแค่สินค้า + "แคมเปญนี้สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า (กฎ 89) | AC-693–694 | ☑ #1144 (train #1152) |
| GB-N30 | 04 | carousel หน้าแรกเคารพ `prefers-reduced-motion` (กฎ 86; iOS Safari จริง = งาน owner) | AC-698–699 | ☑ #1147 (train #1157) |
| GB-N31 | 04 | e2e แถวปัดหน้าแรกที่ 768 (กฎ 87) | AC-700 | ☑ #1148 (train #1157) |
| GB-N32 | 04 | แถบความคืบหน้าใช้ `Progress` ของ shadcn (กฎ 88) | AC-701–703 | ☑ #1149 (train #1157) |
| GB-N35 | 04 | test gap backend r75 + สถานะ membership แหล่งเดียว (กฎ 90) | AC-706–708 | ☑ #1150 (train #1157) |
| GB-N36 | 04 | ฟอร์มสร้างแคมเปญล้าง error ทั้งชุด + ถ้อยคำ "เกิน" (กฎ 91) | AC-709–711 | ☑ #1151 (train #1157) |
| GB-N37 | 04 | hygiene storefront r74/r75 (กฎ 92) | AC-716–717 | ☑ #1155 (train #1159) |
| GB-N40 | 04 | hygiene กลุ่มหลัง r77 — `/g/` ที่จบไม่อ่านลูกค้า, Progress reduced-motion, test ที่จับบั๊กจริง (กฎ 93) | AC-725–729 | ☑ #1160 (train #1162) |
| SFUI-N19 | 09 | footer ตัดบรรทัดชื่อ collection ยาว (กฎ 132) | AC-687 | ☑ #1136 (train #1145 → #1152) |
| SFUI-N20 | 09 | focus เข้า AlertDialog ยกเลิกเชื่อม LINE + คืนปุ่มเปิด (กฎ 133) | AC-688 | ☑ #1137 (train #1145 → #1152) |
| SFUI-N18 | 09 | ปุ่ม `isLoading` ไม่กว้างขึ้นแบบ animate (wrapper — กฎ 134) | AC-695–697 | ☑ #1143 (train #1152) |
| SFUI-N21 | 09 | hygiene หน้าร้านหลัง r77 — focus หลังยกเลิกเชื่อม LINE, ปุ่มใช้ wrapper, root cause flaky pay-27 (j), e2e gallery ตาม variant (กฎ 135) | AC-730–734 | ☑ #1161 (train #1162) |

- **ผลจริง**: stack CORE-N39 #1128 → CORE-N47 #1129 → CORE-N40 #1138 (merge #1138 = ทั้งชุด, `878cc136`) →
  train รวม #1152 (`b1125fb3`) = train หน้ากลุ่ม #1142 (GB-N27/N28/N29/N34) + train หน้าร้าน #1145 (SFUI-N19, SFUI-N20, CORE-N46, GB-N33) + train แอดมิน #1146 (CORE-N44, CORE-N43, CORE-N41) + GB-N39 #1144 + SFUI-N18 #1143 →
  train #1157 (`60e9f26a` — GB-N30 #1147 → GB-N31 #1148, GB-N32 #1149, GB-N35 #1150, GB-N36 #1151) →
  train #1159 (`6f7547be` — stack FS-N8 #1153 → FS-N7 #1154 → GB-N37 #1155 → CORE-N42 #1156 + CORE-N48 #1158; CI รอบแรกล้ม `gb-n27:86` เพราะ `toHaveURL` ลงท้าย `$` หลัง FS-N7 ใส่ `?v_id` → แก้ใน train) →
  train #1162 (`eaf7201d` — GB-N40 #1160 → SFUI-N21 #1161) · ปิด 2026-12-26 · flaky ระหว่างรอบ: `pay-27-promptpay-amount-changed.spec.ts:400` (j) ใน CI #1152 → root cause Stripe 429 `lock_timeout` แก้ใน SFUI-N21 (กฎ 135g)
- **คำตัดสิน owner รอบนี้**: Q-CORE-N38 "ก แล้วค่อย ข" (CORE-N38 นับโค้ด active → CORE-N39 dry run) · Q-CORE-N40 ยอมรับพฤติกรรม Medusa + runbook (ไม่มีกฎ/ADR ใหม่) ·
  Q-CORE-N41 ข ไม่ให้โค้ดที่ผูก context ของตะกร้าเป็นโค้ดสาธารณะ (พิมพ์เอง/ลิงก์ `/promo/<code>` ยังใช้ได้) · Q-GB-N39 `/g/` แคมเปญไม่ live แสดงแค่สินค้า + "สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า (sold_out ที่ยัง live คงเดิม)
  · **session หลักตัดสิน**: CORE-N39 dry run **ทุกครั้งที่มีโค้ด manual active** ไม่ดูว่ามีแฟลชหรือไม่ (กฎ 221b — ADR-009 เรื่องที่ 2 ข้อ 2) · CORE-N45 ✕ (ง) ยอมรับเวลารอ cache ≤ ~65 วิ ·
  ถ้อยคำ `context_specific` อธิบายตัว allow-list (review #1158)
- **release note** (สะสมเข้า release ถัดไป):
  - (a) CORE-N41/CORE-N48: โค้ดที่เปิด "แสดงในรายการโค้ดของร้าน" (`metadata.storefront_public`) อยู่แล้วและมี rule นอก allow-list (เงื่อนไขอื่นนอกจากสินค้า/ยอดสั่งซื้อ/วิธีจัดส่ง เช่น
    region, ประเทศ, ที่อยู่, sales channel) หรือสกุลเงินที่ไม่ตรงกับ region (รวมสกุลเงินตัวพิมพ์ใหญ่ เช่น `"THB"`) จะ**หายจากรายการโค้ดสาธารณะ**, สวิตช์ใน admin ขึ้น hint `context_specific`
    และแก้ผ่าน `POST /admin/promotions/:id` (รวม `rules/batch` ที่เพิ่ม rule แบบนั้น) ไม่ได้ (400) จนกว่าจะปิดธง — ลูกค้ายังพิมพ์โค้ดเองหรือใช้ลิงก์ `/promo/<code>` ได้ตามเดิม
  - (b) CORE-N40: ซ่อนสินค้าจากหน้าร้านด้วย status **Draft** ไม่ใช่ถอดออกจาก sales channel (ร้านมี sales channel เดียว — Medusa ไม่กรองรายการ) — runbook `docs/ops/production.md` หัวข้อ "ซ่อนสินค้าจากหน้าร้าน (CORE-N40)"
  - (c) GB-N39: หน้า `/g/<token>` ของแคมเปญที่ไม่ live (admin ปิดหรือหมดเวลา) แสดงแค่สินค้า + "แคมเปญนี้สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า (ไม่มีนับถอยหลัง/ความคืบหน้า/ฟอร์มเข้าร่วม/ลิงก์แชร์)
- ไม่มี migration/migration script ใหม่ · dependency ใหม่: ไม่มี (GB-N32 เพิ่ม `src/components/ui/progress.tsx` ผ่าน shadcn CLI ใช้ `radix-ui` เดิม)
- **backlog หลัง r77** (ตั้งเป็นแถว ☐ ในหัวข้อ "Follow-up หลัง r77" ของ spec — owner สั่งเมื่อพร้อม):
  - (spec 03) ☑ FS-N9 ลบ `useCardFlashReady()` ที่ไม่มีผู้ใช้แล้ว (review #1160/#1161)
  - (spec 04) ☑ GB-N41 ป้าย "ซื้อกลุ่มแบบทีม/กลุ่มเปิด" บน `/g/` ไม่มี testid → ใส่ testid + test ว่าหน้าสิ้นสุดไม่มีป้าย (review #1144)
  - (spec 09) ✕ SFUI-N22 (owner "ยอมรับ" — ไม่ทดสอบ) ทดสอบ `line-link-success` (`role="alert"` + focus) กับ VoiceOver/NVDA จริง — อาจอ่านซ้ำ (review #1161)
  - (spec 02) ☑ EV-N4 e2e เปลี่ยน option แล้ว partner block ของ e-voucher เปลี่ยนตาม (review #1154)
  - งาน owner (ไม่ใช่ task builder): smoke test ปัด carousel หน้าแรกบน iOS Safari จริง (spec 04 กฎ 86d) — หัวข้อ "รอบ 60–62 — งาน owner"
- **follow-up หลัง r77 (r78) — ปิด 2026-12-26** (owner สั่ง "ทำ follow-up ชุดใหม่ ต่อเลย"): ☑ FS-N9 #1164 (กฎ 03-61, AC-735) · ☑ GB-N41 #1165 (กฎ 04-94, AC-736–737) · ☑ EV-N4 #1166 (กฎ 02-47, AC-738 — ไม่พบบั๊ก partner block ตาม `v_id`) · ✕ SFUI-N22 (owner "ยอมรับ") · ผ่าน train r78 · evidence `docs/evidence/r78/{FS-N9,GB-N41,EV-N4}/` · AC-739–742 ไม่ได้ใช้
  - **backlog หลัง r78** (แถว ☐ ในหัวข้อ "Follow-up หลัง r78" ของ spec): (spec 02) ☑ EV-N5 hygiene e2e ev-n4 ลบ partner/pool ใน `afterAll` (review #1166 — กฎ 48, AC-743) · (spec 09) ☑ SFUI-N23 ปุ่ม option บน PDP เรียงแบบ string (qa #1166 — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข": ตาม `rank` ก่อน; ค่าที่ไม่มี rank เรียงตัวเลขเฉพาะเมื่อทุกค่าขึ้นต้นด้วยตัวเลข ไม่งั้นคงลำดับที่ API คืน — กฎ 136, AC-744–747) · (spec 09) ☑ SFUI-N24 ปุ่ม option ค่าไทยยาวเท่ากันได้ id radio ซ้ำ กด "ฟ้า" ได้ "แดง" (qa #1169 D2 — id จาก `useId` + ลำดับ; กฎ 137, AC-748–750)
- **follow-up หลัง r78 (r79) — ปิด 2026-12-27** (owner สั่ง "ทำ follow-up ต่อ"): ☑ EV-N5 #1168 · ☑ SFUI-N23 #1169 · ☑ SFUI-N24 #1170 (บั๊กจริงเดิม — qa พบระหว่างตรวจ SFUI-N23) · ผ่าน train r79 · evidence `docs/evidence/r79/{SFUI-N23,SFUI-N24}/` + `EV-N5-tests.txt`
  - **หมายเหตุ release ถัดไป (r79)**: ปุ่มค่า option บน PDP/ฟอร์ม `/g/` เรียงตาม `rank` ที่แอดมินลากใน Settings > Product Options; ค่าตัวเลขที่ไม่มี rank เรียงตามเลข; ค่าข้อความที่ไม่มี rank ตามลำดับที่ Medusa คืน (ตัวอักษร — เช่น L, M, S) → แอดมินตั้ง rank ถ้าต้องการลำดับไซซ์
  - **backlog หลัง r79** (แถว ☐ ในหัวข้อ "Follow-up หลัง r79" ของ spec — owner สั่งเมื่อพร้อม): (spec 02) ✕ EV-N6 hygiene e2e ev-7e ลบ partner/pool (ลบไม่ได้ตามกฎ 36a — ปิดโดยไม่แก้) · (spec 09) ☑ SFUI-N25 ตัวกรอง option บน `/store` เรียงค่าตัวเลขตามเลข (owner 2026-12-27 "เรียงตัวเลขอย่างเดียว" — กฎ 139; ไม่แก้ index ไม่ต้อง reindex) · (spec 09) ☑ SFUI-N26 hygiene: ทศนิยม, `toBeChecked`, ranks ใน seed
- **follow-up หลัง r79 (r80) — ปิด 2026-12-27** (owner สั่ง "ทำ follow-up ต่อ"): ☑ SFUI-N25 #1172 (owner "เรียงตัวเลขอย่างเดียว") · ☑ SFUI-N26 #1173 · ✕ EV-N6 · ผ่าน train r80 · evidence `docs/evidence/r80/{SFUI-N25,SFUI-N26}/` · AC-751 ไม่ได้ใช้ · ไม่มี follow-up ใหม่
  - **หมายเหตุ release ถัดไป (r80)**: ตัวกรองตัวเลือกบน `/store` เรียงค่าตัวเลขตามเลข (ข้อความยังตามตัวอักษร); ค่าทศนิยม/เลขไทยเรียงตามค่าจริง ("1,000" ยังอ่านเป็น 1); seed ตั้งลำดับไซซ์ S/M/L เฉพาะร้านที่ seed ใหม่ — ร้านที่ seed ไว้แล้วให้แอดมินตั้ง rank ที่ Settings > Product Options

## Backlog follow-up หลัง v0.4.0 (ยังไม่มี task/AC — owner สั่งเมื่อพร้อม)

ที่มาอยู่ใน history หัวข้อ "รอบ 44–51"/"รอบ 52–53"/"รอบ 54"/"รอบ 55"/"รอบ 56"/"รอบ 57"/"รอบ 58"/"รอบ 59"/"รอบ 60"/"รอบ 61"/"รอบ 62" และ
`docs/evidence/{r51,r52,r54,r55,r56,storefront-forms-r57,r58,r59,line-login,flash-sale,affiliate,core,payments,group-buying,medusa-upgrade}/<TASK>/` ·
บันทึกตอนปิดรอบ 51 (2026-11-30), รอบ 52–53, รอบ 54 (2026-12-01), รอบ 55, รอบ 56, รอบ 57 (2026-12-02), รอบ 58 (2026-12-08), รอบ 59 (2026-12-09),
รอบ 60 (2026-12-13), รอบ 61 (2026-12-14) และรอบ 62 (2026-12-15) ไม่มีโค้ดใน PR ปิดรอบ

**ผลคัด backlog r69 (2026-12-23, ตรวจบน develop `4d71fc02`)** — คัดหัวข้อ "ปิดรอบ 56"–"ปิดรอบ 62" + follow-up หลัง r68; ข้ออื่นยังค้างตามเดิม:
- → task r69: ปุ่ม disabled ระหว่างทำงานแล้ว focus หลุด (qa #1030, review #1034) → **SFUI-N13** (Q-R69-1 = ข) · `group-join.tsx` ไม่มี `data-action-form` (ปิดรอบ 58) +
  `7rem` ซ้ำ `globals.css`/`scroll-mt-28` (ปิดรอบ 58/59) → **SFUI-N14** · `LEGACY_SPINNER_PENDING` ว่าง + comment ล้าสมัย (ปิดรอบ 57 review #757 N3 ยกเว้น `affiliate-portal.spec.ts:273`) → **SFUI-N15** ·
  cast `unknown` ใน `core-n13-cart-address.unit.spec.ts:12` (nit #1029) + `createPromotion` local 3 ไฟล์ (ปิดรอบ 58 CORE-117) → **CORE-N15**
- ✕ ปิด — แก้แล้ว: (ปิดรอบ 56 review #727) catch ตอน redirect ยัง `setAddError` (`product-actions/index.tsx:216` เช็ก `isRedirectError` แล้ว — ข้อ import path ภายในของ Next ยังค้าง) ·
  (ปิดรอบ 59 review #798) tick หลัง await ของพร้อมเพย์ (PAY-N2) · (ปิดรอบ 56 review #715) `finish()`/`expire()` หลัง `sessionLost` (PAY-N2)
- ✕ ปิด — ยอมรับ/ตั้งใจ: (ปิดรอบ 62 review #839) `.catch` กลืน throw แบบ sync จาก `cardFlashPrices` (`store-hits/index.tsx:181` — ตามกฎข้อ 54b/54d spec 03) ·
  e2e FS-N2 `flashActions.size toBe(2)` (`fs-n2-store-action-error.spec.ts:161` — ตรงตัวโดยตั้งใจ จับจำนวน action ที่เปลี่ยน; ไม่ flaky ใน CI r63–r68) ·
  (ปิดรอบ 62 review #836/#838) AC-367 (2) ไม่จับ mutation / ถ้อยคำ PR body — บันทึกเพื่อทราบ ไม่มีงาน · (ปิดรอบ 61 qa #829 O-2) ราคา flash ค้างถึงชุด hit ใหม่ (กฎ 53 spec 03; checkout คิดที่ backend)
- คงค้าง (ไม่ตั้งรอบนี้): **focus หลังลบสำเร็จ** — การ์ดที่อยู่/แถวใน `/cart`/cart dropdown ถูกถอดพร้อมปุ่ม → focus ไป `body` (Q-R69-2 = ก owner 2026-12-23 ยังไม่ทำ;
  ถ้าทำ: focus ไปปุ่มลบของการ์ด/แถวถัดไป ไม่มีแล้ว → หัวข้อของส่วนนั้น — spec 09 "Open questions (r69)") · ข้อ LINE/affiliate ของ "ปิดรอบ 60–62" (log `otp_confirm_recover_failed`, OTP พร้อมกัน, กลุ่ม C, `getAffiliateAuthHeaders`) → หลัง smoke test LINE ·
  ข้อที่ต้องตัดสินเชิง UX/ธุรกิจ (ตะกร้าสองแท็บ ปิดรอบ 59, `?notice=cart_added`, double-click chip ลบ 2 ตัว, login รหัสผิดคงค่า, trim ชื่อ/เบอร์) · `CARD_PAID` ไม่รวม `processing`
  (`payment-button/index.tsx:223` — ร้านเปิดแค่บัตร + พร้อมเพย์ที่มี component ของตัวเอง; ทำเมื่อเพิ่มวิธีจ่าย async) · `billing_copy` ติดไปใน order (marker ตั้งใจของ EV-30 — ล้างตอน complete ต้องมีกฎใหม่) ·
  flaky เก่า (`group-buy-join:207`, `sfui-24c:140`, pay-27, `payments-promptpay-already-paid`) — ไม่พบใน CI r65–r68 (flaky 0) เฝ้าดูต่อ

**ผลคัด backlog r65 (2026-12-22, ตรวจบน develop `f353ac08`)** — ข้ออื่นในหัวข้อด้านล่างที่ไม่ถูกระบุที่นี่ยังค้างตามเดิม:
- → task r65: route Playwright ค้าง (`promptpay-race.ts`, `search-mock.ts`, `mockPlaceOrder`, pay-11 disposed) + `ok()` ของ `support/group-buy.ts` + guard 30d4 ครอบแค่ `PAY19_CHAIN` → **OPS-N3** ·
  PAY-38a2 preview นับซ้ำ/ลำดับ lock (review #796) → **PAY-N1** · PromptPay `finish()` หลัง 401 / `expire()` หลัง `sessionLost` (review #715) + tick หลัง await (review #798) → **PAY-N2** ·
  `?page=` > `MAX_SAFE_INTEGER` (#781) → **CORE-N1** · "ชำระเงินแบบแมน / นวล" ที่ 390 (CORE-107) → **CORE-N2** · scrollY ค้างหลังสมัครที่ 375 (qa #785) → **CORE-N3** ·
  spinner อ่านซ้ำ/`motion-reduce` (qa #736), `aria-label` `DeleteButton`, `autoComplete` city (`locality` ไม่ใช่ token) → **SFUI-N1** ·
  `common/icons/{eye,eye-off}`, keyframe เก่า, `pp_stripe-ideal/bancontact` (review #640) → **SFUI-N2** ·
  401 จาก `initiatePaymentSession`/`updateLineItem` ไม่มีลิงก์ login (qa #793 — "ปิดรอบ 59") → **CORE-N4** (Q-R65-1 = ข)
- ✕ ปิด — แก้แล้ว/ไม่เกี่ยวแล้ว: flaky `continueToReview` `scrollIntoViewIfNeeded: Element is not attached` (pay-19/26/27 — `waitUntilHittable` scroll ในรอบ retry, train #789) ·
  `selection.0.quantity` ไม่มี `aria-describedby` (มีแล้ว — `group-join.test.tsx:200`) · `email-input` ค้าง `aria-invalid` (`reValidateMode: "onChange"` กฎ 100b) ·
  ป้าย 10px บน PDP จาก `input:not(:placeholder-shown) ~ label` (rule ไม่มีแล้ว) · comment `ops-alert.ts` 2.22.1 + `ops-alert-retry` ครั้งที่ 3 (แก้ใน OPS-47) ·
  affiliate `scope` merge ทีละ key / `{ all: false, product_ids: [] }` (AF-N4/AF-N5) · U+200B ในที่อยู่ (CORE-63) · `cart-button` force-cache (CORE-97/113)
- ✕ ปิด — ยังจริงแต่ไม่คุ้ม/ยอมรับ: testid `billing-postcal-code-input` สะกดผิด (ผู้ใช้ไม่เห็น; 9 ไฟล์ + baseline) · `OptionsPicker` ไม่มีผู้ render (spec 01 กฎ 149 อ้าง — คงไว้) ·
  `percentage_diff` NaN เมื่อ `reference` = 0 (ไม่ render เพราะ `hasReducedPrice` false) · banner "แฟลชเซล ราคาพิเศษ…" ใน `flash-sale/index.tsx:286` (ข้อความต่างจาก constant โดยตั้งใจ) ·
  body ใน expect ของ `e2e/*.spec.ts` ~85 จุด (ข้อมูลสุ่ม; artifact ผ่าน scanner SEC-2b) · `?page=` ของ categories/collections (พฤติกรรม starter — grid ว่าง ไม่ 500) ·
  ~~ป้าย `flash-card-sold-out` ล้น ~4px ที่ 320 (ไม่ทับ ไม่ scroll แนวนอน)~~ → ✕ ป้ายถูกเอาออกใน r74 FS-N4
- ทำบน `feature/xendit-payout` (ไม่ตั้งบน develop): `affiliate-tracking.spec.ts:144,146` wrap `api.post` (helper http-error) · nit portal payouts XP-N33 (qa N2–N4, AC-440 หลาย worker) ·
  spec 12 กฎ 35 วงเล็บ notice · ADM-49 (focus หลัง Mark as paid — หน้า payouts ของ admin) รอหลัง feature merge

**ปิด r66 (CI #994–#1003)** → ทั้งสองข้อเป็น task r67:
- flaky CI (retry ผ่าน, PR ไม่แตะ): `e2e/sfui-25a-manual-findings.spec.ts:57` AC-79 (CI #1002 — ซ้ำรอบ 51/56) → **SFUI-N6** ·
  `e2e/sfui-mobile-390.spec.ts:52` รอ `networkidle` บนหน้า checkout (น่าจะสาเหตุเดียวกับ CORE-N8 — request ของ Stripe.js; ทางแก้แบบ #1003) → **SFUI-N5**

**ปิดรอบ 62 (review/qa #836–#839 — ยังไม่มี task, owner ตัดสิน)** — qa ไม่พบ defect ทั้ง 3 task ที่มี UI; ข้อที่แก้ใน PR ปิดรอบ (review #835 nit 1 → Out of scope spec 11) ไม่ลงที่นี่:
- storefront / log
  - (review #838 — LINE-N10) log `otp_confirm_recover_failed` ขึ้นทุกครั้งที่กรอก OTP ผิดจริง (ชื่อชวนเข้าใจผิดในกรณีปกติ — เหมือนฝั่งร้าน LINE-N8) ·
    `await import("./line-signup")` ย้ายเข้าในเงื่อนไข `otp_confirm && 401`
  - (review #839 — FS-N2) `.catch` กลืน bug ที่ throw แบบ sync จาก `cardFlashPrices` แบบเงียบ (ตามกฎข้อ 54b/54d)
- test / evidence hygiene
  - (review #839) e2e FS-N2 `flashActions.size toBe(2)` ตรงตัว → `toBeGreaterThanOrEqual(2)` ถ้าต้องการทน
  - (review #836 — LINE-N9) เคส "settle ครั้งเดียว" ของ AC-367 (2) (`line-signup-guard.unit.spec.ts:125-146`) ผ่านเสมอโดยโครงสร้าง — ไม่จับ mutation (เพื่อทราบ)
  - (review #838) PR body อ้างว่า e2e AC-369 ล้มที่ (b) บน develop — จริงล้มที่ (a) ก่อน; 25b พิสูจน์ด้วย unit AC-368 (5)
- ข้อสังเกต qa #838 (ตามกฎ 25c — ไม่ใช่ defect): ยืนยัน OTP แล้วกลับมากรอกรหัสผิดยังไปขั้นชื่อได้

**ปิดรอบ 61 (review/qa/CI #825–#831 — ยังไม่มี task, owner ตัดสิน; ข้อที่ขีดฆ่าย้ายเข้ารอบ 62 — owner 2026-12-15)** — ข้อที่ลูกค้าเห็น (ตัวหนา) ขึ้นก่อน; ข้อที่แก้ใน PR ปิดรอบ (evidence LINE-N4/N5,
ถ้อยคำบทเรียน fixture `step` ตามกฎ 32e spec 07) ไม่ลงที่นี่:
- ลูกค้าเห็น
  - ~~**portal ทางเดียวกับ LINE-N8: `affiliate/line/complete` ยืนยัน OTP แล้วสมัคร affiliate ล้ม → กดยืนยันซ้ำยังไม่กู้ต่อ**~~ → รอบ 62 LINE-N10
  - ~~**(qa #830) ฟอร์ม `line/complete` ที่ 1280px เยื้องขวา (layout เดิม)**~~ → รอบ 62 LINE-N11 (portal ไม่เยื้อง)
  - **(review #830) กดยืนยัน OTP พร้อมกันสองครั้ง → ครั้งที่สองได้ `LINE_SIGNUP_RETRY_MESSAGE` (ข้อมูลถูก — lock ของ LINE-N5 กันซ้ำ)**
  - **(qa #829 O-2) campaign หมดอายุระหว่างอยู่ `/store` → ราคา flash ที่คงไว้ค้างจนชุด hit ใหม่มา (ตามกฎ 53 spec 03; checkout คิดราคาที่ backend)**
- follow-up ที่ตั้ง id แล้ว (ยังไม่มี AC — owner สั่งเมื่อพร้อม)
  - ~~**LINE-N9** (review #831) unit ของ middleware lock สมัคร customer~~ → รอบ 62 LINE-N9
  - ~~**FS-N2** (qa #829 O-1) server action flash ล้มระหว่างค้นใหม่ใน `/store` → `pageerror "Failed to fetch"`~~ → รอบ 62 FS-N2
- กลุ่ม C (รอบถัดไป — ต่อจาก "ปิดรอบ 60"): ย้าย helper line-email (`lock-busy`, schema) ไปที่กลาง + `mapLockFailure` ซ้ำ (`api/line-link.ts:32` — #827) ·
  integration `AFFILIATE_EMAIL_EXISTS` · รวม decode JWT ที่ซ้ำ: `actorIdFromToken` (`lib/data/line-auth.ts:219-227`) กับ `lineIdentityFromToken` (`line-signup.ts:17-28`) (#830)
- backend / concurrency
  - (review #827) Redis ล่มตอน `/affiliate/register` ได้ 500 (เหมือน link/unlink) · (review #831) error อื่นของ lock สมัคร customer ได้ 500 (ตาม spec)
  - (review #826) AC-361 (3) ไม่จับการถอด lock (Auth module merge `user_metadata` เอง) — อย่านับเป็นหลักฐานกฎ 4a ส่วน lock
- storefront / test hygiene
  - ~~(review #829) ราคาที่คงไว้ (`kept`) ข้ามการเปลี่ยน `regionId`~~ → ✕ คงไว้ (planner รอบ 62: เปลี่ยนประเทศ = segment `[countryCode]` ใหม่ → remount; spec 03 รอบ 62)
  - ~~(re-review #829) warning `react-hooks/exhaustive-deps` ที่ `store-hits/index.tsx:184`~~ → รอบ 62 FS-N2 · warning `react-hooks/refs` เดิมใน `StoreHits` (คงไว้ — เปลี่ยนกลไก skeleton CORE-15)
  - ~~(review #830) คอมเมนต์ `line-login-messages.ts:64`, `line-auth.test.ts:367` อ้าง `LINE_EMAIL_NOT_ALLOWED`~~ → แก้แล้วบน develop (`0fc0b9dc`) · กฎ 24a `establishCustomerSession` throw ไม่มี unit
  - (review #828) `getAffiliateAuthHeaders` try/catch รอบ `cookies()` อาจกลืน error ตอน prerender (`cookies.ts:23-29`) → `unstable_rethrow` ถ้าเกิด · test ESLint ใน Vitest ~2 วิ
  - (review #826) ชื่อ test `line-auth.spec.ts:133` "token 200 ทุกตัว" → "ทุก token ที่ได้ 200 มี auth_identity_id เดียวกัน" · (review #827) `let busy/elapsed` ไม่มีค่าเริ่มต้น
  - (review #825) unit (2) ไม่ตรวจแนบ "(ไม่มีภาพ)" เมื่อ body throw + ถ่ายไม่ได้พร้อมกัน (`ops-n1-step-fixture.unit.spec.ts:72`) · call log ของ Playwright ใน attachment อาจมี URL หน้า (`fixtures.ts:48`)

**ปิดรอบ 60 (review/qa/CI #805–#821 — ยังไม่มี task, owner ตัดสิน; ข้อที่ขีดฆ่าย้ายเข้ารอบ 61 — owner 2026-12-14)** — ข้อที่แก้แล้วในรอบ (lock/compensation → LINE-N1, flaky line-6c + create ชน → LINE-N2,
อายุ pending → LINE-N3, ถ้อยคำ spec 11/ADR-048 → PR ปิดรอบ) ไม่ลงที่นี่:
- ต้องยืนยันกับ LINE จริง (smoke test LINE-11): Add friend option และ `liff.getFriendship` บน browser ภายนอก
- ลูกค้าเห็น
  - **(qa #817) สมัครด้วย LINE เปิดสองแท็บพร้อมกัน แท็บที่สองได้ `line_error=failed` (ข้อมูลถูก ไม่มีบัญชีซ้ำ)** — owner 2026-12-14 Q-R61-2 = ไม่แก้ (คงใน backlog)
  - ~~**ยืนยัน OTP แล้วสร้าง customer ล้ม 5xx → กดยืนยันซ้ำได้ `LINE_EMAIL_NOT_ALLOWED` (ข้อความแก้แล้ว; ทางกู้ = ล็อกอิน LINE ใหม่)**~~ → รอบ 61 LINE-N8 (ร้าน; portal ยังค้าง)
  - ~~(review #818) ชื่อแท็บหน้า LINE ตอน `intent=link` ยังเป็น "เข้าสู่ระบบด้วย LINE"~~ → รอบ 61 LINE-N7 · (qa #819 nit 1) ฟอร์มสมัครของ portal ไม่มีปุ่ม LINE (ใช้ปุ่มเดียวบนหน้า)
- backend / concurrency
  - ~~(review #816, #810 nit 3) `setAuthAppMetadataStep` ของ Medusa read-modify-write ไม่มี lock — สมัคร customer + affiliate พร้อมกันบน identity LINE เดียวอาจ lost update
    (ทดสอบแล้วไม่เกิด); `POST /store/customers` ไม่ถือ `auth-link:<identity>`~~ → รอบ 61 LINE-N5 (ADR-049)
  - ~~(review #814) `create-affiliate-account` ใช้ `setAuthAppMetadataStep` (compensation ลบ key ไม่ได้) — ปลอดภัยเพราะเป็น step สุดท้าย;
    เพิ่ม step ต่อท้าย → เปลี่ยนเป็น `setAuthAppMetadataKeyStep`~~ → รอบ 61 LINE-N4
  - (review #816/#819) อีเมลซ้ำกรณีกลับกัน (affiliate LINE อีเมล X แล้ว emailpass X สมัคร) ได้ 400 `invalid_data` ไม่มี code —
    prefix `AFFILIATE_EMAIL_EXISTS` ยังไม่มี integration ยืนยันข้อความจริง — **หลังรอบ 61 กลุ่ม B** (คู่กับย้าย helper line-email)
  - ~~(review #820) integration `POST /auth/<actor>/line` ยิงพร้อมกัน (มีแค่ unit)~~ → รอบ 61 LINE-N6 ·
    (review #820 nit) catch ตอน create identity จำกัดเฉพาะ `INVALID_DATA` · (review #805 nit) เช็ก `aud === channel_id` ซ้ำ
  - (review #816) ย้าย helper line-email (`lock-busy`, schema) จาก `api/store/customers/line-email/` ไปที่กลาง (มีผู้ใช้ 2 ที่แล้ว) — **หลังรอบ 61 กลุ่ม B** (LINE-N4/N5 เพิ่มผู้ใช้)
- ~~storefront hygiene (review #821): `authHeaders` ใน `affiliate-portal.ts` → `getAffiliateAuthHeaders` · `getLineLinkStatus` ใช้ wrapper เหมือน link/unlink ·
  คอมเมนต์ CORE-102 ใน `cookies.ts` ผิดที่ · `eslint-disable` ที่ไม่ใช้ใน `line-link/index.tsx`~~ → รอบ 61 LINE-N7
- ops: `check:go-live` มองไม่เห็น `NEXT_PUBLIC_LIFF_STUB` ที่ฝังใน image storefront (เขียนเตือนใน `production.md` แล้ว) ·
  `notification-local` (dev/test) พิมพ์ `to` (อีเมล) ลง log — ของ Medusa
- ~~e2e/CI hygiene: (LINE-N2) fixture `step` (`e2e/support/fixtures.ts`) ถ่าย screenshot ท้ายทุก step — step ที่จบด้วยการเปลี่ยนหน้าเสี่ยงค้าง (ต้นเหตุ flaky line-6c) → ทบทวน fixture~~ → รอบ 61 OPS-N1
- ~~flaky CI (retry ผ่าน, PR ไม่แตะ): `e2e/flash-sale-fs14.spec.ts:203` AC-20 375px ราคา flash ในกรอบการ์ด (CI #819 — ยังไม่แก้)~~ → รอบ 61 FS-N1

**ปิดรอบ 59 (review/qa/CI #779–#799 — ยังไม่มี task, owner ตัดสิน)** — ข้อที่ลูกค้าเห็น (ตัวหนา) ขึ้นก่อน; ข้อที่แก้แล้วในรอบ (open redirect → SEC-3,
cookie cart หลัง 401 → PAY-37, ESC ใน `SEC-3-tests.txt` → train #795, ถ้อยคำ AC-304/AC-320/กฎ 38c2/31a/ADR-047 → PR ปิดรอบ) ไม่ลงที่นี่:
- ลูกค้าเห็น
  - **(qa #793 — PAY-37) 401 จาก `initiatePaymentSession`/`updateLineItem` ไม่ redirect ไม่ล้าง JWT: ขึ้น "กรุณาเข้าสู่ระบบอีกครั้ง" ไม่มีลิงก์ login**
    **(ต่างจากเพิ่มลงตะกร้า/placeOrder)** · `add_variant` ที่ค้างไปลง cart ของบัญชีที่ login ใหม่ (ตาม CORE-104 — owner ตัดสินถ้าจะเปลี่ยน)
  - **(qa #779 D-1 — CORE-119) `/cart` 1024–1059: flash split ฿999,999.99 + error ปุ่มลบ ล้น 19–27px (`฿799,999.99 × 1` nowrap; develop ล้น 91px)**
  - **(qa #785 — SFUI-29) ที่ 375 หลังสมัครสำเร็จ scrollY ค้าง ~705 เห็นแต่ footer — PR ไม่แตะ ตรวจบน develop**
  - **(qa ตะกร้าผสม D1 บน `7a03a758` — owner 2026-12-08 เก็บ backlog) แท็บ A อยู่ review, แท็บ B ลบสินค้า → กด "ยืนยัน" ใน A ยังแสดงยอดเก่า**
    **+ "ชำระเงินด้วยบัตรไม่สำเร็จ" ทั้งที่ PI ถูก cancel (ไม่ตัดเงิน) ต้อง reload เอง** — ที่น่าสงสัย: `lib/util/place-order-outcome.ts:54`,
    `modules/checkout/components/payment-button/index.tsx:252-292`, `lib/util/digital-checkout.ts` (`reviewNeedsPaymentStep`) (qa #782 เห็นซ้ำ)
  - (qa/review #781 — CORE-120) `?page=` ค่ามหาศาล (offset > `MAX_SAFE_INTEGER`) → backend 400 → หน้า 500 ทั้ง vouchers/orders → clamp ก่อนเรียก API
  - (qa #788 O1/O2 — EV-29b) `checkout-button` ใน `/cart` ชี้ `step=payment` เมื่อมี method Digital ค้าง (redirect เพิ่ม 1 ครั้ง); shipping-options ล้ม → `/checkout` ไม่มี `step` ·
    (review #788) checkout summary ใช้ cart ของ page ไม่ใช่ current (D-1 เดิม CORE-35); shipping-options `[]` → pending
  - (qa #786 O-2/O-3/O-4 — PAY-36) race complete → "สินค้าหมด"; no-JS ไม่มี region cache → 500; `mobile-add-to-cart-error` ยังไม่ทดสอบ
- เงิน/concurrency (PAY-38)
  - (review #796 — PAY-38a2) ตรวจ cart ที่กำลัง complete: (1) preview นับ usage ซ้ำ/ชน unique → `invalid_data` → ตอบ `INSUFFICIENT_INVENTORY` (code ผิด แต่ fail-safe);
    (2) ลำดับ lock ของ preview (usage → config → reservation) สวนกับ `releaseCartReservations_` (reservation ก่อน) → deadlock โอกาสต่ำ; release ถูก abort
    → usage/`units_sold` รั่ว (ขายได้น้อยลง ไม่เสียเงิน) — **planner เสนอ**: ข้ามการตรวจ flash เมื่อ cart มีแถว `flash_sale_reservation` อยู่แล้ว
    (cart กำลัง complete — ทาง complete ตัดสินเอง) ปิดทั้ง (1)(2) โดยไม่แตะลำดับ lock เดิม + map `invalid_data` เฉพาะ error จาก `confirmVariantInventoryWorkflow`
  - (review #797 — PAY-38b1) `CARD_PAID` ของบัตรไม่รวม `processing` → วิธีจ่าย async ที่ `processing` + ผลตรวจ blocked ขึ้น "ยังไม่ได้ตัดเงิน" ผิด (ขัดกฎ 38d0) —
    **planner เสนอ**: เพิ่ม `processing` ในชุดทางจ่ายแล้ว (แบบ `keep-polling` ของพร้อมเพย์) + แก้กฎ 38d · `holdStockCheck` timeout ไม่บอกสาเหตุ · static AC-316 (4) ใช้ regex ไม่ใช่ AST
  - (review #798 — PAY-38c) unit ไม่จับ mutation (reset `recheckTick`, stale หลังอ่าน PI) · `promptpay-payment/index.tsx:468/488` อ่าน tick หลัง await
    (poll ช้า > 3 วิ ตรวจซ้ำได้) → จับค่าก่อน await · e2e (ข) hold เฉพาะ body `kind: blocked`
  - (qa/review #799 — PAY-38b2) e2e ยังไม่มีเคส backend ล่มตอนตรวจ/กดซ้ำ และ (จ) พร้อมเพย์จ่ายต่อได้หลัง reset notice (qa ยืนยันด้วยมือ) ·
    `createFlashProduct` ใช้ `Date.now()` handle ชนเมื่อหลาย worker · testid `manual-payment-error-message` ใช้กับบัตร/พร้อมเพย์ · comment `pressPay`
- storefront UI / ฟอร์ม
  - (review #784 — CORE-118) e2e เปิดตรงอ่าน scrollY ก่อน hydrate · ~~`7rem` ซ้ำ `globals.css:179` กับ `scroll-mt-28` → CSS variable เดียว~~ → r69 SFUI-N14 ·
    unit stub ใช้ role=status → testid
  - (review #782 — EV-30) order มี `shipping_address.metadata.billing_copy` ติดไป (เห็นใน admin JSON) · e2e `ev-30-confirm-shipping-address.spec.ts:155` ควร assert marker false หลังบันทึก
  - (review #783 — SFUI-30) core-63 เพิ่มเคส billing zero-width → "" · `sfui-26f` AC-266(2) assert `billing-phone-input-error` = 0 ·
    (qa #783) Store API `POST /store/customers/me/addresses` ยังรับที่อยู่ไม่มีเบอร์ (นอกคำตัดสิน Q-R57-C2)
  - (review #785 — SFUI-29) `abort: true` แทน `isMissing` · ตาราง task spec 09 เติม core-73 test · (qa #785) Medusa `/auth/customer/emailpass/register` รับรหัส 7 ตัว (นอก Q-R57-C1)
  - (review #779 — CORE-119) comment `core-115-remove-error-width.spec.ts:80` · AC-100 ไม่มี e2e ที่ 1024–1279
  - (review #793 — PAY-37) trace ไม่มีเวลา action login · comment `lib/data/session.ts` กว้างเกิน
- e2e/CI hygiene
  - (review #780 — EV-29a) guard static กฎ 30d4 ตรวจแค่ `PAY19_CHAIN` → ครอบ `e2e/support/*.ts` ทั้งหมด (ซ้ำข้อ guard ใน "ปิดรอบ 55") · `statusDetail` ซ้ำ (export จาก `medusa.ts`) ·
    `fillShippingAddress` ซ้ำกับ `checkoutToPayment` · `placeCapturedOrder` expect ไม่มีเงื่อนไข (กฎ 30d4 i) · `deliveryOptionIds` null ถ้ามี pickup
  - (review #791 — SEC-3) AC-312 assert pathname hop สุดท้ายขึ้นต้น `/th/`
  - (builder #798) route ของ `mockPlaceOrder` ค้าง fetch หลัง pay-11 (ข) จบ → error นอก test เมื่อรัน 4 workers → รวมใน task `page.unrouteAll({ behavior: "ignoreErrors" })`
    (ข้อ route ค้างใน "ปิดรอบ 56")
  - (qa #784) `core-102` timeout เมื่อรันหลาย worker ในเครื่อง (เดี่ยวผ่าน — เฝ้าดู)
- flaky CI (retry ผ่าน, PR ไม่แตะ — แจ้ง owner ตอน merge แล้ว)
  - `e2e/pay-19-promptpay-refunded-reload.spec.ts:118` AC-32 `scrollIntoViewIfNeeded: Element is not attached` (`support/stripe.ts:171` `continueToReview`) —
    train #787 ล้มทั้ง 2 attempt ใน shard 6, rerun failed jobs 1 ครั้ง; ซ้ำรอบ 57 (#745) → ควรตั้ง task
  - `e2e/pay-27-promptpay-amount-changed.spec.ts:240` (b) ใส่โค้ดแล้วลบติดกัน (#779; เคย `:300` #766)
  - `e2e/payments-promptpay-already-paid.spec.ts:69` Stripe 429 `lock_timeout` ใน `e2e/support/promptpay-race.ts:101` (#782)
  - train #789: `ev-29a` ล้มเพราะ SFUI-30 × helper `fillShippingAddress` ของ EV-29a (semantic conflict) + pay-26/27 ล้มที่ `waitUntilHittable` (scroll นอกรอบ retry) — แก้ใน train แล้ว (`50a386a3`)

**ปิดรอบ 58 (review/qa/CI #764–#773 — ยังไม่มี task, owner ตัดสิน)**:
- ชำระเงิน/cart (PAY-32/33/34)
  - ~~(PAY-32/33) ยังไม่มี cart แล้วเพิ่มสินค้าพร้อมกัน (2 แท็บ/ยิงซ้ำ) → สร้าง cart 2 ใบ ใบหนึ่งกำพร้า (race เดิม ไม่มี lock — qa #770 O-3 ทาง no-JS ด้วย)~~ → ✕ owner ไม่แก้ (Q-R59-1) ·
    `activateCart` ทับ cookie ข้ามแท็บ · nav ไม่อัปเดตข้ามแท็บ
  - ~~(PAY-34 #770) fallback `add-to-cart-error` บอก "สินค้าหมด" ทั้งที่ backend ล้ม · no-JS: `resolveVariantId` คืน 404 "ไม่พบสินค้า" เมื่อ backend ล่ม (qa O-1)~~ → รอบ 59 PAY-36 ·
    no-JS `/order/<id>/confirmed` ค้าง skeleton · test D-1 assert `>=400` ควรเป็นค่าตรง ·
    ~~หน้า `session_expired` ตั้ง `_medusa_cart_id` ใหม่ (qa #770 O-2)~~ → รอบ 59 PAY-37
  - (PAY-32 #767 review) ช่วงที่ `completed_at` ถูกตั้งก่อน authorize แล้วถูก compensation ถอนกลับ `getOrSetCart` สร้าง cart ใหม่ทับ cookie ได้ ·
    error 4xx ที่ไม่ใช่ 401/404 แต่เกิดซ้ำ → เพิ่มสินค้าไม่ได้จนกว่าจะ logout · (qa #767) ที่ 375px มีช่องว่างแนวตั้งเหนือ notice `cart-completed-notice`
- checkout ข้ามแท็บ (CORE-116/117)
  - (CORE-117 #773) `Addresses` mount ตอน cart digital-only แล้วกลายเป็น cart ที่ต้องจัดส่งโดยไม่ remount → `same_as_billing` = `undefined` (มีก่อน PR) ·
    กด back แสดง checkbox ค่าเก่า < 100ms ก่อน sync (ไม่ทับข้อมูล)
  - (CORE-116 #771) key ของ sync CORE-116 รวมที่อยู่จัดส่งกับอีเมลเป็น key เดียว (แยกได้ถ้าต้องการ sync ทีละส่วน)
- storefront UI
  - ~~(CORE-115 #764) ที่ 1024px ราคาหลักแสนล้น 5px (`small:max-w-48 medium:max-w-64`)~~ → รอบ 59 CORE-119 · ชื่อสินค้าคำยาวคำเดียวดันตาราง `/cart` ·
    ~~comment เก่าที่ `modules/cart/components/item/index.tsx:89`~~ → รอบ 59 CORE-119
  - (SFUI-27 #765) ค่า `7rem` ผูกกับ nav `h-16` (เปลี่ยนความสูง nav ต้องแก้คู่) · ยังไม่ทดสอบ Safari/Firefox · ~~`group-join.tsx` ไม่มี `data-action-form`~~ → r69 SFUI-N14 (+ `7rem` ตัวเดียว)
- test/evidence hygiene
  - (CORE-117 #773) e2e AC-299 (a) ยังไม่ assert ว่าบันทึกต่อจากแท็บ 1 แล้ว billing ใน cart ยังเป็นค่าของแท็บ 2 (qa ตรวจด้วยมือแล้วผ่าน) ·
    e2e (d) ใช้โค้ดส่วนลดเดียวกันกับ cart ที่สอง (พังถ้าเพิ่ม usage limit) ·
    ~~ย้าย `createPromotion` local ใน `core-40-discount-action-race`, `core-14g-action-stale-jwt`, `pay-28-cart-edit-paid-guard` ไปใช้ `e2e/support/promotion.ts`~~ → r69 CORE-N15
  - ~~(CORE-115 #764) ไฟล์ผล test `*-tests.txt` วางที่ `docs/evidence/r58/` (นอกโฟลเดอร์ task — ทุก task ของรอบ 58) ตัดสินว่าย้ายเข้า `<TASK>/` หรือคงไว้~~
    → คงไว้ (planner รอบ 59): `e2e/support/evidence-rules.ts:56-59` บังคับ `<TASK>-tests.txt` ที่ระดับ feature
- flaky (retry ผ่าน, PR ไม่แตะ)
  - CI #766: `e2e/pay-27-promptpay-amount-changed.spec.ts:300` (d)

**ปิดรอบ 57 (review/qa/CI #733–#757 — ยังไม่มี task, owner ตัดสิน)** — คำถาม owner 3 ข้อของรอบนี้อยู่ในหัวข้อ "คำถามที่รอ owner"; ข้อที่แก้แล้วในรอบ
(zero-width ดิบ, ฟอร์ม GET → 26n, open redirect #755, ลด bundle → 26m, `test.use` ของ 26h, ฟังก์ชันค้างใน `group-page.ts`) ไม่ลงที่นี่:
- security: ไม่มีค้างในรอบนี้ (ฟอร์ม GET → 26n, open redirect → #755) — ~~รหัสผ่านสมาชิกไม่มีความยาวขั้นต่ำเป็นคำถาม owner~~ → รอบ 59 SFUI-29
- a11y
  - ~~(qa #743) ที่ 375 focus ช่องที่ผิดแล้ว label โดน header sticky บัง~~ → รอบ 58 SFUI-27
  - (qa #736) ปุ่ม loading: screen reader อ่าน "กำลังโหลด กำลังดำเนินการ..." ซ้ำ + live region ซ้อน → `aria-hidden` ที่ spinner; spinner ไม่มี `motion-reduce:`
  - (review #741) `selection.0.quantity` ไม่มี `aria-describedby` → `group-units-limit` (กฎ 99) · ค่าเกิน 100 ขึ้น "จำนวนไม่ถูกต้อง" ไม่บอกช่วง
  - (qa #746) `email-input` ค้าง `aria-invalid` หลังแก้อีเมล · (SFUI-26a) focus ช่องแรกตามลำดับ `Controller` ไม่ใช่ลำดับ DOM — ตรวจว่ายังจริง
- UX ลูกค้า/admin
  - ~~(review #751 N2) checkout: เลิกติ๊ก `same_as_billing` แล้วช่อง billing แสดงค่าตอนเปิดหน้า~~ → รอบ 58 SFUI-28
  - (qa #746) login รหัสผิดแล้วช่องรหัสผ่านคงค่า (develop เดิมล้าง) · `register-login-link` ไม่มี JS ใช้ไม่ได้
  - (review #745) เบอร์ไม่ trim ใน schema (`.transform`); ชื่อไม่ trim หัวท้ายก่อนส่ง Medusa (เดิมก็เป็น)
  - (review #742) `discount-code` ใช้ `mt-[calc(...)]` ผูกกับค่าภายใน `Field`/`FieldLabel` ของ shadcn (e2e AC-267 จับได้ถ้าเปลี่ยน)
  - (review/qa #740 — AF-31) `SelectedProducts` `pageIndex` ไม่อัปเดตตามค่า clamp · แถวที่โหลดชื่อไม่เสร็จเซลล์ว่าง/ปุ่ม `Remove <id>` ชั่วครู่ ·
    backend merge `scope` ทีละ key (comment ใน `lib/affiliate-program-form.ts` ไม่ตรง) · API ยอมรับ `{ all: false, product_ids: [] }` 200 (กฎ 54a กำกวม — planner ตัดสิน)
- test/code hygiene
  - (review #757 N3 ยกเว้น `affiliate-portal.spec.ts:273` + `LEGACY_SPINNER_PENDING`) → **r69 SFUI-N15**
  - (review #757 N1) static `takesLabel` ใน `sfui-13-form-guard.unit.spec.ts` (AC-271 (d)) ไม่จับ `const { label } = props` เมื่อ type มาจากไฟล์อื่น — เพิ่มกรณี + self-check fixture
  - (review #757 N3) comment/ชื่อ test ล้าสมัย: `src/styles/globals.css:193`, `e2e/affiliate-portal.spec.ts:273`, `e2e/sfui-5a-common.spec.ts:24`,
    `e2e/sfui-11-form-field.spec.ts:101`, `e2e/sfui-8-floating-label.spec.ts:14`, `e2e/sfui-8-floating-label.unit.spec.ts:7`
  - (review #757) `LEGACY_SPINNER_PENDING` ใน `e2e/sfui-26-forms.unit.spec.ts` ว่างแล้ว → ลบกลไก (array + เงื่อนไข `legacyIcon`)
  - (review #746) helper อีเมล/ช่องบังคับซ้ำกันใน `src/lib/forms/{auth,affiliate}.ts` → รวมใน `src/lib/forms/`
  - (review #751 N3/N4) `isSameAsBilling` export เกิน · `JSON.stringify`/`parse` ใน effect ของ `shipping-address`
  - (review #749 N2/N3) test แรกของ 26e `fill("  ")` + คลิกซ้ำเกิน · `waitForTimeout(500)` ก่อนนับ action
  - (review #740) e2e AF-31 ขั้น (4) อาจผ่านด้วย query จากขั้น (2) (ล้าง `productQueries` ก่อน `openEdit`) · (qa #740) ภาพ 02 ถ่ายตอน drawer ยังไม่นิ่ง
  - (review #735) `chunk`/`PRODUCT_ID_BATCH` อยู่ใน `utils/portal.ts` แต่ workflow ใช้ด้วย — ย้ายเมื่อมีผู้ใช้ที่ 3
- flaky (retry ผ่าน, PR ไม่แตะ)
  - `e2e/pay-19-promptpay-refunded-reload.spec.ts:118` AC-32 `scrollIntoViewIfNeeded: Element is not attached` (#745) ·
    `e2e/pay-15-promptpay-go-to-cart.spec.ts:21` AC-28 409 `FLASH_SOLD_OUT` (#754) · `e2e/core-30-login-return.spec.ts:61` `group-create-team-button` (#746)
  - ในเครื่อง: `sfui-16` 16d AC-46 เมื่อ workers=2 (qa #736)

**ปิดรอบ 56 (review/qa/CI #708–#731 — ยังไม่มี task, owner ตัดสิน)** — ข้อที่ลูกค้าเห็น (ตัวหนา) ขึ้นก่อนในแต่ละกลุ่ม:
- ชำระเงิน/checkout
  - ~~(qa #716) webhook สร้าง order แต่ `placeOrder` ถูก abort → cookie cart ค้าง~~ → รอบ 58 PAY-32
  - ~~**(qa #715 N1 — ลูกค้าเห็น) desktop: scroll position ของขั้น review ติดไปหน้า login หลัง redirect 401 → notice `session_expired` ถูก sticky header บัง (`router.push` ของ CORE-103)**~~ → รอบ 59 CORE-118
  - (review #731 nit 2/3 — CORE-114) action ล้มหลัง remount → ลูกค้าเห็นแค่ `payment-session-pending-error` ตอน 10 วินาที (เกิดยาก); unit (2) ไม่ assert refresh 1 ครั้ง / ไม่มีเคส action ล้มแล้วล้างค่า
  - (review #715 nit 2 — PAY-29) PromptPay: `getPromptPayState` ที่ค้างก่อน 401 อาจ `finish()` → push ซ้ำไป `payment_received` (ไม่กระทบเงิน) — เช็ก `sessionLost.current` หลัง await
  - (review #717 nit 1/2/4 — CORE-112) `payment-choice.ts` ใช้ `useRef` ผ่าน context แทน factory · ไม่มี unit "renew ได้ error แล้ว radio กลับมาใช้ได้" · ค่าที่จำไว้ไม่เช็กกับ `availablePaymentMethods`
  - (review #715 nit 3 — PAY-29) timer QR `expire()` อาจทำงานหลัง `sessionLost` ก่อน navigation จบ
  - (review #713 nit 1/2 — PAY-31) ไม่มี unit ว่าปุ่มบัตร disabled ระหว่าง `confirmPayment` pending หลัง `failed=true` · e2e ใช้ `waitForTimeout(2_000)`
  - (review #716 nit 2 — PAY-30) export `ADDRESS_SAVE_FAILED` จาก `cart.ts` ให้ test import แทนพิมพ์ซ้ำ
- storefront UI
  - ~~(qa #716, CORE-105) `/cart` ที่ 1280: `cart-item-remove-error` ดันคอลัมน์ราคาออกขอบ~~ → รอบ 58 CORE-115
  - ~~**(qa CORE-107 — ลูกค้าเห็น, มีก่อนรอบ 56; `docs/evidence/r56/CORE-107/REPORT.md`) ที่ 1024 กล่อง `edit-address-button` เลยขอบขวาของ `addresses-section` 16px**~~
    → ✕ owner ไม่แก้ (Q-R59-3 — ผลของ spec 09 กฎ 84 `-mr-4`)
  - (builder CORE-107) หน้า order ที่ 390 ส่วน "การชำระเงิน" ตัดคำไทยกลางคำ ("ชำระเงินแบบแมน / นวล")
  - ~~(qa #724 — CORE-108) vouchers `?page=99` เกินหน้าสุดท้าย → "ยังไม่มีบัตรกำนัล" ควรปัดไปหน้าสุดท้ายแบบ orders (AC-167)~~ → รอบ 59 CORE-120 · double-click chip ลบ 2 ตัว (มีก่อนรอบ 56)
  - (review #727 nit — CORE-111) `product-actions/index.tsx:18` import `isRedirectError` จาก path ภายในของ Next (`next/dist/client/components/redirect-error`) — ตรวจตอน bump Next ·
    `getDefaultVariant` ซ้ำ (`:110`) · catch ตอน redirect ยัง `setAddError` (error แวบก่อนเปลี่ยนหน้า)
  - (review #723 nit — CORE-106) span `cart-shipping` ไม่มี `whitespace-nowrap`/`gap-x-2` · ไม่มี unit ระดับหน้า cart ที่ผสม digital + physical
  - (CORE-110) กรณี (ก) `listOrders` ล้ม ไม่มีลิงก์ "ดูทั้งหมด" (spec ระบุเฉพาะ (ข)) — ถ้าต้องการต้องแก้ spec ·
    (review #722 nit 1/2) test (ก) ไม่ assert ว่าไม่มี `overview-orders-view-all` · JSDoc `hasGroupOrders` อ้างแค่กฎข้อ 154a
  - (review #725 nit 2 — CORE-105) `min-w-0` บน `td` แทบไม่มีผล / ใช้ `wrap-anywhere` ของ Tailwind v4 ได้
  - (review #724 nit 1 — CORE-108) `PaginationLink` ของ vouchers เป็น `<a>` → โหลดใหม่ทั้งหน้า (ถ้าจะทำ client navigation ใช้รูปแบบของ `store/components/pagination`)
  - (review #714 nit 1 — CORE-113) unit เคส browser ตรวจแค่ว่าไม่มี "(n)" ไม่ได้ตรวจสถานะ error ของ nav (กฎข้อ 135/153c)
  - (review #708 nit 3 — CORE-99) static กฎข้อ 155 ตรวจแค่ `<button`/`<Button` — ยังไม่ครอบ component ที่ render `<button>` ข้างใน (`SubmitButton`, `*Trigger` ของ Radix, `Checkbox`) และลิงก์รูปแบบอื่น (`PaginationLink`)
- flash / group buy
  - ~~**(qa #729 — ลูกค้าเห็น) สินค้าที่อยู่ทั้ง flash และ group buy: การ์ด group buy หน้าแรกแสดงราคา group (฿900) ขณะที่การ์ด flash แสดง ฿800 — ไม่สอดคล้อง (นอกขอบเขต FS-44)**~~ → ✕ owner ไม่แก้ (Q-R59-2 — ราคาทั้งสองการ์ดถูกตามจริง)
  - ~~(review #711 nit 1 — CORE-109) ป้าย `flash-card-sold-out` (nowrap) ล้นการ์ด ~4px ที่ 320px~~ → ✕ ป้ายถูกเอาออกใน r74 FS-N4 (spec 03 กฎข้อ 56)
  - (review #719 nit 1/2/3 — FS-43) `listFlashCampaignProductIds` (404 → `null` / error → 0) และตัวกรอง `ends_at` ใน page ยังไม่มี vitest · `listActiveFlashCampaigns` ล้มชั่วคราว → แคมเปญที่ยัง active ขึ้น "สิ้นสุดแล้ว" + noindex
    (spec 03 กฎข้อ 50c ยอมรับไว้) · option `offset` ยังไม่มีผู้เรียก
  - (FS-43/44) ข้อความ banner default: FS-44 เพิ่ม `FLASH_CAMPAIGN_BANNER_DEFAULT` ("ราคาพิเศษช่วงเวลาจำกัด") แล้ว แต่ `flash-sale/index.tsx:286` ยังเป็น literal "แฟลชเซล ราคาพิเศษช่วงเวลาจำกัด" — ตัดสินว่ารวมเป็น constant เดียวหรือไม่
  - (review #721 nit 1/2, qa GB-34) ไม่มี unit กรณี GB-8 reject 401 (ยังไม่ login) → NOT_FOUND · ไม่มี e2e ของ draft order กลุ่มที่หมดเวลา/ปิดแล้ว (หน้า pay แสดงสถานะเอง) ·
    `generateMetadata` เรียก `retrieveOrder` ซ้ำกับ page
  - (qa FS-43) `?page=` ที่ไม่ถูกต้องได้ grid ว่างไม่มีข้อความ (พฤติกรรมเดิมของ starter)
- e2e/CI hygiene
  - route ของ Playwright ค้างหลัง test จบ: `e2e/support/promptpay-race.ts:182` ("Response has been disposed" เมื่อรันหลายไฟล์ — builder PAY-31; เคยบันทึก pay-11 รอบ 52–53) และ
    `e2e/support/search-mock.ts:28` `route.fetch` (builder CORE-110) → task เดียว: ถอด route ตอนจบ test (`page.unrouteAll({ behavior: "ignoreErrors" })`)
  - flaky CI #708 `e2e/sfui-25a-manual-findings.spec.ts:57` AC-79 (ซ้ำรอบ 51) · (builder CORE-108) AC-239 chip ล้ม 1 ครั้งในรอบแรก ทำซ้ำไม่ได้ (50+ รอบผ่าน) — เฝ้าดูใน CI ·
    (review #716 nit 1) e2e PAY-30 step เลือกจำนวนแข่งกับ webhook (แบบ AC-40) — คุมลำดับถ้า flaky ใน CI
  - (review #711 nit 2) e2e `core-109-flash-label-one-line` ซ้ำ setup กับ `fs-41-card-sold-out-muted` — รวมไฟล์ได้
  - (review #729 nit 1) `e2e/fs-44-flash-campaign-card.spec.ts` `afterAll` ปิดแคมเปญอย่างเดียว ไม่ลบสินค้า 8 ตัว (FS-43 ใช้ `deleteAllThenExpectOk`)
  - (review #720 nit 2/3) e2e `core-107-long-email.spec.ts` `order-email` `lines > 1` นับจำนวน rect (หลวม) · ไม่มี test โดเมนที่ยาวกว่าคอลัมน์
  - (qa #723 O-1) `core-106-shipping-pending.spec.ts` evidence 02/03 เป็นภาพทั้งหน้าที่มีอีเมลสังเคราะห์ → screenshot เฉพาะ element `cart-totals` (ลง docs เมื่อเปิด `E2E_SAVE_EVIDENCE=1`)

**ปิดรอบ 55 (review/qa/CI #698–#705 — ยังไม่มี task, owner ตัดสิน)**:
- storefront (CORE-96/97/98, PAY-22/25)
  - ~~(CORE-98) overview: GB-8 ล้ม + ไม่มี order → ใต้ "คำสั่งซื้อล่าสุด" ว่าง; `listOrders` ล้มแต่ GB-8 = 0 → ยังแสดง "ยังไม่มีคำสั่งซื้อ" (ปัญหาแบบกฎข้อ 154a อีกฝั่ง)~~ → รอบ 56 CORE-110
  - ~~(CORE-96) race: `RadioGroup` ขั้น payment ไม่ disable ระหว่าง `renewSession` รอผล → `renewedFrom` กลับมา; qa O-1: RSC refresh ช้า ≥ 12 วิ แล้วเลือก manual → radio เด้งเป็นบัตร~~ → รอบ 56 CORE-112;
    ~~O-2: สรุป "ข้อมูลติดต่อ" ที่ 1024 ตัดอีเมลยาวกลางคำ~~ → รอบ 56 CORE-107
  - ~~`placeOrder` ได้ `unauthorized` หลังอ่าน cart สำเร็จ → ไม่มี notice/ไม่ล้าง JWT (นอกกฎข้อ 25)~~ → รอบ 56 PAY-29
  - ~~(PAY-25) `stripe-error.ts` `validation_error` คืนข้อความบัตรก่อน fallback พร้อมเพย์; `promptpay-payment/index.tsx:366` ข้อความซ้ำ `PROMPTPAY_CONFIRM_FAILED`;
    qa: หน้าจ่าย order หลังบัตร decline ปุ่มบัตร disabled จนแก้เลขบัตร (ต่างจาก checkout)~~ → รอบ 56 PAY-31
  - (CORE-97 review #703 nit) `cart-dropdown` อ่านหลัง `CART_UPDATED_EVENT` ได้ `undefined` ป้ายคงจำนวนเดิม (ไม่มี unit); `load()` ไม่กัน promise ค้างหลัง logout; `cart.ts` cast → overload;
    comment ที่ `cart-dropdown/index.tsx:99` ยังเขียนแค่ "5xx/network" ไม่มี 401 (กฎข้อ 153c — review #706)
- e2e/CI (SEC-2b)
  - scanner ไม่ครอบรูป base64/UTF-16/อีเมลต่างตัวพิมพ์; `EVOUCHER_ENCRYPTION_KEY` ยังไม่อยู่ใน `--secret-env`
  - `ok()` ใน `e2e/support/group-buy.ts` ใส่ body ใน expect message ทุกครั้ง (นอก `PAY19_CHAIN` — ขัดบทเรียนใหม่ใน CLAUDE.md)
  - guard `PAY19_CHAIN` เขียนรายชื่อไฟล์มือ / ตรวจทีละบรรทัด / marker quote เดี่ยว; title ของ `test.step` ยังไม่มี guard (กฎข้อ 30d4)
  - (review #699 nit 6) `loginAdmin` (`support/admin.ts:108`) รอ response `/admin/users/me` ตัวแรก — ถ้า dashboard เลิกเรียก route นี้ test ค้างจน timeout
  - flaky `e2e/group-buy-join.spec.ts:207` (`pickStandard` เมื่อรัน 3 worker) · flaky CI #698 `e2e/sfui-24c-line-rows.spec.ts:140` (retry ผ่าน; PR ไม่แตะ — ซ้ำกับรอบ 54)

**ปิดรอบ 54 (review/qa #690–#694 — ยังไม่มี task, owner ตัดสิน)**:
- login/session (CORE-102/103/104)
  - (CORE-102 nit) `lib/data/cookies.ts:25` hard-code ชื่อ cookie; marker cookie `_medusa_session_check` ไม่ตั้ง `secure`
  - (CORE-102 qa O3) `getRequestOrigin` ใช้ `X-Forwarded-Host` เมื่อไม่ตั้ง `NEXT_PUBLIC_BASE_URL` (มีก่อน PR — prod บังคับตั้ง); (O4) หน้า `/<cc>/g/<token>` ใช้สถานะ login จาก cache — กด "เพิ่มที่อยู่" แล้วไม่มี `return_to` (`docs/evidence/core/CORE-102/REPORT.md`)
  - (CORE-103 O1) `return_to` ที่เข้ารหัสซ้อน (`%252F`) → 404; (O2) `return_to` ที่ query มี `%2F` ถูกปฏิเสธทั้งค่า → ไป `/<cc>/account` แทนหน้าเดิม
  - ~~PromptPay จ่ายแล้วแต่ session หมดอายุพอดี → ควรได้ `notice=payment_received` หลัง login~~ → รอบ 56 PAY-29
  - (CORE-104 review nit 2 / qa O-2) `URLSearchParams` เข้ารหัส query ใหม่ (`~` → `%7E`) — URL ความหมายเดิมแต่ไม่ตรงตัวระดับ byte
  - (CORE-104 review nit 3) ลิงก์ที่มี `?notice=cart_added` แสดง "เพิ่มสินค้าลงตะกร้าแล้ว" ได้ทั้งที่ไม่ได้เพิ่ม (ข้อความคงที่ ไม่สะท้อนค่า)
  - (CORE-104 review nit 5 / qa O-1) `return_to` นอก layout `(main)` (เช่น checkout ที่ใส่ URL เอง) → `notice=cart_added` ค้างใน URL
  - (CORE-104 qa O-4) desktop: `nav-cart-dropdown` เปิดเอง 5 วินาทีหลังกลับหน้าสินค้า บัง notice/ตัวเลือกไซซ์ชั่วคราว (เสนอ owner 2026-12-01 ว่าแก้ได้ — owner ไม่ขอเปลี่ยน จึงคงไว้; เหมือนกดเพิ่มขณะ login อยู่);
    ~~(O-5) จำนวนที่เลือกบน PDP กลับเป็น 1 (จำนวนใน cart ถูก)~~ → รอบ 56 CORE-111 (O-4 คงไว้ตาม owner)
- storefront/e2e
  - ~~(FS-41) ป้าย `flash-card-sold-out` ขึ้น 2 บรรทัดบนมือถือ~~ → รอบ 56 CORE-109
  - flaky CI #694: `e2e/sfui-24c-line-rows.spec.ts:140` (AC-202/203, 1280 + 375) ล้มรอบแรก ผ่านเมื่อ retry — ไม่ใช่ไฟล์ที่ PR แตะ

**รอบ 53 (OPS-47 #688, owner 2026-12-01)**: order edit ให้ flash แยกแคมเปญเท่า 2.22.7 (ต้อง ADR) — ตอนนี้ order ที่มี flash A แล้วเพิ่มสินค้าของ flash B
ใน order edit (carry over promotions) ได้ flash B (ภาคผนวก ADR-009 ข้อ 3; context `exclusivity.code_applied` ค่าเดียวแยก flash เดิมกับ flash แคมเปญอื่นไม่ได้)

**ปิดรอบ 52–53 (review/qa #681–#688 — ยังไม่มี task, owner ตัดสิน)**:
- เงิน/ops
  - (`ops-alert.ts:57`, หลัง OPS-45 ถอด soft-delete — ยอมรับ) alert สองตัวพร้อมกันด้วย key เดียวกันขณะมีแถว `failure` → อีเมล ops ซ้ำ
  - (ADR-035) `replaceAccountHolder` ของ 2.22.7+ ใช้กับ Stripe customer ที่ใช้ร่วมกันไม่ได้ (ไม่ใช่ regression)
  - (OPS-47) handler order preview ยิง `query.graph` เพิ่ม 1 ครั้งแม้ไม่เปิด carry_over (ยอมรับ)
- dependency
  - peer `typescript >=6` ของ cva beta (ผ่าน `@medusajs/ui` 4.3.1) เป็น optional, typecheck ผ่านบน TS 5.9 → ขึ้น TS 6 ภายหลัง (คู่กับ `downlevelIteration` ของรอบ 48)
  - `express5-matchers` resolve path-to-regexp 9.0.0 จาก `@medusajs/framework` ขณะ router ของ Express 5 ใช้ 8.4.2 — syntax ตรงกันในตอนนี้ (ตรวจซ้ำตอน bump)
- storefront/e2e
  - (qa O-1 FS-40) race ระหว่างแสดง notice reset → ข้อความ error fallback ขึ้น ~18ms (พฤติกรรมของ FS-35)
  - flaky `e2e/admin-row-menu-return-focus.spec.ts:129` (ในเครื่อง รันซ้ำผ่าน)
  - `pay-11` flaky ในเครื่องเมื่อโหลดหนัก (`route.fetch` ถูก dispose ใน `support/promptpay-race.ts:182`) — CI ไม่ flaky
  - `core-50-nav-narrow.spec.ts:171` ล้มบน macOS (font rendering ต่าง 1.27px) — CI ผ่าน

**รอบ 52 (review #667)**: ตาราง `FlashSaleCartAllocation` ไม่มีการล้างแถวของ cart ที่ถูกทิ้ง (job ล้างตามอายุ) · dropdown ตะกร้ายิง route allocation ทุกครั้งที่เปิด (เฉพาะ cart ที่มี flash — ยอมรับ) ·
~~(qa รอบ 52 O-1 — มีก่อนรอบ 52) ชื่อสินค้ายาวไม่มีช่องว่างใน `items-table` ของ checkout ที่ 375/390 ดันคอลัมน์ราคาออกนอกจอ~~ → รอบ 56 CORE-105 ·
(FS-40) checkout ขอ allocation ทุก step (preview แสดงทุก step — ลดไม่ได้โดยไม่ cache ราคา; ยอมรับ ไม่ทำ) ·
(review #681) `hasActiveFlashCampaign` ยังอ่าน `listFlashSaleConfigs({})` ทุกแถว (โตตามจำนวนแคมเปญ flash) — ทางเลือก: `listActivePromotions({ is_automatic: true, campaign: { id: { $ne: null } } })` แล้ว config `take: 1`

**งาน CI รอบ 51 (#663/#665/#666)**: flaky ใหม่ `e2e/sfui-25a-manual-findings.spec.ts:57` AC-79 (Enter ใน search drawer) ล้มครั้งแรกแล้วผ่านตอน retry ใน attempt 3 ของ run 46309055176 — ตั้ง task แก้ (ไม่ rerun เงียบ — ADR-037) · nit: JSON report ต่อ shard 17–30 MB (ตัด `attachments[].body` ก่อนอัปโหลด) · `--changed` ของ flaky summary นับเฉพาะ `apps/storefront/e2e/**`

**รอบ 51** (review/qa ของ #640–#660):
- ~~(ตรวจ browser หลัง restart 2026-11-30) JWT เดิมใช้ไม่ได้หลัง restart backend (401) แต่หัวเว็บยังแสดง "ตะกร้า (3)" และหน้าบัญชีแสดงชื่อ ขณะที่ `/cart` ว่าง — storefront ควรล้าง session/พาไป login เมื่อ customer API ตอบ 401 (login ใหม่แล้วปกติ)~~
  → `/account`/`/cart`/เพิ่มลงตะกร้าปิดโดย CORE-102 ☑ #691; nav หน้า dynamic → รอบ 56 CORE-113
- เกณฑ์คัด: ทุกข้อที่ review/qa ของ #640–#660 ขอให้ตามต่อ/บันทึก (follow-up, backlog, task, "บันทึกไว้", "ควร…") และยังจริงบน develop `eebc0497` ·
  **ไม่รวม**: nit ที่ reviewer เขียนว่าไม่ต้องทำโดยไม่ขอให้บันทึก (#641 nit 1–2, #646 nit 1, #647 nit 1, #648 nit 3/5, #656 nit 4, re-review r51e #657 nit 1 `renewCount++`),
  ข้อที่แก้แล้วใน PR ถัดมา (qa PAY-28 U-2 → #656; #656 nit 1–3, #657 nit 1–5, #658 nit 1–4 → re-review r51e/qa) และด่าน merge
- เงิน/ชำระเงิน
  - (qa FS-28) หลัง `checkout-refunded-notice` ปุ่มยืนยันยังกดได้ และ summary ยังแสดงราคา flash จนกว่า webhook จะมา (กดซ้ำไม่เกิด order/คืนเงินซ้ำ)
  - (qa FS-28) replay webhook `payment_intent.succeeded` หลังคืนเงินแล้ว เกิด alert `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` เตือนผิด (session ถูก reset หลังคืนเงิน — ADR-015 D)
  - ~~(qa PAY-28 U-1) หลังจ่ายแล้ว แก้จำนวน/วิธีจัดส่ง/ที่อยู่ ได้ข้อความ fallback "…กรุณาลองใหม่อีกครั้ง" ตามที่กฎข้อ 30d ยอมรับไว้ (action ที่ใช้ `sdk` ไม่เก็บ code)
    แต่ผู้ใช้จะลองซ้ำทั้งที่จะล้มจนได้ order — qa เสนอให้ข้อความกฎข้อ 30d ขึ้นทุก action แก้ตะกร้า~~ → รอบ 56 PAY-30
  - (review #652 nit 1) session บัตรที่ถูกปฏิเสธ (`requires_payment_method` + `last_payment_error`) แล้วแก้ cart โดยยอดไม่เปลี่ยน ถูกบันทึกเป็น `error`
    → `paymentStepDone` false → redirect ไปขั้น payment (degrade นุ่มนวล เลือกวิธีใหม่ได้)
  - (review #652 nit 2) `guardCart` query cart พร้อม `RESET_COLLECTION_FIELDS` แล้ว `assertCollectionNotPaid` query collection ซ้ำ = 2 query ต่อการแก้ cart (refactor ส่ง sessions ต่อได้)
  - (review #652 nit 3) fail closed กับ PI ที่ Stripe หาไม่เจอ (`resource_missing` เช่นเปลี่ยนบัญชี/key) ทำให้ cart แก้ไม่ได้ถาวร → runbook ใน `docs/ops/production.md`
  - (review #652 nit 4; re-review: ยอมรับได้ → backlog) `getOrSetCart` (`lib/data/cart.ts:117`) เรียก `sdk.store.cart.update(region_id)` โดยไม่ catch — ช่วงรอ webhook ได้ 409 ขึ้นไปที่ addToCart
  - (review #644 รอบ 2 nit 2) guard PAY-28 บน `POST /store/carts/:id` บล็อกการอัปเดตที่ไม่เปลี่ยนยอดด้วย (เช่น `metadata` ของ affiliate sync — `syncCartAffiliateToken` กลืน error)
    ช่วงที่จ่ายแล้วแต่ webhook ยังไม่ประมวลผล (ปลอดภัยฝั่งเงิน)
  - (review #647 nit 2) หน้าต่างระดับ ms ระหว่าง `listActivePromotions` กับ lock ของ `reserveFlashSaleForCart` ที่ campaign หมดได้ — ยอมรับได้ (ไม่มีระยะผ่อนผัน) บันทึกไว้
  - (review #647 nit 3) type `ActivePromotionLister` แคบ → typecheck ไม่จับเมื่อ Medusa เปลี่ยน/ลบ method ตอน bump — เขียนใน comment ของ type หรือ checklist ของ ADR bump ว่าต้องรัน integration `fs-27`
  - (review #647 nit 4) AC-34 (d) ตรวจ `discount_total = 0` และ `order.total = cart.total` แต่ไม่ได้เทียบกับราคาเต็มของ variant + ค่าส่งโดยตรง
  - (review #640 nit 1) `shared-customer.ts:3-6` hardcode suffix `_stripe` ของ id ใน config — เปลี่ยน `id` ใน `medusa-config.ts` แล้ว reuse หยุดแบบเงียบ
    (ได้ 2 customer ไม่ 500) ควรใส่ comment ชี้ `medusa-config.ts` (integration AC-198 จับได้อยู่แล้ว)
  - (review #640 nit 2) `shared-customer.ts:29-31` branch `context.account_holder` เข้าไม่ถึงผ่าน Payment module 2.22.1 (`payment-module.js:691` คืนค่าก่อน) — ระบุใน comment
  - (review #640 nit 3 — "ไม่ต้องแก้ แค่บันทึกไว้") `data` ที่ reuse เป็น snapshot ของ Stripe customer ตอนสร้าง holder แรก ไม่ update ไป Stripe (เหมือน upstream)
  - (review #640 nit 5) ยังมีเศษ `pp_stripe-ideal_stripe`/`pp_stripe-bancontact_stripe` ใน `apps/storefront/src/lib/constants.tsx:28,32` — reviewer: ควรมี follow-up task
  - (qa PAY-26 O-1) ยิงสร้าง session ของ provider เดียวกันพร้อมกันได้ 400 จาก unique `(provider_id, external_id)` ของ account holder — ของ Medusa 2.22.1 เหมือนบน develop;
    storefront ไม่เกิดเพราะ server action ทำงานตามคิว
  - (re-review r51e #657 nit 2) session ใหม่มาถึงขณะ `notReady` ลูกค้าต้องกดชำระเอง และไม่เห็นข้อความยอดใหม่ (`amountChanged`) — ไม่ขัดกฎ 29d/f (บันทึกเพื่อปรับ UX)
- storefront/UI
  - ~~(qa SFUI-24a ข้อ 1) อีเมลยาวไม่มีช่องว่างในหน้าสั่งซื้อสำเร็จ ส่วน "การจัดส่ง" ล้นทับคอลัมน์ "วิธีจัดส่ง" ที่ 390 (ภาพ 03 ใน `docs/evidence/r51/SFUI-24a/`)~~ → รอบ 56 CORE-107
  - ~~(qa SFUI-24a ข้อ 2) "ค่าจัดส่ง ฿0" ใน `/cart` และขั้นที่อยู่ ก่อนเลือกวิธีจัดส่ง (กฎ 115c เดิม) อาจเข้าใจว่าส่งฟรี~~ → รอบ 56 CORE-106 ("คำนวณในขั้นถัดไป" — owner 2026-12-02)
  - ~~(qa SFUI-24a ข้อ 3) order ซื้อกลุ่มที่ยังไม่จ่าย (draft) เปิดหน้ารายละเอียดคำสั่งซื้อได้ 404 — ดูยอดได้ในหน้าจ่าย~~ → รอบ 56 GB-34 (redirect หน้าจ่ายเงิน — owner 2026-12-02)
  - (qa SFUI-24a ข้อ 4) โค้ดส่วนลดค่าส่งใส่ใน `/cart` ก่อนเลือกวิธีจัดส่งไม่ได้ — พฤติกรรมของ Medusa
  - ~~(qa SFUI-24b) chip ของ deep link `?product[refinementList][option_values][0]=Default option:Default option value` ยังแสดง "Default option: Default option value"
    — ต้องมีกฎ/task ใหม่ (`current-refinements.tsx` `refinementLabel`)~~ → รอบ 56 CORE-108
  - (review #648 nit 1) testid ชื่อสินค้า: `order/components/item` (order-completed/details) ยังใช้ `product-name` ขัดรายการ testid ในกฎ 159e (`product-title`)
    — planner ตัดสินเปลี่ยน testid (grep e2e ที่อ้าง `product-name`) หรือแก้ 159e
  - (review #648 nit 2) `order-pay/index.tsx:233`: GB-8 ไม่คืน `items.requires_shipping` → `isDigitalOnlyCart` false เสมอ (กลุ่มของสินค้า digital ในอนาคตจะแสดง "ค่าจัดส่ง ฿0")
  - (review #642 nit 1 / #643 nit 2) `price-breakdown.ts:60-64` ถ้าผู้เรียกไม่ส่ง `promotions` ทุก adjustment นับเป็นโค้ด (flash ขึ้นบรรทัดส่วนลด) — เพิ่ม comment หรือ test
  - (review #643 nit 1) `line-item-unit-price/index.tsx` `percentage_diff` หารด้วย `reference` — ได้ NaN เมื่อ `reference` = 0 (ตอนนี้ไม่แสดงเพราะใช้แค่ `style="tight"`)
- test hygiene
  - (review #642 nit 2 — มอบ R51-close; PR ปิดรอบเป็นเอกสารล้วนจึงบันทึกเป็น backlog) comment `e2e/sfui-baseline.unit.spec.ts:16` "ไม่แก้ไฟล์ baseline"
    ไม่ตรงของจริงแล้ว (#642/#643 แก้ `sfui-baseline.json` ตามที่ AC-202 อนุญาต)
  - (review #651 nit 1) `e2e/sfui-12c-feature-forms.spec.ts:248` ใช้ `groupQuantityOptions(5, 0)` (โค้ดที่กำลังทดสอบ) เป็นค่าที่คาด — ควรใช้ค่าตรงตัว `[1, 2, 3, 4, 5]`
  - (review #651 nit 2) AC-78 ที่ 1280 ตรวจแค่ตำแหน่งสัมพัทธ์ ไม่ได้เทียบ bounding box กับค่าฐานที่วัดจาก develop ตามถ้อยคำ AC
  - (review #649 nit 1) guard `if (next !== current) onEdit()` ของ `return-request-form` ไม่มี test ที่ล้มเมื่อเอาออก — เพิ่ม e2e ส่งซ้ำด้วยค่าเดิม หรือแก้ comment ใน `sfui-25b-returns.test.ts`
  - (review #648 nit 4) e2e AC-205 จับคู่ `rows.nth(i)` กับ `order.items[i]` ตาม index — ถ้ามีหลาย item ควรจับคู่ตาม title
  - (review #650 nit 1) `e2e/af-28-profile-link.spec.ts` `test.skip(!!process.env.NEXT_PUBLIC_BASE_URL)` อ่าน env ของ Playwright ไม่ใช่ค่าที่ฝังตอน build
    — ควรเขียน comment ว่าใช้ได้เพราะ CI build กับรันด้วย env เดียวกัน
  - (review #658 nit 5 / re-review FS-28 nit 2) `e2e/fs-28-flash-ended.spec.ts:62` นับ server action ใดก็ได้ที่ body เป็น `[[]]` · `:283` `expect.poll` ซ้อน (ใช้ได้ตอนนี้)
  - (review #646 nit 2) test fill ตรวจแค่ `fill="#` ไม่ครอบ `fill="rgb(`/`stroke="#` · `require` ใน `it.each` เปลี่ยนเป็น import บนไฟล์ได้ (ไม่ต้อง eslint-disable 3 บรรทัด)
  - (review #646 nit 3) `CORE_MENU_ICONS` เป็น constant — ตอน bump `@medusajs/*` ต้องอ่าน `main-layout.tsx` ของ dashboard ใหม่ (comment ระบุไว้แล้ว)
- ops/เอกสาร
  - (review #650 nit 3) `production.md` แถว `NEXT_PUBLIC_BASE_URL`: canonical/JSON-LD/robots/sitemap ใช้ค่านี้เมื่อตั้งเท่านั้น (ไม่ตั้ง → `getSiteOrigin` ใช้ host header)
  - (review #650 nit 2, qa AF-28) Dockerfile ยังรับ `http://localhost:8000` (กฎ 52c ตรวจแค่ขึ้นต้น http(s)) — ถ้าจะกันให้เสนอเป็นกฎใหม่
  - (re-review #639 nit) spec 06 บรรทัด PAY-26 แทรกก่อน "ลำดับ: ทั้งสี่ตัวขนานกันได้" ของรอบ 43 — อาจเข้าใจว่า PAY-26 เป็นหนึ่งใน "สี่ตัว"
- security (ข้อแรก → **SEC-2 รอบ 55**, spec 07 กฎข้อ 30)
  - (review #660 followup) `e2e/support/medusa.ts:21` (`request.post`) และ `e2e/support/admin.ts:108` (`page.fill`) ส่ง `SEED_ADMIN_PASSWORD` ลง trace — ใน CI สุ่มใหม่ทุก run + `::add-mask::`
    จึงไม่ block แต่รหัสถาวรผ่าน `E2E_ADMIN_PASSWORD` (ในเครื่อง/staging) จะติดไปด้วย (ADR-037 trace `retain-on-failure` ลดผลแล้ว)
  - (re-review #660 nit; reviewer: ตั้งใจหลบ ไม่ block — คงไว้ตามที่ session หลักสั่ง) guard `sec-1-stripe-key-out-of-trace.unit.spec.ts:30` จับชื่อ env ที่ประกอบด้วย template ไม่ได้
- owner 2026-11-29 ไม่ทำรอบนี้: ข้อ 10 "no limit" ของ dashboard · ข้อ 13 Next prefetch 404

**รอบ 48** (คัดจากตารางรอบ 48 เดิม):
- **backlog หลัง v0.4.0** (owner ตัดสิน — ยังไม่มี task/AC): ~~การ์ด flash sale แสดงสินค้า~~ → รอบ 56 FS-42–44 · ~~affiliate `product_ids`~~ → รอบ 57 AF-29–31 (ADR-044) ·
  ~~error จาก server ราย field (Q4 รอบ 48 — server action คืน `fieldErrors`)~~ → รอบ 57 SFUI-26a..26l (คู่กับ Q-R49-5/6 — ADR-043)
- followup เล็กจาก review (ยังไม่มี task): `tsconfig` `downlevelIteration` → `target` ES2017 เมื่อขึ้น TS 6 · ลบ `common/icons/{eye,eye-off}.tsx` ·
  nit focus/`form.reset` ของ 11b · comment บรรทัด ~251 ของ `e2e/sfui-13-form-guard.unit.spec.ts`

**รอบ 49–50** (คัดจากตารางรอบ 50 เดิม — รวม followup ของรอบ 49):
- **backlog รอบ 50** (ยังไม่มี task — หลัง v0.4.0; ตรวจแล้วว่ายังไม่ถูกแก้ในรอบ 50):
  - ~~`vouchers-pagination` (`/account/vouchers`) ยังเป็นลิงก์ `underline` ของเดิม — ตกหล่นจาก audit (ไม่ใช่ `Pagination` ของ shadcn)~~ → รอบ 56 CORE-108
  - ~~`PaginationLink` ของ `store/components/pagination` และ `store-hits/pagination` `preventDefault` ทุกคลิก → cmd/ctrl-click เปิดแท็บใหม่ไม่ได้~~ → รอบ 56 CORE-108
  - `store/components/refinement-list/options-picker` ไม่มีผู้ render (`categories`/`collections` ส่ง `hideOptionsPicker` ทั้งคู่) — ลบ หรือเพิ่มใน inventory
  - e2e layout ของ `layout/components/country-select` เมื่อมีหลายประเทศ (ตอนนี้มีแค่ unit `side-menu`)
  - `aria-label` ของ `DeleteButton` (`ลบสินค้าออกจากตะกร้า`) ควรมีชื่อสินค้า
  - testid `billing-postcal-code-input` (`profile-billing-address`) สะกดผิด — เปลี่ยนต้องแก้ e2e ที่อ้างพร้อมกัน
  - ~~e2e ช่องว่างล้วนของ `billing-province-input` ในที่อยู่ใบเสร็จของโปรไฟล์ (มีแค่กรณีว่าง)~~ → รอบ 57 SFUI-26e (`e2e/sfui-26-account-field-errors.spec.ts:282`, AC-265)
  - ~~ข้อเสนอ review: Select จำนวนในตะกร้า `disabled={updating}` ระหว่างอัปเดต — **รอ owner** (คำถามรอบ 49)~~ → รอบ 56 CORE-105 (owner ตัดสิน 2026-12-02 = ทำ)
  - ตรวจ autofill บน Safari/Firefox (กฎ 38 ยืนยันแค่ Chromium)
  - keyframe เก่าของ starter ที่ไม่มีผู้ใช้ใน `globals.css` (`ring`, `fade-in-right`, `fade-in-top`, `fade-out-top`, `slide-in`; `theme-css.test.ts` ยังอ้าง `animate-fade-in-top`)
  - ~~test "Input ผิดก่อน → select ผิดตามหลัง" (focus ช่องแรก) ใน `select-field-error.test.tsx`~~ → ไฟล์ไม่มีแล้วหลังรอบ 57 (focus ช่องแรกย้ายไป RHF — ดูข้อ SFUI-26a ใน backlog "ปิดรอบ 57")
  - ~~คอมเมนต์อ้าง `NativeSelect` ที่ค้างใน `common/components/input/index.tsx` (~บรรทัด 49)~~ → ไฟล์ถูกลบใน SFUI-26k (รอบ 57)
  - `core-63-address-invisible.test.ts`: describe ชื่อ "ช่องไม่บังคับ" ทั้งที่ `address_2`/`province` บังคับแล้ว
  - `autoComplete` ของ city ไม่ตรงกัน (บัญชี `locality` vs checkout `address-level2`); `profile-billing-address` city/postal_code ไม่มี `autoComplete`
  - Radix Select: `Escape` แล้ว `Enter` ภายใน ~120ms เลือก item ระหว่าง animation ปิด (default ของ shadcn — qa รอบ 49)

## คำถามที่รอ owner

- **r75** (spec 04 "Open questions (r75)") — owner ตอบครบ 2026-12-25 (ก ทุกข้อ) ไม่มีคำถามค้าง:
  - ☑ Q-R75-1 (owner ตอบ ก 2026-12-25) (GB-N17, ADR-009 ภาคผนวก r75): ครบเป้าแล้วปิดรับ — **ก [แนะนำ]** ทุกคนรวมสมาชิกเดิม · ข เฉพาะคนใหม่
  - ☑ Q-R75-2 (owner ตอบ ก 2026-12-25) (GB-N25, ADR-055): ปัดด้านข้าง — **ก [แนะนำ]** shadcn `carousel` + `embla-carousel-react` · ข CSS scroll-snap ไม่มี dependency
  - ☑ Q-R75-3 (owner ตอบ ก 2026-12-25) (GB-N24): pool ไม่มีกลุ่มรับ — **ก [แนะนำ]** แสดงการ์ด + "ยังไม่มีกลุ่มที่รับสมาชิกใหม่" · ข ซ่อนการ์ด
  - ☑ Q-R75-4 (owner ตอบ ก 2026-12-25) (GB-N24/N26): สินค้าไม่ขายใน region — **ก [แนะนำ]** ซ่อนการ์ดหน้าแรก + ข้อความบน `/g/`/หน้ารายการ · ข แสดงการ์ดไม่มีราคา + ข้อความ
  - ☑ Q-R75-5 (owner ตอบ ก 2026-12-25) (GB-N23): หน้ารายการกลุ่ม — **ก [แนะนำ]** หน้าใหม่ `/<cc>/group-buy/<id>` · ข ขยาย `/g/<token>`
  - ☑ Q-R75-6 (owner ตอบ ก 2026-12-25) (GB-N24, ไม่ block): คลิกการ์ด — **ก [แนะนำ]** หน้ารายการกลุ่ม · ข PDP
- **r76** (spec 01 "Open questions (r76)") — owner ตอบครบ owner 2026-12-25 (ก ทุกข้อ) + ADR-056 accepted ไม่มีคำถามค้าง:
  - ☑ Q-R76-1 (owner 2026-12-25 ตอบ ก) ขั้นต่ำ: ก [แนะนำ] ไม่แสดงใน r76 (admin ของ Medusa ตั้งยอดขั้นต่ำไม่ได้) · ข เพิ่ม 2 task probe rule `item_total gte` + ช่องใน widget · ค ข้อความอิสระใน metadata
  - ☑ Q-R76-2 (owner 2026-12-25 ตอบ ก) ลิงก์: ก [แนะนำ] `/th/promo/<CODE>` (+ `?to=`) · ข `?promo=` ทุกหน้า · ค `?code=` (ชน `?code=` ของ LIFF ที่ `/th`)
  - ☑ Q-R76-3 (owner 2026-12-25 ตอบ ก) cookie: ก [แนะนำ] 24 ชม. ล้างเมื่อใช้/ปฏิเสธ/logout คงตอน login · ข 7 วัน · ค session cookie
  - ☑ Q-R76-4 (owner 2026-12-25 ตอบ ก) ตะกร้ามีแฟลช: ก [แนะนำ] dialog ยืนยันก่อนใช้ (ลิงก์ไม่ใส่เอง) · ข ซ่อนรายการ · ค ปิดปุ่ม
  - ☑ Q-R76-5 (owner 2026-12-25 ตอบ ก) admin: ก [แนะนำ] widget สวิตช์ + ลิงก์แชร์ · ข ใช้ส่วน Metadata ของ Medusa (ตัด CORE-N31)
- **r74** (spec 04 "Open questions (r74)") — owner ตอบ 2026-12-25:
  - ~~Q-R74-1~~ = **ค** (GB-N14): ซ่อนการ์ดกลุ่มทั้งใบเมื่อสินค้าอยู่ในแฟลช (รวมสิทธิ์หมด/ข้อมูลแฟลชไม่ ready) — เข้ากลุ่มแล้วแฟลชหลุด (spec 04 กฎ 7b) → กฎ 67
  - ~~Q-R74-2~~ = **ก** (GB-N12/N15): คิดราคากลุ่มจากราคา sale + ขีดฆ่าราคา sale
  - ~~Q-R74-3~~ = **ก** (GB-N15): hit ช่วงราคาใช้ `min_price` แทนช่วง
  - Q-R74-4 (ยังไม่ถาม — เฉพาะถ้าวัดแล้วป้ายไม่พอดีที่ 320px): ก [default] ซ่อนไอคอนเมื่อจอ < 360px · ข ตัวอักษร 11px เมื่อจอ < 360px
- **r73 (เพิ่ม)**: Q-R73-4 (GB-N11) = ก (owner 2026-12-25) คงชื่อแคมเปญ · ADR-016 ภาคผนวก 2026-12-25 accepted (owner 2026-12-25) ·
- **r73**: Q-R73-1..3 ตอบครบ 2026-12-25 — รายละเอียด spec 01/04 "Open questions (r73)":
  - ~~Q-R73-1~~ = **ก** + ข้อความใน UI: backend บังคับ true + migration script + widget (CORE-N18, N26) แทนกฎ 122 (a)(c)/Q-C11 = ก · owner อนุมัติ CORE-N25 (ส่วนลดค่าส่ง fixed)
  - ~~Q-R73-2~~ = **ก**: route ของ Medusa บังคับรวม `GBT-*`, API group buy คงรับ false (ADR-011 ภาคผนวก r73 accepted)
  - ~~Q-R73-3~~ = **ก**: แถวซื้อกลุ่มที่ยกเลิก/หมดเวลาแสดงตามเดิม (ซ่อนเฉพาะจ่าย+แปลงแล้ว)
- r69: ไม่มีคำถามค้าง (owner ตอบครบ 2026-12-23 — รายละเอียด spec 09 "Open questions (r69)"):
  - ~~Q-R69-1~~ = **ข**: ปุ่มกำลังทำงานคง `disabled` (กันกดซ้ำเดิม) แล้ว wrapper คืน focus ให้ปุ่มเมื่อเสร็จ/ล้ม ถ้าปุ่มถือ focus ตอนเริ่ม → SFUI-N13 (spec 09 กฎ 127, AC-547–548)
  - ~~Q-R69-2~~ = **ก**: focus หลังลบสำเร็จ (การ์ด/แถวหาย) ยังไม่ทำ → backlog ("ผลคัด backlog r69" ข้อคงค้าง)
- r68: ไม่มีคำถามค้าง (owner ตอบครบ 2026-12-23 — รายละเอียด spec 09 "Open questions (r68)"):
  - ~~Q-R68-1~~ = **ก**: ปุ่ม "ค้นหา" ระหว่างรอผลกว้างเท่าเดิม — spinner กลางปุ่ม ชื่อยังเป็น "ค้นหา" + `aria-busy` → SFUI-N11 (spec 09 กฎ 125, AC-545)
  - ~~Q-R68-2~~ = **ก**: ค้นคำใหม่บนหน้า /search แล้ว focus คงในช่องค้นหา → SFUI-N12 (spec 09 กฎ 126, AC-546)
- r67: ไม่มีคำถามค้าง (owner ตอบครบ 2026-12-23):
  - ~~Q-R67-3~~ = **ก**: แก้ค่าที่พิมพ์ก่อน hydrate หายที่ `useActionForm` ที่เดียว (ทุกฟอร์ม 13 ไฟล์ + autofill) → CORE-N12 (spec 01 กฎข้อ 192)
  - ~~Q-R67-4~~ = **ก**: ไม่ใช้ `loading.tsx` (ขัด no-JS + 404) — spinner ที่ปุ่ม `search-submit` และใน drawer จนหน้าใหม่พร้อม → SFUI-N9 (spec 09 กฎ 123)
    · กลไกเปลี่ยนตาม review #1017: `next/form` + `useFormStatus` ใช้ไม่ได้ (pending false ตลอด) → คง `<form method="get">` + `useTransition`/`router.push` ทั้งสองจุด (session หลักแจ้ง owner)
  - ~~Q-R67-1~~ = ก → **ยกเลิกหลังพิสูจน์** (owner 2026-12-23 "ปิด N11 + task หน้า login"): ฟอร์ม login ไม่แวบ (ทำซ้ำไม่ได้) → ลิงก์คง `AccountLink`, CORE-N11 ✕, AC-510 ไม่ใช้;
    ค่าที่พิมพ์หายเกิดบนหน้า login ปลายทางก่อน hydrate → CORE-N12
  - ~~Q-R67-2~~ = **ก คงเดิม**: focus ring ลิงก์ข้อความใช้ค่าเริ่มของ shadcn → SFUI-N8 ✕ ไม่ทำ, AC-504 ไม่ใช้ (spec 09 กฎ 122); CORE-N10 (ระยะลิงก์ /cart) คงทำ
  - ~~aria-busy~~: ปุ่มกำลังโหลดใส่ `aria-busy="true"` ทุกปุ่มผ่าน wrapper → spec 09 กฎ 118, SFUI-N4
- r66: ไม่มีคำถามค้าง · ~~Q-R66-1~~ = **ก ไม่ทำ guard** (owner 2026-12-23): e2e ที่พึ่งข้อมูลของ spec อื่นใน shard เดียวกัน — บันทึกใน spec 12 บน `feature/xendit-payout`
- r65: ไม่มีคำถามค้าง · ~~Q-R65-1~~ = **ข** (owner 2026-12-22): 401 จาก `initiatePaymentSession`/`updateLineItem` คงข้อความ "กรุณาเข้าสู่ระบบอีกครั้ง"
  แล้วเพิ่มลิงก์ "เข้าสู่ระบบ" ใต้ข้อความ (กลับหน้าเดิมผ่าน `return_to`) → **CORE-N4** (spec 01 กฎข้อ 185, AC-491)
- ไม่มีคำถามค้างของรอบ 60–62 (ณ 2026-12-15) — งานของ owner: ตั้งค่า LINE console + smoke test LINE จริง แล้วสั่ง release v0.9.0 (รอบ 60–62)
  · กลุ่ม C ของ backlog "ปิดรอบ 61" รอหลัง smoke test LINE
- รอบ 62: ไม่มีคำถาม; ข้อที่ planner ตัดสินแทน (กฎ 25b, 26, 54b) merge ตามนั้น: history หัวข้อ "รอบ 62"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 61 (Q-R61-1..5, ADR-049): history หัวข้อ "รอบ 61"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 60 (Q-R60-1..10, ADR-048, ~~Q-R60-C1~~ = pending 10 นาที → LINE-N3, ~~Q-R60-C2~~ = ยังไม่ release): history หัวข้อ "รอบ 60"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 59 (Q-R57-C1..C3, Q-R59-1..6, ADR-047 + ภาคผนวก, ถ้อยคำกฎ 38c2, Q-R59-C1 = v0.8.0, Q-R59-C2 = พักรอบ 60): history หัวข้อ "รอบ 59"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 58 (Q-R58-1 = ก + ADR-045 accepted, Q-R58-2 = ใส่ → PAY-33, PAY-34/CORE-116/CORE-117 เพิ่มระหว่างรอบ, release v0.7.1): history หัวข้อ "รอบ 58"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 57 (ADR-043 + ภาคผนวก ก/ข, Q-R57-1..7, ADR-044 Q-R57-A1, บรรทัด `CLAUDE.md`, release v0.6.0): history หัวข้อ "รอบ 57"
- release v0.6.0 🚀 2026-12-02 (#738 `b1cdffaa` — รอบ 56 ทั้ง 18 task + train R57-a)
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 56 (Q-R56-1..3 = ก, บั๊ก UX ข้อ 12/15/16, CORE-109 แยก task, CORE-99 สั่งทำ): history หัวข้อ "รอบ 56"
- release v0.5.2 🚀 2026-12-02 (#707 `d2032fa0` — รอบ 55 ทั้ง 7 task + เอกสาร #697, #706; session หลัก merge + tag ตามที่ owner สั่ง)
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 55 (Q-R55-1/2 = ก, PAY-22 กฎข้อ 25d, ลบ artifact e2e ก่อนมี scanner 640 ตัว + ไม่ rotate `SEED_ADMIN_PASSWORD`): history หัวข้อ "รอบ 55"
- release v0.5.1 🚀 2026-12-01 (#696 — CORE-104 #694 + เอกสาร #695); deploy v0.5.1/v0.5.2 ตาม runbook "อัปเกรด/ย้อนกลับ Medusa" เมื่อมาจาก < v0.5.0
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 54 (สี FS-41, CORE-102/103, CORE-104 "ให้ยึดหลักหน้าก่อนหน้า" + 3 ข้อยกเว้น, release v0.5.0): history หัวข้อ "รอบ 54"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 52–53 (Q-R52-1..4, Q-R51-CI-1, Q-R53-1..3, OPS-47 ข้อ ก/(a)): history หัวข้อ "รอบ 52–53"
- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 44–51 (Q-R51-1..7, SFUI-24c, Q-R50-1/2, ADR-030–034 ฯลฯ): history หัวข้อ "รอบ 44–51"

- **รอบ 49**: ADR-033 accepted, ~~Q-R49-1~~ = ก, ~~Q-R49-2~~ = ข, ~~Q-R49-3~~ = stack ได้, ~~Q-R49-4~~ = บังคับ (owner 2026-11-28) · ตัดสินแล้วทั้งหมด (owner 2026-12-02):
  - ~~Q-R49-5 ย้าย component ร่วมของรอบ 48 (`Input`, `Checkbox`, spinner) ไปประกอบตามตัวอย่าง docs ของ shadcn ไหม~~ **ตัดสินแล้ว (owner 2026-12-02) = ทำคู่กับ error รายช่อง ในรอบ 57** → SFUI-26a..26l (ADR-043 D6)
  - ~~Q-R49-6 ใช้ `form` ของ shadcn (react-hook-form + zod — dependency ใหม่ 3 ตัว) ไหม~~ **ตัดสินแล้ว (owner 2026-12-02) = ทำคู่กับ error รายช่อง ในรอบ 57** → SFUI-26a..26l (ADR-043 D1/D2 — `Controller` + `Field`)
  - ~~ข้อเสนอจาก review: Select จำนวนในตะกร้า `disabled={updating}` ระหว่างอัปเดต~~ **owner ตัดสิน 2026-12-02 = ทำ** → CORE-105 (รอบ 56)

- **รอบ 43**: ไม่มีคำถามค้าง — คำตัดสิน owner 2026-11-25:
  - ~~Q-R43-ฉ~~ = ก (owner 2026-11-25) แก้เพิ่ม: 3 task (OPS-36, PAY-23, PAY-24) รวมใน v0.3.1 ไม่แยก v0.3.2 — v0.3.1 รอ 3 task นี้ merge ก่อน owner merge `develop → main`;
    อีก 13 task หลัง go-live (☐ รอ owner สั่ง); owner 2026-11-25 เพิ่ม OPS-39 (PII ที่เหลือจาก review #554) เข้า v0.3.1 ด้วย
    และ OPS-40 (PII ค่าเดี่ยวจาก review #559) ก่อน go-live แต่ไม่อยู่ใน v0.3.1
  - ~~Q-R43-จ~~ = ก: v1.0.0 = release แรกที่เปิดร้านจริง (Go-live checklist ครบ + smoke test บน production ผ่าน); backlog ⏸ คงหลัง v1.0
  - ~~Q-R43-ง~~ = ก: เพิ่มกติกา ROADMAP แบบสั้นใน `.claude/agents/planner.md` ข้อ 5 — session หลักทำใน PR บทเรียน
  - spec 06 ~~Q-P21~~ = ก (PAY-22), ~~Q-P22~~ = คงไว้, ~~Q-P23~~ = เรียงใหม่ก่อน (PAY-23); spec 01 ~~Q-C18~~ = คงไว้
- **follow-up เก่า (รอบ 30–39)**: ข้อ ข/ค (hygiene/backlog) ยังไม่มี task รอ owner สั่ง — [`followups-archive.md`](roadmap/followups-archive.md)
- **ต้องตัดสินก่อน go-live** (คำถามเดิม):
  1. spec 06 Q1 — บัญชี Stripe live นิติบุคคลไทย + เปิด PromptPay + ยื่น account application (Go-live ข้อ 6, 16; owner ยังไม่ยืนยัน)
  2. spec 01 Q-F1 — ค่าส่งจริงแทน ฿10 placeholder (Go-live ข้อ 5)
  3. staging (ADR-027 ยังไม่เขียน) — ต้องมีก่อนวัด checkout แบบ OPS-26 ซ้ำบน staging และก่อน OPS-19 ⏸

## ก่อนเปิดร้านจริง (go-live)

ทำตาม `docs/ops/production.md` หัวข้อ "Go-live checklist" ข้อ 1–17 บน prod (รวม `check:go-live`) โดยเฉพาะข้อที่เพิ่มในรอบ 40–42 และ 51:

| ข้อ | งาน | ที่มา |
|---|---|---|
| 10 | Postgres prod `LC_CTYPE` ไม่ใช่ `C`/`POSIX` (`check:go-live` ตรวจ) | CORE-75, OPS-33 |
| 11 | รัน `lowercase-emails.ts` แปลงอีเมลเดิมเป็นตัวเล็ก | CORE-80/81 |
| 12 | backfill ธง `evoucher_backordered` | EV-25 |
| 13 | log ของ prod ไม่มี PII (access log ไม่ผ่าน redact — OPS-35; OPS-36 + OPS-39 ของ v0.3.1 ปิดช่องหลัก, `\'` ใน JSON escape และ PII ใน array; OPS-40 🚀 #562 (v0.4.0) — รูปเปิด key PII ค่าเดี่ยวในค่าอื่น; ช่องที่เหลือ → OPS-41 หลัง go-live) | OPS-33, OPS-35, OPS-36, OPS-39, OPS-40 |
| 14 | วัด p95 `POST /store/search` กับ catalog จริง (> ~10k สินค้าหรือ p95 > 300ms → ADR) | CORE-75 |
| 15 | endpoint live สมัคร `refund.updated`/`refund.failed` + ทดสอบบัตร `4000 0000 0000 5126` ว่า alert ถึง ops | PAY-21, ADR-029 |
| 16 | บัญชี Stripe live ยื่น account application ให้เสร็จ (refund พร้อมเพย์ต้องส่งอีเมลขอบัญชีถึงลูกค้า) | PAY-19 (Q-P14/15), ปิดรอบ 42 |
| 17 | build image storefront ด้วย `NEXT_PUBLIC_BASE_URL` = โดเมนจริง https + ลิงก์ Profile affiliate ขึ้นต้นด้วยโดเมนนั้น | AF-28 ☑ #650 |

เพิ่มเติม (ไม่ใช่ task): ข้อ 5–6 ตามคำถามด้านบน · smoke test บน production (`check:go-live` + `tools/ops/smoke-*.sh`) ·
ตั้ง `OPS_ALERT_EMAIL`, `EVOUCHER_ADMIN_EMAIL`, `RESEND_API_KEY` · วัด OPS-26 ซ้ำบน staging (ต้องมี ADR-027 ก่อน) ·
LINE Login (รอบ 60): ค่า LINE console + env LINE + smoke test LINE จริงตาม `production.md` (LINE-11; ห้ามตั้ง `LINE_API_BASE_URL`/`NEXT_PUBLIC_LIFF_STUB` บน prod)

## Milestone ภาพรวม

รายการ task ทุกตัวพร้อมเลข PR: [`history.md`](roadmap/history.md) (หัวข้อ M0–M7, Admin UI, Release v0.3.0, รอบ 41, รอบ 42 — ผลจริง, รอบ 44–51, รอบ 52–53)

| Milestone | spec | สถานะ | task | หมายเหตุ |
|---|---|---|---|---|
| M0 Scaffold | — | 🚀 | 1/1 | เอกสาร, agents, CI |
| M1 ร้านค้าหลัก | 01 | 🚀 | 104 🚀 + 1 ⏸ | ⏸ CORE-14e |
| M2 การชำระเงิน | 06 | 🚀 | 11 🚀 | PAY-3 แตกเป็น 3a/3b1/3b2 |
| M3 E-voucher | 02 | 🚀 | 27 🚀 | — |
| M4 Flash sale | 03 | 🚀 | 19 🚀 + 2 ✕ | ✕ FS-9, FS-12 |
| M5 Group buying | 04 | 🚀 | 39 🚀 | + ADR-011 #33 |
| M6 Affiliate | 05 | 🚀 | 34 🚀 + 1 ⏸ | ⏸ AF-11 |
| M7 Scale และ hardening | 07 | 🚀 (ส่วนที่ไม่ ⏸) | 32 🚀 + 3 ⏸ | ⏸ OPS-3b, OPS-3c, OPS-19 |
| Admin UI ใช้ component ของ Medusa | 08 | 🚀 | 41 🚀 | ADR-018; ADM-22/36 เป็นผลตรวจไม่มี PR |
| Release v0.3.0 (รอบ 40) | 01–08 | 🚀 | 32 🚀 | รวม CORE-75 #465 |
| รอบ 41 | 01–08 | 🚀 | 36 🚀 + 1 ✕ | ✕ PAY-13 (ปิดโดย hotfix #468) |
| รอบ 42 | 01–08 | 🚀 | 21 🚀 | v0.3.1 (#561); ADR-029 |
| รอบ 44 storefront shadcn/ui | 09 | 🚀 | 16 🚀 (#566–#581; เอกสาร #565) | ADR-030 accepted 2026-11-26; v0.4.0 (#603) |
| รอบ 45 เก็บกวาดหลัง SFUI-7 | 09 | 🚀 | 7 🚀 (#584–#590; เอกสาร #583) | ฟอนต์ `text-*-regular/semi` + floating label; v0.4.0 |
| รอบ 46 admin ภาษาไทย | 10 | 🚀 | 5 🚀 (#594–#597 + AI18N-N1 #599; เอกสาร #593, #598) | ADR-031 accepted 2026-11-26; v0.4.0 |
| รอบ 47 ทดสอบ manual ก่อน v0.4.0 | 02, 10 | 🚀 | 2 🚀 (#600, #602; เอกสาร #601) | AI18N-N2, EV-27; v0.4.0 |
| รอบ 48 ฟอร์ม storefront แบบ shadcn | 09 | 🚀 | 6 🚀 (#605–#610; เอกสาร #604) | ADR-032 accepted 2026-11-27; v0.4.0 |
| รอบ 49 select Radix + ที่อยู่ไทย | 09 | 🚀 | 9 🚀 (#614–#622) + SFUI-14 🚀 #612 | ADR-033 accepted 2026-11-28; v0.4.0 |
| รอบ 50 consistency + ที่อยู่ | 09 | 🚀 | 14 🚀 (#625…#638) | ADR-034 accepted 2026-11-28; v0.4.0 |
| รอบ 51 ทดสอบด้วยมือก่อน v0.4.0 | 01, 03, 05, 06, 08, 09 | 🚀 | 13 🚀 + SEC-1 🚀 (#640–#660; เอกสาร #639, #644, #654, #661) | ADR-035/036/037 accepted 2026-11-29; v0.4.0; งาน CI OPS-42/43 + CORE-101 🚀 v0.4.1 (#666) |
| รอบ 52 hotfix flash ราคาปกติส่วนเกิน | 03 | 🚀 | 12 🚀 (#668–#682) + ปิดรอบ | ADR-038 accepted; v0.4.1 (#683) |
| รอบ 53 อัปเดต Medusa | 07 | 🚀 | 4 🚀 | ADR-039 accepted; OPS-44/46 🚀 v0.4.2 (#686); OPS-45 #687, OPS-47 #688 (2.23.1) 🚀 v0.5.0 (#693) |
| รอบ 43 | 01, 03, 04, 06–08 | ◐ | 5 🚀 + 8 ☐ | 4 🚀 ใน v0.3.1 (3 train #557 + OPS-39 #559); OPS-40 🚀 #562 ใน v0.4.0; 8 ตัวหลัง go-live (รวม OPS-41); 5 ตัวย้ายไปรอบ 55, CORE-99 ย้ายไปรอบ 56 |
| รอบ 55 ก่อนเปิดร้าน | 01, 06, 07 | 🚀 | 7 🚀 (#698–#705; เอกสาร #697, #706) | SEC-2a/2b (ADR-040 accepted 2026-12-01) + 5 task จากรอบ 43; v0.5.2 (#707) |
| รอบ 56 การ์ด flash + บั๊ก UX ลูกค้า | 01, 03, 04, 06 | 🚀 | 18 🚀 (#708–#731; เอกสาร #709) | ADR-041 accepted 2026-12-02; FS-42–44 + 14 task UX (รวม CORE-114 จาก qa #717) + CORE-99 (ย้ายจากรอบ 43); v0.6.0 (#738) |
| รอบ 57 ฟอร์ม RHF + affiliate `product_ids` | 05, 09 | 🚀 | 18 🚀 (#733–#757; เอกสาร #710, #750, #752) | ADR-043 (+ ภาคผนวก ก/ข)/044 accepted 2026-12-02; train R57-a 🚀 v0.6.0; ที่เหลือ 🚀 v0.7.0 (#760) |
| รอบ 58 บั๊กลูกค้าเห็นจาก backlog | 01, 06, 09 | 🚀 | 8 🚀 (#764–#773; เอกสาร #762, #763, #768, #772, #774) | ADR-045 (+ ภาคผนวก ก/ข) accepted 2026-12-07; v0.7.1 (#775) |
| รอบ 59 รหัสผ่าน/เบอร์ + บั๊กลูกค้าเห็น + ตะกร้าผสม + ตรวจสต็อกก่อนตัดเงิน | 01, 02, 03, 06, 07, 09 | 🚀 | 16 🚀 + 3 ✕ (#779–#799; เอกสาร #777, #778, #790, #794, #801) | ADR-047 (+ ภาคผนวก) accepted 2026-12-08; ✕ PAY-35a/35b, FS-45; v0.8.0 (#802) |
| รอบ 60 LINE Login ผ่าน LIFF SDK | 11, 05 | ☑ | 18 ☑ (#805–#822; เอกสาร #804, #823) | ADR-048 accepted 2026-12-12; LINE-N3 ☑ #822; ยังไม่ release — รอ smoke test LINE จริง (Q-R60-C2) |
| รอบ 61 CI นิ่ง + LINE hygiene | 03, 07, 11 | ☑ | 7 ☑ (#825–#831; train #832; เอกสาร #824 + ปิดรอบ) | ADR-049 accepted 2026-12-14; Q-R61-1..5 ตัดสินแล้ว; ยังไม่ release — รอ smoke test LINE จริง (Q-R60-C2) |
| รอบ 62 portal กู้ต่อ LINE + hygiene | 03, 11 | ☑ | 4 ☑ (#836–#839; train #840; เอกสาร #835 + ปิดรอบ) | ไม่มี ADR ใหม่; ยังไม่ release — v0.9.0 รอ smoke test LINE จริง (Q-R60-C2) |

จำนวน task นับจากตารางใน history.md ณ 2026-11-24 (รอบ 44–51 ณ 2026-11-30, รอบ 52–53 ณ 2026-12-01) และตารางรอบ 43 ด้านบน ณ 2026-11-25 (task ที่อยู่หลาย milestone นับที่ milestone หลักของ spec)

## Backlog หลัง v1.0 (owner ตัดสินเลื่อน — ไม่มี AC จนกว่าจะกลับมาทำ)

- **CORE-14e** nonce กันฟอร์ม no-JS ส่งซ้ำ (owner Q-F7 2026-10-27 — กรณี qty สองเท่า; กรณี cart ค้าง 2 ใบ planner รวมเข้า) — spec 01 Open questions รอบ 9
- **OPS-3b** rate limiting (owner Q-O1 2026-10-27) — spec 07 AC-22, ข้อเสนอเดิมใน Q-O1
- **OPS-3c** error tracking Sentry (owner Q-O2 2026-10-27) — spec 07 AC-23, ข้อเสนอเดิมใน Q-O2
- **AF-11** reconcile entry ที่ approve แล้วของ order ที่ยกเลิกแต่ไม่มี reversal (owner Q15 2026-10-27) ·
  dedupe `/affiliate/products` ใน SQL เมื่อแคตตาล็อกใหญ่ (planner, review #122) ·
  entry `pending` ยอดสุทธิ 0 ของ order ที่ยกเลิกค้างและถูกสแกนทุกวัน (planner รอบ 11, review #146)
- **OPS-19** staging load test: burst 500 rps × 60s จริง + p95 < 300ms เป็น gate (owner 2026-11-03, ย้ายจาก AC-2 ของ OPS-4) —
  spec 07 AC-30; ต้องมี ADR staging ก่อน (infra ใหม่)
- **FS-9** ใส่ exclusivity rule ให้ automatic promotion ใหม่อัตโนมัติ (owner 2026-10-27: ไม่ทำใน v1 — admin กด Save ใน widget ของ FS-5 เอง) —
  spec 03 AC-15 (ยกเลิก)
- **resolve-product-ids แบ่งหน้า** `query.graph` ของ option กลางที่ผูกหลายสินค้า (planner รอบ 13, review #200) —
  spec 01 รอบ 13 "ไม่ทำ/ยอมรับ"; ทำเมื่อ option เดียวผูกสินค้าหลักร้อยจริง

## หาหัวข้อเดิม (spec/ADR เก่าอ้างชื่อหัวข้อเหล่านี้ของ ROADMAP)

| หัวข้อเดิมใน ROADMAP | อยู่ที่ |
|---|---|
| บรรทัดสถานะ/ประวัติรายรอบ (รอบ 12–41), "ก่อนเปิดร้านจริง (go-live)" ฉบับเดิม | [`history.md`](roadmap/history.md) หัวข้อ "บันทึกสถานะและประวัติรายรอบ" |
| M0–M7, Admin UI, Release v0.3.0, รอบ 41, รอบ 42 (ฉบับเสนอ) | [`history.md`](roadmap/history.md) ชื่อหัวข้อเดิม |
| "รอบ 42 → release v0.3.1 (รอบปัจจุบัน)" (ตาราง 21 task, merge train, คำตัดสิน) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 42 — ผลจริง" |
| "รอบ 44" … "รอบ 51" (ตาราง task, ไฟล์ร่วม, merge จริง, คำถาม/คำตัดสิน owner ที่ตอบแล้ว) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 44–51" |
| "งาน CI ต่อจากรอบ 51", "รอบ 52 — hotfix v0.4.1 …", "รอบ 53 — อัปเดต Medusa …" (ตาราง task, release v0.4.1/v0.4.2, คำตัดสิน owner) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 52–53" |
| "รอบ 54" (FS-41, CORE-102/103/104, คำตัดสิน owner, release v0.5.0) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 54" |
| "รอบ 55 — ก่อนเปิดร้าน" (SEC-2a/2b, PAY-22/25, CORE-96/97/98, คำตัดสิน owner, release v0.5.1) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 55 — ก่อนเปิดร้าน" |
| "รอบ 56 — การ์ด flash แสดงสินค้า + บั๊ก UX ลูกค้า" (FS-42–44, PAY-29..31, CORE-99/105–114, GB-34, คำตัดสิน owner) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 56 — การ์ด flash แสดงสินค้า + บั๊ก UX ลูกค้า" |
| "รอบ 57 — ฟอร์ม react-hook-form + error รายช่อง, affiliate เลือกรายสินค้า" (SFUI-26a..26o, AF-29..31, บทเรียน, คำตัดสิน owner) | [`history.md`](roadmap/history.md) หัวข้อชื่อเดียวกัน |
| "รอบ 58 — บั๊กลูกค้าเห็น 4 ข้อจาก backlog" (PAY-32..34, CORE-115..117, SFUI-27/28, คำตัดสิน owner) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 58 — บั๊กลูกค้าเห็นจาก backlog" |
| "รอบ 59" (SFUI-29/30, CORE-118..120, PAY-36..38c, EV-29a/b, EV-30, SEC-3, "รอบ 59 — qa ตะกร้าผสม", คำตัดสิน Q-R57-C1..C3/Q-R59-1..6) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 59 — รหัสผ่าน/เบอร์ + บั๊กลูกค้าเห็น + ตะกร้าผสม + ตรวจสต็อกก่อนตัดเงิน" |
| "รอบ 60 — LINE Login ผ่าน LIFF SDK" (ตาราง LINE-1..11, N1–N3, คำตัดสิน Q-R60-1..10/C1/C2) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 60 — LINE Login ผ่าน LIFF SDK (browser + LINE app)" |
| "รอบ 61 — CI นิ่ง + LINE hygiene" (ตาราง OPS-N1, FS-N1, LINE-N4..N8, คำตัดสิน Q-R61-1..5) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 61 — CI นิ่ง + LINE hygiene" |
| "รอบ 62" (ตาราง LINE-N9..N11, FS-N2) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 62 — portal กู้ต่อ LINE + hygiene" |
| "Backlog follow-up" / "หัวข้อ Backlog" | [`followups-archive.md`](roadmap/followups-archive.md) |
| "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31–39)" | [`followups-archive.md`](roadmap/followups-archive.md) ชื่อหัวข้อเดิม |

## ข้อตกลงการทำงานต่อ PR

planner (เฉพาะเมื่อ spec เปลี่ยน) → builder (TDD, worktree) → qa (e2e + evidence) →
reviewer (อิสระ) → session หลัก merge เข้า develop (main เป็นของ owner) → PR ถัดไป
คอลัมน์สถานะอัปเดตโดย session หลัก (builder ห้ามแก้ไฟล์นี้)

แต่ละแถว = 1 PR เข้า `develop` แถวที่ทำคู่ขนานได้มีเครื่องหมาย ∥ และ builder หลายตัวสร้างพร้อมกันได้ ·
กติกา merge/CI/dependency ดู `CLAUDE.md` หัวข้อ "Branching และ PR"
