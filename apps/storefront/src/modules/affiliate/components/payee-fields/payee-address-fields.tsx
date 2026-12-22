"use client"

import { ChevronsUpDownIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"
import { Controller, type ControllerFieldState, useFormContext, useWatch } from "react-hook-form"

import { Button } from "@/components/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import type { PayeeAddressInput } from "@lib/forms/payee-address"
import {
  isThaiAddressLoaded,
  preloadThaiAddress,
  searchThaiAddress,
  type ThaiAddressOption,
} from "@lib/thai-address"
import RequiredMark from "@modules/common/components/required-mark"

// KYC-6a (spec 13 กฎ 4, 15, 24; ADR-053 D4–D5): ชุดช่องที่อยู่ตามบัตรประชาชน — ลูกของฟอร์มที่ถือ useForm/useActionForm (useFormContext)
// Combobox = Popover + Command ของ shadcn (`shouldFilter={false}` — ค้นเองด้วย wrapper) → เลือกแล้วเติม 4 ช่องอ่านอย่างเดียว (ค่า toStoredArea);
// ไม่พบ → "ไม่พบที่อยู่ของฉัน" กรอกเอง (`address.manual` = true); ข้อมูลโหลดด้วย import() ตอน focus/เปิด (หน้าเรียก preloadThaiAddress ตอน idle — KYC-6b)

type PayeeAddressFormValues = { address: PayeeAddressInput }
type AreaKey = "subdistrict" | "district" | "province" | "postal_code"
type LoadState = "idle" | "loading" | "ready" | "error"

const PLACEHOLDER = "พิมพ์ตำบล อำเภอ จังหวัด หรือรหัสไปรษณีย์"

const AREA_FIELDS: { key: AreaKey; label: string; testid: string; inputMode?: "numeric" }[] = [
  { key: "subdistrict", label: "ตำบล/แขวง", testid: "affiliate-payee-subdistrict" },
  { key: "district", label: "อำเภอ/เขต", testid: "affiliate-payee-district" },
  { key: "province", label: "จังหวัด", testid: "affiliate-payee-province" },
  { key: "postal_code", label: "รหัสไปรษณีย์", testid: "affiliate-payee-postal-code", inputMode: "numeric" },
]

const addressOptionLabel = (o: ThaiAddressOption) =>
  `${o.subdistrict} › ${o.district} › ${o.province} › ${o.postal_code}`

/**
 * กฎ 15 การโหลด (1) — KYC-6b: หน้าที่มี PayeeAddressFields (สมัคร, LINE complete, โปรไฟล์) เรียก hook นี้ → prefetch ข้อมูลที่อยู่ตอน idle
 * หลัง mount (`requestIdleCallback`; ไม่มี → `setTimeout` 1 วิ) · component เองไม่ preload (โหลดเมื่อ focus/เปิด — AC-432) ·
 * prefetch ล้มเงียบ (promise ไม่ถูก cache) — focus ครั้งถัดไปโหลดใหม่พร้อมสถานะ loading/error ของ component
 */
export function usePreloadThaiAddressOnIdle() {
  useEffect(() => {
    const run = () => void preloadThaiAddress().catch(() => {})
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(run)
      return () => window.cancelIdleCallback(handle)
    }
    const timer = setTimeout(run, 1000)
    return () => clearTimeout(timer)
  }, [])
}

/** aria ของ control ตามสถานะช่อง — DOM ตอนถูกเท่าเดิม (ไม่มี attribute) */
const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

export function PayeeAddressFields() {
  const id = useId()
  const { control, setValue, formState, trigger } = useFormContext<PayeeAddressFormValues>()
  const address = useWatch({ control, name: "address" })
  const manual = address.manual === true || address.manual === "true"
  const areaError = formState.errors.address?.subdistrict?.message

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<ThaiAddressOption[]>([])
  const [load, setLoad] = useState<LoadState>(() => (isThaiAddressLoaded() ? "ready" : "idle"))

  const startLoad = () => {
    if (isThaiAddressLoaded()) return setLoad("ready")
    setLoad("loading")
    preloadThaiAddress().then(
      () => setLoad("ready"),
      () => setLoad("error")
    )
  }
  // กฎ 15 การโหลด (2): focus/เปิดขณะยังไม่โหลด → รอ promise เดียวกับ prefetch; โหลดล้มแล้วลองใหม่ผ่านปุ่มเท่านั้น
  const ensureLoaded = () => {
    if (load === "idle") startLoad()
  }

  useEffect(() => {
    if (load !== "ready") return
    let active = true
    searchThaiAddress(query).then(
      (found) => active && setResults(found),
      () => active && setResults([])
    )
    return () => {
      active = false
    }
  }, [query, load])

  const setArea = (values: Record<AreaKey, string>, nextManual: boolean) => {
    const options = { shouldDirty: true, shouldValidate: formState.isSubmitted }
    for (const { key } of AREA_FIELDS) setValue(`address.${key}`, values[key], options)
    setValue("address.manual", nextManual, options)
  }

  const choose = (option: ThaiAddressOption) => {
    setArea(option, false) // กฎ 24: เลือกจากรายการภายหลัง → ไม่ใช่กรอกเองแล้ว
    setOpen(false)
    setQuery("")
  }

  const loadingNote = (
    <FieldDescription className={open ? "px-3 py-2" : undefined} data-testid="affiliate-payee-address-loading">
      <Spinner aria-label="กำลังโหลด" className="mr-2 inline motion-reduce:animate-none" />
      กำลังโหลดรายการที่อยู่...
    </FieldDescription>
  )

  const hasArea = AREA_FIELDS.some(({ key }) => address[key] !== "")
  const selected =
    !manual && AREA_FIELDS.every(({ key }) => address[key] !== "")
      ? addressOptionLabel({
          subdistrict: address.subdistrict,
          district: address.district,
          province: address.province,
          postal_code: address.postal_code,
        })
      : null

  return (
    <div className="flex flex-col gap-4">
      <Controller
        name="address.address_line"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${id}-address-line`}>
              ที่อยู่ (บ้านเลขที่ หมู่บ้าน ซอย อาคาร)
              <RequiredMark />
            </FieldLabel>
            <Input
              {...field}
              {...ariaOf(fieldState, `${id}-address-line-error`)}
              id={`${id}-address-line`}
              autoComplete="address-line1"
              required
              data-testid="affiliate-payee-address-line"
            />
            {fieldState.invalid && (
              <FieldError id={`${id}-address-line-error`} data-testid="affiliate-payee-address-line-error">
                {fieldState.error?.message}
              </FieldError>
            )}
          </Field>
        )}
      />

      <Field data-invalid={(!manual && !!areaError) || undefined}>
        <FieldLabel htmlFor={`${id}-address-search`}>ค้นหาตำบล/แขวง</FieldLabel>
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            if (next) ensureLoaded()
          }}
        >
          <PopoverTrigger asChild>
            <Button
              id={`${id}-address-search`}
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              aria-invalid={(!manual && !!areaError) || undefined}
              aria-describedby={!manual && areaError ? `${id}-address-error` : undefined}
              className="w-full justify-between"
              onFocus={ensureLoaded}
              data-testid="affiliate-payee-address-search"
            >
              <span className={selected ? "truncate" : "truncate text-muted-foreground"}>{selected ?? PLACEHOLDER}</span>
              <ChevronsUpDownIcon className="opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
            {/* review #911 nit 4: label = ชื่อที่เข้าถึงได้ของช่องค้นหาใน popover (cmdk render <label> sr-only ผูกกับ input) */}
            <Command shouldFilter={false} label="ค้นหาตำบล อำเภอ จังหวัด หรือรหัสไปรษณีย์">
              <CommandInput placeholder={PLACEHOLDER} value={query} onValueChange={setQuery} />
              <CommandList>
                {/* review #911 nit 5: เปิด popover ระหว่างโหลด → loading อยู่ในรายการ (ข้อความใต้ช่องถูก popover บัง) */}
                {open && load === "loading" && loadingNote}
                {load === "ready" && (
                  <CommandEmpty>{query.trim() ? "ไม่พบที่อยู่ ลองพิมพ์คำอื่น" : PLACEHOLDER}</CommandEmpty>
                )}
                <CommandGroup>
                  {results.map((option) => {
                    const label = addressOptionLabel(option)
                    return (
                      <CommandItem
                        key={label}
                        value={label}
                        onSelect={() => choose(option)}
                        data-testid="affiliate-payee-address-option"
                      >
                        {label}
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {!open && load === "loading" && loadingNote}
        {load === "error" && (
          <div className="flex flex-wrap items-center gap-2">
            <FieldError data-testid="affiliate-payee-address-load-error">โหลดรายการที่อยู่ไม่สำเร็จ</FieldError>
            <Button type="button" variant="link" onClick={startLoad} data-testid="affiliate-payee-address-retry">
              ลองใหม่
            </Button>
          </div>
        )}
        {!manual && areaError && (
          <FieldError id={`${id}-address-error`} data-testid="affiliate-payee-address-error">
            {areaError}
          </FieldError>
        )}
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {AREA_FIELDS.map(({ key, label, testid, inputMode }) => (
          <Controller
            key={key}
            name={`address.${key}`}
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={(manual && fieldState.invalid) || undefined}>
                <FieldLabel htmlFor={`${id}-${key}`}>
                  {label}
                  <RequiredMark />
                </FieldLabel>
                <Input
                  {...field}
                  {...(manual ? ariaOf(fieldState, `${id}-${key}-error`) : {})}
                  id={`${id}-${key}`}
                  readOnly={!manual}
                  required
                  inputMode={inputMode}
                  data-testid={testid}
                />
                {manual && fieldState.invalid && (
                  <FieldError id={`${id}-${key}-error`} data-testid={`${testid}-error`}>
                    {fieldState.error?.message}
                  </FieldError>
                )}
              </Field>
            )}
          />
        ))}
      </div>
      <input type="hidden" name="address.manual" value={String(manual)} />

      <div className="flex flex-wrap items-center gap-2">
        {hasArea && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setArea({ subdistrict: "", district: "", province: "", postal_code: "" }, manual)}
            data-testid="affiliate-payee-address-clear"
          >
            ล้างที่อยู่
          </Button>
        )}
        {manual ? (
          <FieldDescription data-testid="affiliate-payee-address-manual-note">
            กรอกตำบล อำเภอ จังหวัด และรหัสไปรษณีย์เอง — แอดมินจะตรวจที่อยู่กับรูปบัตรประชาชน
          </FieldDescription>
        ) : (
          <Button
            type="button"
            variant="link"
            // review #911 nit 6: หลังส่งล้ม ตรวจทั้งก้อนใหม่ตามโหมดกรอกเอง (ไม่ค้างข้อความ "เลือกจากรายการ" ใต้ช่องตำบล)
            onClick={() => {
              setValue("address.manual", true, { shouldDirty: true })
              if (formState.isSubmitted) void trigger("address")
            }}
            data-testid="affiliate-payee-address-manual"
          >
            ไม่พบที่อยู่ของฉัน
          </Button>
        )}
      </div>
    </div>
  )
}
