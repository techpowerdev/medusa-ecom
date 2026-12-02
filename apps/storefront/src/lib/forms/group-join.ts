import * as z from "zod/mini"

import { valueMissingMessage } from "@lib/util/field-validation"
import { groupJoinActionMessage } from "@lib/util/group-join-error"
import { MAX_LINE_ITEM_QUANTITY } from "@lib/util/pending-add-to-cart"

// SFUI-26l (spec 09 กฎ 107a; ADR-043): schema ของชุดช่องเข้าร่วมกลุ่ม (`group-join.tsx`) — action รับ object (ไม่มี server action ที่อ่าน FormData)
// จึงใช้ฝั่ง client อย่างเดียวผ่าน `useForm` + `zodResolver`; ข้อความชุดเดียวกับกฎ 97

const QUANTITY_LABEL = "จำนวน"
/** ข้อความ fallback ของ `fieldErrorMessage` (`<label>ไม่ถูกต้อง`) — ช่องตัวเลข min 1 ที่ค่าไม่อยู่ในช่วง */
const QUANTITY_INVALID = `${QUANTITY_LABEL}ไม่ถูกต้อง`

/** ข้อความเดิมของ `group-units-limit` (SFUI-21d) */
export const unitsLimitMessage = (maxUnitsPerPerson: number, units: number) =>
  `เลือกได้สูงสุด ${maxUnitsPerPerson} ชิ้นต่อคน (เลือกแล้ว ${units} ชิ้น)`

/** ช่องตัวเลขว่าง = NaN (`valueAsNumber`) → กรุณากรอกจำนวน; นอก 1..MAX_LINE_ITEM_QUANTITY หรือไม่เป็นจำนวนเต็ม → จำนวนไม่ถูกต้อง */
const quantity = z
  .number({ error: valueMissingMessage(QUANTITY_LABEL) })
  .check(z.int(QUANTITY_INVALID), z.minimum(1, QUANTITY_INVALID), z.maximum(MAX_LINE_ITEM_QUANTITY, QUANTITY_INVALID))

export const groupJoinSchema = (maxUnitsPerPerson: number | null) =>
  z.object({
    // ตัวเลือก variant + จำนวนก่อนกดเพิ่มในรายการ — ค่าใน RHF แต่ไม่ตรวจตอน join (กฎ 107a)
    options: z.record(z.string(), z.optional(z.string())),
    quantity: z.number(),
    selection: z.array(z.object({ variant_id: z.string(), quantity })).check(
      z.minLength(1, groupJoinActionMessage("empty_cart")),
      z.superRefine((items, ctx) => {
        const units = items.reduce((sum, i) => sum + i.quantity, 0)
        if (maxUnitsPerPerson && units > maxUnitsPerPerson) {
          ctx.addIssue({ code: "custom", message: unitsLimitMessage(maxUnitsPerPerson, units) })
        }
      })
    ),
    address_id: z.string().check(z.minLength(1, valueMissingMessage("ที่อยู่จัดส่ง", "select"))),
    shipping_option_id: z.string().check(z.minLength(1, valueMissingMessage("วิธีจัดส่ง", "select"))),
  })

export type GroupJoinValues = z.input<ReturnType<typeof groupJoinSchema>>
