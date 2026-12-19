import { Form, KeyboundForm } from "@medusajs/dashboard/components"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button, Drawer, Input, Select, toast, usePrompt } from "@medusajs/ui"
import { useState } from "react"
import { type Resolver, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { AdminAffiliate } from "../../lib/affiliate"
import {
  hasEmptyPayoutField,
  PAYOUT_INFO_FIELDS,
  PayoutInfo,
  PayoutInfoFormValues,
  payoutInfoForm,
  payoutInfoSchema,
} from "../../lib/affiliate-account"
import { PAYOUT_ACCOUNT_TYPES } from "../../../modules/affiliate/utils/payout-info"
import { XENDIT_TH_BANK_CODES } from "../../../modules/xendit-payout/banks"
import { createSingleFlight } from "../../lib/single-flight"
import { useConfirmDiscard } from "../common/use-confirm-discard"
import { useRestoreOpenerFocus } from "../common/use-restore-opener-focus"

type Props = {
  affiliate: AdminAffiliate
  onClose: () => void
  /** resolve เมื่อบันทึกสำเร็จ, reject เมื่อ API ล้ม (toast/refetch ทำที่ตาราง) */
  save: (payoutInfo: PayoutInfo | null) => Promise<unknown>
}

// AF-12b (กฎ 37b): ฟอร์มข้อมูลรับเงิน 3 ช่อง (owner Q18) — Save ส่ง object, Clear ส่ง null; ค่าเต็มเห็นเฉพาะ admin (กฎ 8)
// ADM-9 (spec 08 กฎ 8): Form + KeyboundForm + zod
// spec 10 (AI18N-4): label ของช่อง = key `payoutInfo.fields.<key>` แปลตอน render
// XP-8a (spec 12 กฎ 7, AC-385): Select ประเภทบัญชี + ธนาคาร (เฉพาะบัญชีธนาคาร — ตัวเลือกจาก XENDIT_TH_BANK_CODES ของ backend)
// เลขบัญชีเต็มแสดงเฉพาะใน drawer นี้ (กฎ 17)
export const PayoutInfoDrawer = ({ affiliate, onClose, save }: Props) => {
  const { t, i18n } = useTranslation("ecom-affiliate")
  const prompt = usePrompt()
  const form = useForm<PayoutInfoFormValues>({
    // schema ให้ account_type/bank_code เป็นค่าเริ่มต้น (input optional) แต่ฟอร์มมีค่าครบเสมอจาก payoutInfoForm
    resolver: zodResolver(payoutInfoSchema, undefined, { raw: true }) as Resolver<PayoutInfoFormValues>,
    defaultValues: payoutInfoForm(affiliate.payout_info),
  })
  const accountType = useWatch({ control: form.control, name: "account_type" })
  const thai = i18n.resolvedLanguage === "th"
  const [pending, setPending] = useState(false)
  // instance คงที่ตลอดอายุ component (กฎ 37) — dblclick Save/Clear = 1 request
  const [submitOnce] = useState(createSingleFlight)

  const send = (payoutInfo: PayoutInfo | null) =>
    submitOnce(async () => {
      // AF-15 (กฎ 39c): Clear ต้องยืนยันก่อนส่ง null — ยกเลิก = ไม่มี request
      if (
        payoutInfo === null &&
        !(await prompt({
          title: t("payoutInfo.clearPrompt.title", { name: affiliate.name }),
          description: t("payoutInfo.clearPrompt.description"),
          confirmText: t("payoutInfo.clearPrompt.confirm"),
          cancelText: t("actions.cancel", { ns: "translation" }),
        }))
      ) {
        return
      }
      setPending(true)
      try {
        await save(payoutInfo)
        onClose()
      } catch {
        // error แสดงผ่าน onError ของ mutation แล้ว
      } finally {
        setPending(false)
      }
    })

  const submit = form.handleSubmit(
    // resolver เป็น raw → parse อีกครั้งเพื่อได้ค่าที่ trim/normalize แล้ว (แบบ ADM-3/ADM-7)
    (values) => send(payoutInfoSchema.parse(values)),
    // XP-N6 (กฎ 27b): toast เฉพาะเมื่อมีช่องบังคับว่าง — ผิดรูปแบบอย่างเดียวแสดงแค่ error ใต้ช่อง
    () => {
      if (hasEmptyPayoutField(form.getValues())) {
        toast.error(t("payoutInfo.fillAll"))
      }
    }
  )

  // ADM-27 (spec 08 กฎ 31): ฟอร์ม dirty ถามก่อนปิด; ระหว่าง Save/Clear ไม่ปิด
  const confirmClose = useConfirmDiscard({ form, isPending: pending, onClose })
  // spec 08 กฎ 51: ปิดแล้ว focus กลับปุ่ม … ของแถว (Drawer แบบ state ไม่มี Drawer.Trigger — Radix คืน focus ให้ BODY)
  const restoreFocus = useRestoreOpenerFocus()

  return (
    <Drawer open onOpenChange={confirmClose}>
      <Drawer.Content {...restoreFocus} data-testid="affiliate-payout-info-drawer">
        <Form {...form}>
          <KeyboundForm noValidate onSubmit={submit} className="flex h-full flex-col overflow-hidden">
            <Drawer.Header>
              <Drawer.Title>{t("payoutInfo.title", { name: affiliate.name })}</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body className="flex flex-1 flex-col gap-y-4 overflow-auto p-4">
              <Form.Field
                control={form.control}
                name="account_type"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>{t("payoutInfo.fields.account_type")} *</Form.Label>
                    <Form.Control>
                      <Select {...field} size="small" onValueChange={onChange}>
                        <Select.Trigger ref={ref} data-testid="affiliate-payout-info-account-type">
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          {PAYOUT_ACCOUNT_TYPES.map((type) => (
                            <Select.Item key={type} value={type} data-testid={`affiliate-payout-info-account-type-${type}`}>
                              {t(`payoutInfo.accountTypes.${type}`)}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.ErrorMessage data-testid="affiliate-payout-info-error" />
                  </Form.Item>
                )}
              />
              {accountType === "BANK_ACCOUNT" && (
                <Form.Field
                  control={form.control}
                  name="bank_code"
                  render={({ field: { onChange, ref, ...field } }) => (
                    <Form.Item>
                      <Form.Label>{t("payoutInfo.fields.bank_code")}</Form.Label>
                      <Form.Control>
                        <Select {...field} size="small" onValueChange={onChange}>
                          <Select.Trigger ref={ref} data-testid="affiliate-payout-info-bank-code">
                            <Select.Value placeholder={t("payoutInfo.bankCodePlaceholder")} />
                          </Select.Trigger>
                          <Select.Content>
                            {XENDIT_TH_BANK_CODES.map((bank) => (
                              <Select.Item
                                key={bank.code}
                                value={bank.code}
                                data-testid={`affiliate-payout-info-bank-code-${bank.code}`}
                              >
                                {thai ? bank.name_th : bank.name_en}
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select>
                      </Form.Control>
                      <Form.ErrorMessage data-testid="affiliate-payout-info-error" />
                    </Form.Item>
                  )}
                />
              )}
              {PAYOUT_INFO_FIELDS.map((key) => (
                <Form.Field
                  key={key}
                  control={form.control}
                  name={key}
                  render={({ field }) => (
                    <Form.Item>
                      <Form.Label>{t(`payoutInfo.fields.${key}`)} *</Form.Label>
                      <Form.Control>
                        <Input {...field} size="small" data-testid={`affiliate-payout-info-${key}`} />
                      </Form.Control>
                      <Form.ErrorMessage data-testid="affiliate-payout-info-error" />
                    </Form.Item>
                  )}
                />
              ))}
            </Drawer.Body>
            <Drawer.Footer>
              <Button
                size="small"
                variant="danger"
                type="button"
                data-testid="affiliate-payout-info-clear"
                disabled={pending || !affiliate.payout_info}
                onClick={() => send(null)}
              >
                {t("payoutInfo.clear")}
              </Button>
              <Button
                size="small"
                type="submit"
                data-testid="affiliate-payout-info-save"
                disabled={pending}
                isLoading={pending}
              >
                {t("actions.save", { ns: "translation" })}
              </Button>
            </Drawer.Footer>
          </KeyboundForm>
        </Form>
      </Drawer.Content>
    </Drawer>
  )
}
