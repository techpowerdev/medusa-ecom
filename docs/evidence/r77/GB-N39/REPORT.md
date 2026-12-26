# QA GB-N39 — หน้า `/g/` ของแคมเปญที่ไม่ live (spec 04 กฎ 89, AC-693–694) · PR #1144
prod build (backend `NODE_ENV=production`, storefront `next build/start`) ห่าง develop 0 commit · owner Q-GB-N39 (2026-12-26)

| AC | Result | Evidence |
|----|--------|----------|
| AC-693 | pass | unit `src/gb-n26-group-page-edge.test.tsx` + `group-join.test.tsx` 50/50 · QA e2e: แคมเปญ live แต่ `sold_out` ยังมีนับถอยหลัง, progress, `data-reason="sold_out"` ไม่ขึ้นหน้าสิ้นสุด · แคมเปญยังไม่เริ่ม แสดง `group-starts-at` · qa-sold-out-live-390.png |
| AC-694 | pass | e2e ของ PR `gb-n27`/`gb-n26`/`group-buy-join` 12/12 (gb-n27 repeat 4 รอบผ่าน) · QA e2e 9/9: แอดมินปิดก่อน `ends_at` ที่ 320/390/1280 ทั้งไม่ login และสมาชิกที่จ่ายแล้ว · แคมเปญเลย `ends_at` ทั้งไม่ login และสมาชิก · มีแค่ h1, สินค้า, "แคมเปญนี้สิ้นสุดแล้ว", ลิงก์ "ดูหน้าสินค้านี้" (ไปหน้าสินค้าถูก) · ไม่มี testid ของกลุ่มทั้ง 11 ตัว · ไม่ล้นแนวนอน · `/th/group-buy/<id>` 404 ทั้ง ended และหมดเวลา · หน้าแรกหลัง cache ไม่มีการ์ดสองแคมเปญนี้ (การ์ด sold_out ยังอยู่) · qa-admin-ended-320.png, qa-admin-ended-1280.png, qa-admin-ended-member-390.png |

## Negative/edge
- POST `/store/group-buy/groups/<token>/join` บนแคมเปญ ended → 404 `not_found`
- view ส่ง `campaign.live=false` ไม่ส่ง status ดิบ · token มั่ว → 404
- ข้อสังเกต: `gb-n27` ใช้ `toHaveURL(/…/products/<handle>$/)` แต่หน้าสินค้าเติม `?v_id=` หลัง hydrate — อาจ flaky (follow-up)

CI artifact: `e2e-evidence-<i>`
