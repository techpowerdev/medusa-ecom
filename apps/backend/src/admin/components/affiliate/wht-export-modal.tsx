import { Form, KeyboundForm } from "@medusajs/dashboard/components"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button, DatePicker, FocusModal, Heading, Text, toast } from "@medusajs/ui"
import { useMutation } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { fetchWhtExport } from "../../lib/affiliate"
import {
  defaultWhtExportRange,
  filenameFromDisposition,
  toWhtExportQuery,
  WHT_EXPORT_PARSE_OPTIONS,
  WhtExportForm,
  whtExportFormSchema,
  WhtExportQuery,
} from "../../lib/affiliate-wht-export"
import { useSingleFlight } from "../../lib/single-flight"
import { useConfirmDiscard } from "../common/use-confirm-discard"
import { useRestoreOpenerFocus } from "../common/use-restore-opener-focus"

const RANGE = ["paid_from", "paid_to"] as const

/** ส่ง CSV ให้ browser บันทึก (object URL + `<a download>`) — ไม่มีไฟล์ค้างฝั่ง server (กฎ 44) */
const saveCsv = async (query: WhtExportQuery) => {
  const res = await fetchWhtExport(query)
  const url = URL.createObjectURL(await res.blob())
  const link = document.createElement("a")
  link.href = url
  link.download = filenameFromDisposition(res.headers.get("content-disposition"))
  document.body.appendChild(link)
  link.click()
  link.remove()
  // ให้ browser เริ่มดาวน์โหลดก่อนคืนหน่วยความจำ
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * spec 12 กฎ 44 (XP-N21, AC-441): ปุ่ม Export WHT ของตาราง Payouts → FocusModal เลือกช่วง paid_at ด้วย DatePicker (ADR-018) → ดาวน์โหลด CSV
 * ฟอร์มแบบ payout-form (Form + KeyboundForm + DatePicker granularity minute ตามเวลาเครื่อง); กันกดซ้ำด้วย single-flight
 * (สำเร็จแล้ว hold จนปิด — ปุ่มและ ⌘/Ctrl+Enter ระหว่างแอนิเมชันปิดไม่ยิง request ซ้ำ — spec 08 กฎ 43, 50)
 */
export const WhtExportModal = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation("ecom-affiliate")
  const form = useForm<WhtExportForm>({
    resolver: zodResolver(whtExportFormSchema, WHT_EXPORT_PARSE_OPTIONS, { raw: true }),
    defaultValues: defaultWhtExportRange(new Date()),
  })
  const [downloadOnce, downloadLocked] = useSingleFlight()

  const download = useMutation({
    mutationFn: saveCsv,
    onSuccess: () => {
      toast.success(t("whtExport.downloaded"))
      onClose()
    },
    onError: (e: Error) => {
      toast.error(e.message)
    },
  })

  const handleSubmit = form.handleSubmit((values) =>
    downloadOnce(async () => {
      const result = toWhtExportQuery(values)
      if ("error" in result) {
        form.setError(result.field, { message: result.error })
        return
      }
      await download.mutateAsync(result.query).then(downloadOnce.hold, () => undefined)
    })
  )

  // ADM-34 (spec 08 กฎ 38): ปิดแล้ว focus กลับปุ่มที่เปิด; ADM-27 (กฎ 31): ช่วงที่แก้แล้วถามก่อนปิด
  const restoreFocus = useRestoreOpenerFocus()
  const confirmClose = useConfirmDiscard({ form, isPending: download.isPending, onClose })

  return (
    <FocusModal open onOpenChange={confirmClose}>
      <FocusModal.Content {...restoreFocus}>
        <Form {...form}>
          <KeyboundForm noValidate onSubmit={handleSubmit} className="flex h-full flex-col overflow-hidden">
            <FocusModal.Header>
              <div className="flex items-center justify-end gap-x-2">
                <Button
                  size="small"
                  type="submit"
                  isLoading={download.isPending}
                  disabled={downloadLocked}
                  data-testid="affiliate-wht-export-download"
                >
                  {t("whtExport.download")}
                </Button>
              </div>
            </FocusModal.Header>
            <FocusModal.Body className="flex justify-center overflow-auto py-16">
              <div className="flex w-full max-w-lg flex-col gap-y-4">
                <FocusModal.Title asChild>
                  <Heading>{t("whtExport.title")}</Heading>
                </FocusModal.Title>
                <Text size="small" className="text-ui-fg-subtle">
                  {t("whtExport.description")}
                </Text>
                {RANGE.map((key) => (
                  <Form.Field
                    key={key}
                    control={form.control}
                    name={key}
                    render={({ field }) => (
                      <Form.Item>
                        <Form.Label>{t(`whtExport.fields.${key}`)}</Form.Label>
                        {/* e2e กรอก/อ่านผ่าน wrapper ที่มี testid (spec 08 กฎ 7b) */}
                        <div data-testid={`affiliate-wht-export-field-${key}`}>
                          <Form.Control>
                            <DatePicker {...field} granularity="minute" shouldCloseOnSelect={false} />
                          </Form.Control>
                        </div>
                        <Form.ErrorMessage data-testid={`affiliate-wht-export-error-${key}`} />
                      </Form.Item>
                    )}
                  />
                ))}
              </div>
            </FocusModal.Body>
          </KeyboundForm>
        </Form>
      </FocusModal.Content>
    </FocusModal>
  )
}
