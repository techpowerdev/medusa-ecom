import { Form, KeyboundForm, SectionRow } from "@medusajs/dashboard/components"
import { castNumber, getLocaleAmount } from "@medusajs/dashboard/lib"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button, CurrencyInput, Drawer, Input, toast } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { AffiliateSettings, affiliateKeys, getAffiliateSettings, updateAffiliateSettings } from "../../lib/affiliate"
import { settingsBody, WithdrawalSettingsForm, withdrawalSettingsSchema } from "../../lib/affiliate-settings"
import { createSingleFlight } from "../../lib/single-flight"
import { Header } from "../common/header"
import { useConfirmDiscard } from "../common/use-confirm-discard"
import { useRestoreOpenerFocus } from "../common/use-restore-opener-focus"

/**
 * XP-8a (spec 12 กฎ 22, AC-385): Drawer แก้ค่าธรรมเนียมถอน (ADR-018 Q5: แก้ = Drawer แบบ state + Form ของ dashboard + zod)
 * ตรวจ [0, 500) + ทศนิยม ≤ 2 ก่อนส่ง — ไม่ผ่าน = ไม่มี request; dblclick Save = 1 request (`createSingleFlight`)
 * XP-N20 (กฎ 43a, 43f): ช่องอัตราหักภาษี ณ ที่จ่าย [0, 35] ใน drawer เดียวกัน — ส่งเฉพาะช่องที่เปลี่ยน (API คงค่าช่องที่ไม่ส่ง)
 */
const WithdrawalFeeDrawer = ({ current, onClose }: { current: AffiliateSettings; onClose: () => void }) => {
  const { t } = useTranslation("ecom-affiliate")
  const queryClient = useQueryClient()
  const form = useForm<WithdrawalSettingsForm>({
    resolver: zodResolver(withdrawalSettingsSchema(current)),
    defaultValues: { withdrawal_fee: current.withdrawal_fee ?? "", withdrawal_wht_rate: current.withdrawal_wht_rate ?? "" },
  })
  const [submitOnce] = useState(createSingleFlight)
  const save = useMutation({
    mutationFn: updateAffiliateSettings,
    // แสดงค่าที่ API คืนทันทีโดยไม่ reload
    onSuccess: (settings) => {
      queryClient.setQueryData(affiliateKeys.settings(), settings)
      toast.success(t("withdrawalFee.updated"))
    },
    // XP-N6 (กฎ 27a): ข้อความ i18n แทนข้อความ error ดิบ (เช่น "Failed to fetch")
    onError: () => {
      toast.error(t("withdrawalFee.errors.saveFailed"))
    },
  })

  const submit = form.handleSubmit((values) =>
    submitOnce(async () => {
      const body = settingsBody(values, current)
      // ไม่มีช่องที่เปลี่ยน → ปิดโดยไม่ส่ง request (body ว่าง API ตอบ 400)
      if (!body) {
        return onClose()
      }
      await save.mutateAsync(body).then(onClose, () => undefined)
    }),
  )

  const confirmClose = useConfirmDiscard({ form, isPending: save.isPending, onClose })
  // spec 08 กฎ 51: ปิดแล้ว focus กลับปุ่ม Edit (Drawer แบบ state ไม่มี Drawer.Trigger)
  const restoreFocus = useRestoreOpenerFocus()

  return (
    <Drawer open onOpenChange={confirmClose}>
      <Drawer.Content {...restoreFocus} data-testid="affiliate-withdrawal-fee-drawer">
        <Form {...form}>
          <KeyboundForm noValidate onSubmit={submit} className="flex h-full flex-col overflow-hidden">
            <Drawer.Header>
              <Drawer.Title>{t("withdrawalFee.title")}</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body className="flex flex-1 flex-col gap-y-4 overflow-auto p-4">
              <Form.Field
                control={form.control}
                name="withdrawal_fee"
                render={({ field: { onChange, ...field } }) => (
                  <Form.Item>
                    <Form.Label>{t("withdrawalFee.label")} *</Form.Label>
                    <Form.Control>
                      {/* XP-N6 (กฎ 27a): CurrencyInput ของ @medusajs/ui — ทศนิยมไม่เกิน 2 ตำแหน่งตั้งแต่ตอนพิมพ์; ค่าในฟอร์มยังเป็น string
                          (แบบ quantity-price-form ของ dashboard) แล้ว zod เดิมตรวจช่วง/รูปแบบ */}
                      <CurrencyInput
                        {...field}
                        size="small"
                        symbol="฿"
                        code="thb"
                        decimalsLimit={2}
                        // D1 (qa #870): ปิด abbreviation ของ react-currency-input-field — ไม่งั้น "0.1k" = 100, "15k" = 15,000
                        disableAbbreviations
                        onValueChange={(_value, _name, values) => onChange(values?.value ?? "")}
                        data-testid="affiliate-withdrawal-fee-input"
                      />
                    </Form.Control>
                    <Form.ErrorMessage data-testid="affiliate-withdrawal-fee-error" />
                  </Form.Item>
                )}
              />
              <Form.Field
                control={form.control}
                name="withdrawal_wht_rate"
                render={({ field }) => (
                  <Form.Item>
                    <Form.Label>{t("withdrawalFee.whtRateLabel")}</Form.Label>
                    <Form.Control>
                      {/* เปอร์เซ็นต์ไม่ใช่เงิน (CurrencyInput ต้องมีสกุลเงิน) — Input ข้อความ + zod ตรวจรูปแบบ/ช่วงก่อนส่ง */}
                      <Input {...field} size="small" inputMode="decimal" data-testid="affiliate-withdrawal-wht-rate" />
                    </Form.Control>
                    <Form.ErrorMessage data-testid="affiliate-withdrawal-wht-rate-error" />
                  </Form.Item>
                )}
              />
            </Drawer.Body>
            <Drawer.Footer>
              <Button
                size="small"
                type="submit"
                data-testid="affiliate-withdrawal-fee-save"
                disabled={save.isPending}
                isLoading={save.isPending}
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

/** XP-8a (spec 12 "Admin UI"): ส่วน "Withdrawal fee" เหนือตาราง Payouts — Header + SectionRow ของ dashboard; XP-N20 (กฎ 43f): แถวอัตราหักภาษี */
export const WithdrawalFeeSection = () => {
  const { t } = useTranslation("ecom-affiliate")
  const [editing, setEditing] = useState(false)
  const settings = useQuery({ queryKey: affiliateKeys.settings(), queryFn: getAffiliateSettings })
  const fee = settings.data?.withdrawal_fee ?? null
  const whtRate = settings.data?.withdrawal_wht_rate ?? null

  return (
    <div data-testid="affiliate-withdrawal-fee-section">
      <Header
        title={t("withdrawalFee.heading")}
        subtitle={t("withdrawalFee.subHeading")}
        actions={[
          {
            type: "button",
            props: {
              variant: "secondary",
              children: t("withdrawalFee.edit"),
              disabled: !settings.isSuccess,
              onClick: () => setEditing(true),
              "data-testid": "affiliate-withdrawal-fee-edit",
            },
          },
        ]}
      />
      <SectionRow
        title={t("withdrawalFee.label")}
        value={
          settings.isSuccess ? (
            <span data-testid="affiliate-withdrawal-fee">
              {/* แสดงผลอย่างเดียว — ค่าเงินจริงเป็น string จาก API */}
              {fee === null ? t("withdrawalFee.notSet") : getLocaleAmount(castNumber(fee), "thb")}
            </span>
          ) : undefined
        }
      />
      <SectionRow
        title={t("withdrawalFee.whtRateLabel")}
        value={
          settings.isSuccess ? (
            <span data-testid="affiliate-withdrawal-wht-rate-value">
              {whtRate === null ? t("withdrawalFee.notSet") : `${whtRate}%`}
            </span>
          ) : undefined
        }
      />
      {editing && settings.data && <WithdrawalFeeDrawer current={settings.data} onClose={() => setEditing(false)} />}
    </div>
  )
}
