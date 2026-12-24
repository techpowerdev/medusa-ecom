# QA — CORE-N24 ฟอร์มขอคืนบังคับเลือกเหตุผล (PR #1076)

spec: `docs/spec/01-core-medusa.md` กฎข้อ 204 / AC-575 · head `2288cdf5` · prod build (backend `medusa start`, storefront `next start`)
order ทดสอบจ่ายด้วย manual payment ของ seed (`pp_system_default`) แล้ว fulfill + ship ผ่าน admin API (ไม่ใช้ Stripe) · เหตุผลไทย 5 ข้อจาก migration script ของ CORE-N23

| AC | Result | Evidence |
|----|--------|----------|
| AC-575 (204a) ตัวเลือกเหตุผล = เหตุผลไทย 5 ข้อ (390, 1280) | pass | 01-reason-options-390.png |
| AC-575 (204a) จำนวน 1 แต่ไม่เลือกเหตุผล → `return-item-reason-error` "กรุณาเลือกเหตุผลการคืน" ใต้ช่อง, `aria-invalid="true"`, `aria-describedby` ชี้ error, focus ที่ช่องเหตุผล, ไม่มี POST ของ server action, admin ไม่มี return (390, 1280) | pass | 02-reason-error-390.png |
| AC-575 (204a) หลายแถว: แถวที่มีเหตุผลไม่มี error, แถวที่ไม่มีเหตุผลมี error และได้ focus; แถวที่จำนวน 0 ไม่บังคับเหตุผล (390, 1280) | pass | 03-multirow-error-1280.png |
| AC-575 เลือกเหตุผลแล้ว error หาย → ส่งสำเร็จ (`order-return-success`) และมี return 1 รายการ (390, 1280) | pass | 04-success-1280.png |
| 204c ลบ return reason ทั้งหมดผ่าน admin → ไม่มีช่องเหตุผล, ส่งได้โดยไม่ต้องเลือก (390, 1280) | pass | 05-no-reasons-390.png |
| ใช้คีย์บอร์ดอย่างเดียว: ส่ง → error + focus ช่องเหตุผล → เลือก → ส่งสำเร็จ (390, 1280) | pass | e2e QA-3 (12/12 passed) |

## negative / edge case
| กรณี | ผล |
|------|----|
| 204b server: ดัดแปลง request ให้ reason เป็น id ปลอม | pass — server คืน `fieldErrors` แสดงข้อความใต้ช่อง ไม่สร้าง return |
| 204d ไม่เลือกสักชิ้น | pass — `return-error` ข้อความเดิม ไม่มี reason-error |
| กดส่งสองครั้งติดกัน (dblclick) | pass — return 1 รายการ |
| e2e เดิมที่ PR แก้ (sfui-25b, core-20c, core-20d, core-55, core-71) บน prod build | pass 9/9 |

ภาพไม่มีอีเมลหรือข้อมูลลูกค้า · Playwright HTML report และ trace ของ test ที่ล้มดูได้ใน CI artifact `e2e-evidence-<i>`
