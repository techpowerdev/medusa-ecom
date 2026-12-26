# QA GB-N26 — หน้า `/<cc>/g/<token>` กรณีขอบ (spec 04 กฎ 80, AC-626–628) · PR #1121

ตรวจที่ head 7ef9c20b (sync develop 577ea7b5) บน prod build เทียบกับ develop ใช้ backend เดียวกัน ทั้งไม่ login และ login · viewport 320/390/1280

| AC | Result | Evidence |
|----|--------|----------|
| AC-626 | pass | unit `src/gb-n26-group-page-edge.test.tsx` 10/10 (closed_early, sold_out/full/target_reached/other_group, mine+full มีฟอร์ม, ลิงก์เฉพาะแคมเปญ live) · after-closed-early-390.png |
| AC-627 | pass | e2e `e2e/gb-n26-group-page-edge.spec.ts` 390+1280 ผ่าน · after-closed-early-390.png, after-other-group-1280.png (ก่อน: before-closed-early-390.png, before-other-group-1280.png) |
| AC-628 | pass | unit 3/3 (ว่าง → `group-product-unavailable`, reject → `group-product-load-error`, ไม่มีฟอร์ม) + e2e ของ qa: สินค้า draft → ข้อความบน `/g/` และหน้ารายการ ไม่มีฟอร์ม/ลิงก์ join |

## ตรวจจากมุมลูกค้า (เทียบ develop)
| กรณี | develop | PR |
|------|---------|----|
| admin fail กลุ่มก่อน ends_at | "กลุ่มไม่ครบเป้าหมาย" | "ร้านปิดกลุ่มนี้ก่อนกำหนด" + `data-closed-early` + ลิงก์ดูกลุ่มอื่น → หน้ารายการ (ไม่ใช่ 404) |
| กลุ่มหมดเวลาเอง (failed หลัง ends_at) | "กลุ่มไม่ครบเป้าหมาย" | ข้อความเดิม ไม่มี `data-closed-early` + ลิงก์ (แคมเปญยัง live) |
| กลุ่มเต็ม (max_people_per_group) | มีฟอร์ม join | `full` "กลุ่มนี้เต็มแล้ว" ไม่มีฟอร์ม |
| แคมเปญ sold_out (max_total_orders) | มีฟอร์ม join | `sold_out` ไม่มีฟอร์ม |
| ลูกค้าอยู่กลุ่ม A เปิดกลุ่ม B | มีฟอร์ม join | `other_group` ไม่มีฟอร์ม; กลุ่ม A ของตัวเองยังมีฟอร์ม; ไม่ login → ไม่ซ่อน |
| pool ครบเป้า | backend ตั้ง succeeded ทันที → ไม่มีฟอร์ม | เหมือนเดิม + ลิงก์ดูกลุ่มอื่น |
| แคมเปญจบ (ended + ends_at ผ่าน) | ไม่มีลิงก์ | ไม่มีลิงก์ (ไม่พาไป 404) |
| สินค้าไม่เปิดขาย | ไม่มีสินค้า/ฟอร์ม/ข้อความ | "สินค้านี้ยังไม่เปิดขายในประเทศที่คุณเลือก" |
| กลุ่มเต็มระหว่างเปิดหน้าค้างแล้วกด join | 409 ไทยแสดง ปุ่มยังอยู่ | 409 "กลุ่มนี้เต็มแล้ว" คงอยู่หลังหน้า render ใหม่ (`full`, ปุ่มหาย) · after-full-409-390.png |
| หน้ารายการกลุ่ม (GB-N23) | 2 แถว | 2 แถว ทำงานเหมือนเดิม |
| 320/390/1280 | — | ไม่เลื่อนแนวนอนทุกกรณี (scrollWidth − innerWidth = 0) |

regression: gb-n23-group-list, group-buy-group-page, group-buy-join (รวม 409 race), sfui-26l-group-join-layout, group-buy-not-started — 21/21 ผ่าน

## Negative/edge (นอก spec)
- กลุ่มเต็ม/สิทธิ์หมด/สินค้าไม่ขาย ยังแสดงลิงก์แชร์ (กฎ 29e ซ่อนเฉพาะไม่ open/หมดเวลา) — ข้อสังเกต UX
- หลัง 409 ข้อความ "กลุ่มนี้เต็มแล้ว" แสดงสองที่ (`group-join-unavailable` + `group-join-error`) — ข้อสังเกต UX
- แคมเปญ admin ตั้ง ended แต่กลุ่มยัง open → หน้าแสดงฟอร์ม join (develop เหมือนกัน); join ได้ 400 `not_allowed`
- ถอดสินค้าออกจาก sales channel แล้ว `/store/products` ยังคืนสินค้า (Medusa 2.23.1) — e2e ของ qa ใช้ draft แทน
