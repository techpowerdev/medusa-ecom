import { z } from "@medusajs/framework/zod"

// AF-N6/AF-N7 (spec 05 กฎ 59–60), GB-N8 (spec 04 กฎข้อ 61): วันเวลาใน body ของ admin route รับเฉพาะ string ISO 8601 ที่มี Z
// หรือ offset แบบมี colon (เช่น +07:00) แล้วแปลงเป็น Date — ตัวแปลงแบบ coerce เดิมรับ null/ตัวเลข/boolean เป็น epoch/วันที่
// และวันที่ล้วน/ไม่มี offset ที่ตีความกำกวม; ไฟล์นี้ import zod ของ framework — ห้าม import จาก src/admin/** (bundle ของ admin)
export const isoDateTime = z.iso.datetime({ offset: true }).transform((value) => new Date(value))
