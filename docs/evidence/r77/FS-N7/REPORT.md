# QA FS-N7 — PDP ไม่เด้งกลับขึ้นบนหลังใส่ `?v_id=` (spec 03 กฎ 60, AC-714–715) · PR #1154
prod build ของ #1155 head fb270c26 (รวม #1153/#1154) เทียบ develop 878cc136

| AC | Result | Evidence |
|----|--------|----------|
| AC-714 | pass | `fs-n7-pdp-vid-no-scroll` ผ่านบน PR ล้มบน develop 3/3 (scrollY 1794 → 0) · QA เปิดหน้าแล้วเลื่อนลงทันที ที่ 375/390 × CPU throttle ×4/×6 × (สินค้าแฟลช, t-shirt) × 3 รอบ: PR เด้ง 0/24 ครั้ง `mobile-cart-button` อยู่ทุกครั้ง; develop เด้งขึ้นบนสุด 23/24 ครั้ง · ac714-pr-375-cpu6-scroll-kept.png, ac714-develop-375-cpu6-jumped-top.png |
| AC-715 | pass | `fs-33-pdp-regular-price` (a)–(d) 375/1280 ผ่าน · เปลี่ยน variant 4 แบบ: `v_id` ราคาปกติ ราคาแฟลช และปุ่มเพิ่มลงตะกร้าตรง variant · เพิ่มลงตะกร้าได้ variant ที่เลือก · reload ด้วย `v_id` ได้ variant นั้น · Back/Forward ไม่ติดลูป · core-25 e2e ผ่าน |

Edge: `?v_id=variant_bogus` fallback เป็นตัวแรก ไม่วนลูป (ทั้ง PR/develop) · คลิก option สลับเร็ว 5 ครั้ง URL ตรงอันสุดท้าย `history.length` ไม่เพิ่ม
CI artifact: `e2e-evidence-<i>`
