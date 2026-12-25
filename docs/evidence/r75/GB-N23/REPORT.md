# QA GB-N23 — หน้ารายการกลุ่ม `/<cc>/group-buy/<campaign_id>` (PR #1116)
spec 04 "Follow-up r75" กฎ 76–77 · ตรวจบน prod build ของ branch (head 00f139ff9) · ลูกค้าทั้ง login และไม่ login

| AC | Result | Evidence |
|----|--------|----------|
| AC-618 | pass | unit `src/gb-n23-group-list.test.ts` (vitest ผ่าน) |
| AC-619 | pass | unit `src/gb-n23-group-list-page.test.tsx` + e2e `AC-619 แคมเปญที่ไม่มีอยู่ → หน้า 404` (404) + sold-out-390.png |
| AC-620 | pass | e2e `gb-n23-group-list.spec.ts` 390/1280 — after-390.png, after-1280.png (ก่อน = 404: before-390.png, before-1280.png) |

## กรณีขอบ (qa — นอก spec, ผ่านทั้งหมด)
| กรณี | ผล |
|------|----|
| แคมเปญ sold_out (390, ไม่ login) | `group-list-sold-out` แถวทั้งหมด `sold_out` ไม่มีลิงก์เข้าร่วม/ปุ่มสร้างทีม ยังเห็นความคืบหน้า — sold-out-390.png |
| ไม่มีกลุ่มรับ (320) | `group-list-empty` ไม่เลื่อนแนวนอน |
| กลุ่มที่ร้านปิดก่อน / ครบเป้า | ไม่แสดงในรายการ |
| ลูกค้าอยู่กลุ่ม A | A `mine` ลิงก์ "ดูกลุ่มของคุณ", B `other_group` ไม่มีลิงก์ + `group-list-in-other-group`; ไม่ login = joinable ทั้งคู่ |
| ลูกค้าออกจากกลุ่ม / กลุ่มของตนถูกร้านปิดก่อน | ไม่ถือว่าอยู่กลุ่มอื่น หน้าแสดง joinable ตรงกับ backend (join 201) |
| สินค้าไม่ขายในร้าน | `group-product-unavailable` ไม่มีลิงก์เข้าร่วม |
| แคมเปญจบแล้ว / หมดเวลา / ไม่มีจริง | 404 |
| นับถอยหลังต่อกลุ่ม | 01:59:59/04:59:59 → 01:59:58/04:59:58 (ลดจริง ไม่เท่ากัน) |
| คลิกเข้า /g/ | ไม่ login → หน้า login; login → เข้าร่วมได้ (dblclick = membership 1 รายการ) |

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>`
