# QA SFUI-N12 — focus คงในช่องค้นหาหลังค้นคำใหม่ (PR #1034)
spec: `docs/spec/09-storefront-shadcn-ui.md` กฎข้อ 126, AC-546 (Q-R68-2 = ก) · head `c39a5ebf` · prod build (`medusa start` + `next start`, Stripe key ปลอม) · 375 / 1280 · เทียบ develop `daaf2146`

| AC | Result | Evidence |
|----|--------|----------|
| AC-546 | pass | `n12-focus-after-search-1280.png` |
| AC-546 (no-JS — AC-514 (3)/AC-60 (2)) | pass | `n12-nojs-375.png` |
| regression AC-514 (5) | pass | 49/50 (`core-50` AC-145 1280 ✕ ตาม spec ไม่ใช่ defect) |

## ตรวจจากมุมผู้ใช้ (คีย์บอร์ดอย่างเดียว)
- โหลด /th/search ครั้งแรก: focus อยู่ที่ body (ไม่ autoFocus) Tab 5 ครั้ง (375) / 6 ครั้ง (1280) ถึงช่องค้นหา
- พิมพ์ shirt + Enter: หลังผลขึ้น focus ยังอยู่ที่ `search-query-input` ค่า "shirt"
- Ctrl/Cmd+A พิมพ์ pants + Enter: focus ยังอยู่ที่ช่อง ค่า "pants" พิมพ์ต่อได้ทันที — บน develop test เดียวกันล้ม (focus ไม่อยู่ที่ช่อง)
- พิมพ์คำใหม่ค้าง ("pants-typed") แล้ว Back: ช่องกลับเป็น "shirt"; Forward ได้ "pants"; Back สองครั้งกลับ /th/search ช่องว่าง
- เปิด `?q=shirt` ตรงๆ และ reload: ไม่ autoFocus ค่าในช่อง "shirt"
- ปิด JS: ฟอร์ม GET ไป `?q=shirt` มีผลค้นหา ไม่มี aria-busy/spinner

## Edge
- คำไทย อักขระพิเศษ คำว่าง และค้นคำเดิม: focus ยังอยู่ที่ช่อง ค่าตรงกับ URL
- ค้นจาก drawer ใน header ขณะอยู่ `/search?q=shirt` ด้วย "pants": ช่องบนหน้าเปลี่ยนเป็น "pants" ตาม URL (ไม่ remount แต่ sync ค่า) หลัง drawer ปิด focus กลับ `nav-search-button` ตามพฤติกรรม Sheet
- "  shirt  " (ช่องว่างหน้า/หลัง): URL เก็บช่องว่าง server trim ช่องแสดง "shirt" เหมือน develop

## Defects
ไม่พบ

## ข้อสังเกต (review #1034 — follow-up)
- ถ้ากดปุ่ม `search-submit` เอง (เมาส์ หรือ Tab ไปที่ปุ่มแล้ว Enter) focus หลุดไป body เพราะปุ่ม disabled ระหว่าง pending (พฤติกรรมเดิม นอก AC-546)

## Screenshot
- `n12-focus-after-search-1280.png`
- `n12-nojs-375.png`

CI artifact: `e2e-evidence-<i>` ของ run train
