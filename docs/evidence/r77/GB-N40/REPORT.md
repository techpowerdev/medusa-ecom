# QA GB-N40 — hygiene หน้ากลุ่มหลัง r77 (spec 04 กฎ 93, AC-725–729) · PR #1160
prod build ของ #1161 head 2a2cea6a (มีโค้ด #1160) เทียบ develop 60e9f26a (ไม่มีภาพ)

| AC | Result | Evidence |
|----|--------|----------|
| AC-725 | pass | e2e `gb-n27-group-campaign-ended` ผ่าน (390/1280 + 404) |
| AC-726 | pass | unit `gb-n26-group-page-edge` · access log backend ตอนเปิด `/th/g/<token>`: แคมเปญปิดแล้ว PR ยิง `memberships` 0 ครั้ง (develop 1) · แคมเปญ live ยิง `customers/me` 1 + `memberships` 1 เหมือนเดิม |
| AC-727 | pass | e2e `gb-n32` (AC-703 + AC-727) · indicator: PR ไม่ reduce = `all`, reduce = `none` (develop reduce ยัง `all`) |
| AC-728 | pass | unit `gb-n23-group-list-page` + `group-join.test` (vitest 5 ไฟล์ 73 test) |
| AC-729 | pass | e2e `gb-n13-static-card-group-price`, `gb-n14`, `gb-n24-home-group-card`, `group-buy-home-campaigns` ผ่าน |

- Regression: gb-n23, gb-n26, group-buy-group-page, group-buy-join, group-buy-not-started, sfui-26l — รวม 68 passed, 2 skipped
- ข้อสังเกต: หน้าแคมเปญที่ปิดยังเห็น `GET /store/customers/me` 1 ครั้งจาก layout หลัก (ทุกหน้าเรียก — develop เหมือนกัน) ตัวหน้าไม่เรียกแล้วตามกฎ 93d
CI artifact: `e2e-evidence-<i>`
