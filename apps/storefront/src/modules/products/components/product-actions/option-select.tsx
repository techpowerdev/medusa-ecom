import { HttpTypes } from "@medusajs/types"
import { cn } from "@/lib/utils"
import { sortOptionValues } from "@lib/util/option-value-order"
import React, { useId } from "react"

type OptionSelectProps = {
  option: HttpTypes.StoreProductOption
  current: string | undefined
  updateOption: (title: string, value: string) => void
  title: string
  name: string
  disabled: boolean
  "data-testid"?: string
}

const OptionSelect: React.FC<OptionSelectProps> = ({
  option,
  current,
  updateOption,
  title,
  name,
  "data-testid": dataTestId,
  disabled,
}) => {
  // SFUI-N23 (spec 09 กฎ 136): ตาม rank ที่ admin ตั้ง แล้วตามตัวเลข (กฎ 136b) — เดิมตามลำดับที่ API คืน (ไม่การันตี)
  const filteredOptions = sortOptionValues(option.values).map((v) => v.value)
  // SFUI-N24 (spec 09 กฎ 137): id ของ radio = useId ของชุดนี้ + ลำดับปุ่ม — ไม่ซ้ำแน่นอนทั้งในชุดและข้ามชุด (PDP + แถบมือถือ)
  // เดิมสร้างจากข้อความของค่าแล้วแทนอักขระที่ไม่ใช่ A-Za-z0-9_- ด้วย "-" → ค่าไทยยาวเท่ากัน ("แดง"/"ฟ้า") id ชน
  // label (htmlFor) ทุกปุ่มชี้ radio ตัวแรก กด "ฟ้า" แล้วได้ "แดง" (qa #1169 D2)
  const baseId = useId()

  return (
    <fieldset className="flex flex-col gap-y-3" disabled={disabled}>
      <legend className="text-sm mb-3">เลือก {title}</legend>
      <div
        className="flex flex-wrap justify-between gap-2"
        data-testid={dataTestId}
      >
        {filteredOptions.map((v, i) => {
          const id = `${baseId}-${i}`
          return (
            <div key={v} className="flex-1">
              <input
                type="radio"
                id={id}
                name={name}
                value={v}
                checked={v === current}
                onChange={() => updateOption(option.id, v)}
                className="peer sr-only"
              />
              {/* SFUI-6: ring ตอน focus ระบุสี ring-ring/50 ของ shadcn (เดิมไม่ระบุสี = blue-500/50 ของ v3 ผ่าน --default-ring-color ที่ลบพร้อมชั้นเข้ากันได้) */}
              <label
                htmlFor={id}
                className={cn(
                  "flex items-center justify-center cursor-pointer border-border bg-muted border text-xs leading-5 font-normal h-10 rounded-rounded p-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50 peer-focus-visible:ring-offset-1 peer-disabled:cursor-not-allowed",
                  {
                    "border-primary": v === current,
                    "hover:shadow-sm transition-shadow ease-in-out duration-150":
                      v !== current,
                  }
                )}
                data-testid="option-button"
              >
                {v}
              </label>
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}

export default OptionSelect
