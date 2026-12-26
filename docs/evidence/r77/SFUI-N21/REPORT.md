# QA SFUI-N21 — hygiene หน้าร้านหลัง r77 (spec 09 กฎ 135, AC-730–734) · PR #1161
prod build head 2a2cea6a (stack มี #1160) เทียบ develop 60e9f26a · LINE mock + `NEXT_PUBLIC_LIFF_STUB=true` แบบ CI

| AC | Result | Evidence |
|----|--------|----------|
| AC-730 | pass | ac730-customer-unlink-focus-390.png, ac730-customer-unlink-focus-1280.png, ac730-affiliate-unlink-focus-1280.png · e2e `line-7`/`line-8b` 12/12 · unit `sfui-n20-line-unlink-dialog-focus` · PR focus ไป `line-link-success` (develop ตก `BODY`) · "ไม่ยกเลิก"/Esc คืน focus `line-unlink-button` · คีย์บอร์ด `:focus-visible` มี ring · ไม่ล้น |
| AC-731 | pass | static unit `sfui-n21-button-wrapper` (ล้มบน develop) · computed style 28 property ของปุ่มทุกตัวใน login/register/account/profile/side-menu/search/affiliate ที่ 390/1280 ต่างแค่ `transition-property` · hover/focus เท่า develop · คลิกทำงานทุกปุ่ม |
| AC-732 | pass | e2e `sfui-n18-button-loading-transition`, `sfui-26g-discount-field-error`, `sfui-n19-footer-long-collection` ผ่าน |
| AC-733 | pass (unit) | unit `sec-1-stripe-key-out-of-trace` 14/14 (describe SFUI-N21) · `pay-27` (j) รอ CI (ไม่มี Stripe key ในเครื่อง) |
| AC-734 | pass | e2e `sfui-n21-pdp-variant-gallery` 390/1280 · เปลี่ยนสี/ไซซ์แล้ว `v_id` เปลี่ยน gallery render ได้ |

- Edge: dblclick ยืนยันยกเลิกเชื่อม → server action 1 ครั้ง
- Regression: `sfui-19-button-size`, `sfui-21d-alert`, `core-79`, `core-102`, `core-103` ผ่าน
- ข้อสังเกต a11y: `line-link-success` เป็น `role="alert"` และรับ focus — วัดแล้ว aria-hidden ของ Radix หายหลัง focus ~15ms น่าจะประกาศครั้งเดียว ยังไม่ทดสอบ VoiceOver/NVDA จริง (follow-up)
CI artifact: `e2e-evidence-<i>`
