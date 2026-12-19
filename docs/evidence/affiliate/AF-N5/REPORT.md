# รายงาน QA — AF-N5 (PR #858)

Spec: `docs/spec/05-affiliate.md` หัวข้อ "Follow-up AF-N5" (กฎ 57, 57a, 58; AC-392, AC-393)
ทดสอบบน prod build (`NODE_ENV=production pnpm --filter backend build` + `medusa start`) commit `9be985c54` (sync `develop` แล้ว)
DB/Redis แยกของ qa · admin ล็อกอินด้วย `loginAdmin`/`adminHeaders` · admin `lng=en` และ `lng=th`

| AC | Result | Evidence |
|----|--------|----------|
| AC-392 | pass | ac392-en-b-conflict-toast.png, ac392-th-b-conflict-toast.png, legacy-rename-ok.png; `e2e/af-n5-program-conflict.spec.ts` ผ่าน |
| AC-393 | pass | ผลทดสอบ API (ตารางด้านล่าง) — เป็นการตรวจ API ล้วน ไม่มีหน้าจอ |

## e2e ของ PR (path เต็ม, chromium, workers=1)
| ไฟล์ | ผล |
|------|----|
| `e2e/af-n5-program-conflict.spec.ts` (AC-392) | ผ่าน 1/1 |
| `e2e/af-31-program-products.spec.ts` (AC-277 (1)–(8), รวม scope ว่าง error และกดซ้ำได้ POST 1 ครั้ง) | ผ่าน 2/2 |
| `e2e/affiliate-admin-programs.spec.ts` (AC-42) | ผ่าน 1/1 |

## สถานการณ์จากมุมผู้ใช้ (qa ทดสอบเพิ่ม)
| สถานการณ์ | ผลที่คาด | ผลจริง |
|-----------|----------|--------|
| แอดมิน A และ B เปิด Drawer แก้โปรแกรมเดียวกัน (2 browser context) แล้ว A แก้ค่าคอมเป็น 7 และกดบันทึก | 200, Drawer ปิด | 200, Drawer ของ A ปิด |
| จากนั้น B แก้ชื่อแล้วกดบันทึก (`lng=en`) | 409 `AFFILIATE_PROGRAM_CHANGED`, toast `programForm.conflict` (en), Drawer ยังเปิด, ค่าที่ B แก้ยังอยู่ | ตามที่คาด — ac392-en-b-conflict-toast.png |
| เหมือนกันแต่ `lng=th` | toast ภาษาไทย "โปรแกรมนี้ถูกแก้ไขโดยผู้อื่นแล้ว ปิดแล้วเปิดแก้ไขใหม่เพื่อโหลดค่าล่าสุด" (ผ่าน regex อักษรไทย) | ตามที่คาด — ac392-th-b-conflict-toast.png |
| ค่าใน DB หลัง B ได้ 409 | ชื่อเดิม + ค่าคอม 7 (ของ A) | ตามที่คาด |
| B ปิด Drawer (กด Leave) แล้วเปิด Edit ใหม่ | เห็นค่าคอม 7 ของ A แก้ชื่อแล้วบันทึกได้ 200 | ตามที่คาด (ชื่อของ B + ค่าคอม 7) |
| B กดบันทึกครั้งที่ได้ 409 | POST 1 ครั้ง | 1 ครั้ง |
| ดับเบิลคลิก Save ในฟอร์มแก้ | POST 1 ครั้ง ได้ 200 | 1 ครั้ง, 200 |
| โปรแกรมเดิม (`updated_at` ความละเอียด µs ที่ตั้งตรงด้วย SQL) แก้ชื่อผ่าน UI | 200 (ไม่ติด 409 ผิดๆ) | 200 — legacy-rename-ok.png |

## API (AC-392 / AC-393)
| กรณี | ผลที่คาด | ผลจริง |
|------|----------|--------|
| update 2 request พร้อมกันด้วย `expected_updated_at` เดียวกัน (ทำซ้ำ 5 รอบ) | 200 + 409 ทุกรอบ, ค่าที่เก็บเป็นของ request ที่ได้ 200 | 200 + 409 ครบ 5/5, code `AFFILIATE_PROGRAM_CHANGED`, ค่าที่เก็บตรงกับ request ที่ได้ 200 |
| `expected_updated_at` เป็นค่าเก่า | 409 ไม่เขียน | 409 |
| ไม่ส่ง `expected_updated_at` | 200 | 200 |
| `expected_updated_at: "not-a-date"` | 400 | 400 |
| สร้างด้วย scope `{}`, `{all:false}`, `all:false` + ทุกรายการว่าง, `{variant_ids:[]}` | 400 และไม่มีโปรแกรมถูกสร้าง | 400 ทั้ง 4 แบบ, จำนวนโปรแกรมไม่เปลี่ยน |
| แก้ด้วย scope ว่างชุดเดียวกัน | 400 และ scope เดิมคงอยู่ | 400, scope ยังเป็น `{all:true}` |
| สร้างและแก้ด้วย `variant_ids` อย่างเดียว | 200 | 200 ทั้งสร้างและแก้ |

## Edge case / ข้อสังเกต (นอก spec)
- `expected_updated_at: null` หรือ `0` ได้ **409** (`z.coerce.date()` แปลงเป็น epoch) ไม่ใช่ 400 และไม่ถือเป็น "ไม่ส่ง" — ไม่ขัด spec (ระบุว่าเป็นวันที่ ISO, ไม่บังคับ) แต่ถ้าต้องการให้ชัดควรให้ null = 400
- screenshot `01-conflict-toast.png` ของ spec builder ถ่ายตอน toast ยังเลื่อนเข้าไม่เสร็จ — แทนด้วย ac392-en-b-conflict-toast.png ซึ่งถ่ายหลัง animation จบ

## Defect
ไม่พบ
