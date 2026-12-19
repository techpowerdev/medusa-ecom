# QA XP-N14 — PR #894 (head c7072795)

spec: docs/spec/12-affiliate-xendit-payout.md กฎ 37 (+ 31, 33) · AC-412, AC-413, AC-414
สภาพแวดล้อม: prod build (backend NODE_ENV=production build + medusa start, storefront next build + next start), Xendit จำลอง (tools/xendit-mock), key ปลอมตาม ci.yml, ค่าธรรมเนียม 15

| AC | Result | Evidence |
|----|--------|----------|
| AC-412 | pass | unit limits / approve-affiliate-withdrawal / xendit-mock / affiliate-withdrawal-review 93/93 · e2e qa: ธนาคารสุทธิ ฿700,000 พอดีมีปุ่ม +฿0.01 ขึ้น notice; PromptPay เปิด dialog แล้วแอดมินเปลี่ยนเป็นธนาคาร → ยืนยันถูกปฏิเสธ ไม่สร้าง payout; approve ใช้ destination ก่อน payout_info (700,000.01 → 400 AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM, 700,000 → 200) · 01-ac412-switch-to-bank-dialog-375.png (integration http ตาม CI) |
| AC-413 | pass | Vitest withdraw-card 45/45 · e2e xp-9 7/7 · e2e qa: ธนาคาร ฿2,000,100 notice "(สูงสุด ฿700,000)" ที่ 375/1280 ไม่มีปุ่ม; PromptPay ฿1,000,000 มีปุ่ม ไม่มี notice สุทธิ ฿999,985; dialog ฿530 → entry เพิ่มจนเกินเพดาน → notice ใน dialog ข้อความเดียวกับการ์ด ปุ่มยืนยัน disabled · 02-ac413-bank-above-maximum-375.png, 03-ac413-promptpay-1m-dialog-375.png, 04-ac413-dialog-notice-375.png |
| AC-414 | pass | e2e xp-8b 6/6 · e2e qa (lng=en, th): PromptPay สุทธิ ฿1,000,000 → เปลี่ยนเป็นธนาคาร → Approve (dblclick = POST 1 ครั้ง) → toast payouts.errors.aboveMaximum แทน 700000, แถวยังรออนุมัติ, destination/approved_at = null, mock total_creates ไม่เพิ่ม; เปลี่ยนกลับเป็น PromptPay → Approve → กำลังโอน (mock +1) · 05-ac414-admin-toast-th.png |

e2e อื่นที่อ้างหน้า/testid เดียวกัน: admin-row-menu-escape, admin-row-menu-return-focus, admin-table-long-text, affiliate-admin-payout-create, affiliate-admin-payouts, affiliate-admin-row-actions — 27/27 pass

## negative / edge (ตรวจเพิ่ม)
| กรณี | ผล |
|------|----|
| ธนาคาร สุทธิ ฿700,000 พอดี / ฿700,000.01 | pass — มีปุ่มถอน / notice above_maximum ไม่มีปุ่ม |
| PromptPay เปิด dialog ค้าง แอดมินเปลี่ยนเป็นธนาคาร แล้ว dblclick ยืนยัน | pass — server action 1 ครั้ง, notice above_maximum มีเพดาน ฿700,000, error คู่ถูกซ่อน (กฎ 33(a)), ปุ่มยืนยัน disabled, ไม่มี payout |
| payout_info ไม่พร้อม (ไม่มี bank_code) ยอด ฿2,000,100 | pass — notice payout_info มาก่อน above_maximum (กฎ 26) |
| PromptPay ฿1,000,000 ยืนยัน dblclick → แอดมินอนุมัติ | pass — คำขอ 1 รายการ สุทธิ 999,985 → processing, mock create +1 |
| approve เกินเพดานยิงพร้อมกัน 2 ครั้ง | pass — 4xx ทั้งคู่ ไม่เรียก Xendit |
| payout มี destination ธนาคารแล้ว + payout_info PromptPay | pass — ตัดสินด้วย destination (กฎ 8) |
| mock POST /v3/payouts SWIFT 70,000,000/70,000,001 สตางค์, MOBILE_NO 200,000,000/200,000,001 | pass — 2xx / 400 INVALID_VALUE_ERROR |
| ข้อความไทยที่ 375 | pass — ไม่ล้นแนวนอน, "฿700,000" บรรทัดเดียว (วัดด้วย Range), ตัดที่ขอบคำ, ไม่มี pageerror ทั้ง portal และ admin |

## defect
- ไม่มี defect ที่ต้องแก้ก่อน merge
- N1 (ถ้อยคำ admin): toast แสดงเพดานเป็นเลขดิบ "700000 บาท"/"700000 THB" ไม่มีตัวคั่นหลักพัน ขณะที่ตารางแสดง "฿1,000,015.00" — ตรงกฎ 37e/AC-414 แต่อ่านยาก ให้ planner พิจารณา getLocaleAmount
- N2 (เดิม ไม่ใช่ของ PR นี้): error amount_changed ที่ 375 ตัด "ตรวจ / สอบ" ข้ามบรรทัด

screenshot ไม่มีเลขบัญชีเต็ม อีเมล หรือ token
