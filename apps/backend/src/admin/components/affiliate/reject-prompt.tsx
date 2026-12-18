import { Form, KeyboundForm } from "@medusajs/dashboard/components"
import { castNumber, getLocaleAmount } from "@medusajs/dashboard/lib"
import { Button, Prompt, Textarea, toast } from "@medusajs/ui"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { affiliateKeys, Payout, rejectPayout } from "../../lib/affiliate"
import { payoutActionErrorMessage, rejectBody } from "../../lib/affiliate-payout"
import { createSingleFlight } from "../../lib/single-flight"
import { useRestoreOpenerFocus } from "../common/use-restore-opener-focus"

/**
 * XP-8b (spec 12 กฎ 9, AC-386): กล่องยืนยันปฏิเสธคำขอถอน พร้อมช่องเหตุผล (ไม่บังคับ, ≤ 500 ตัว — validator ของ XP-5b)
 * แบบ `mark-paid-prompt.tsx`: `usePrompt` ไม่มีช่องกรอก จึงใช้ `Prompt` + `Form`/`KeyboundForm`; mount ต่อการเปิดแต่ละครั้ง
 * — ปิดโดยไม่ยืนยัน = ไม่มี request; เหตุผลเกินตรวจก่อนส่ง (ไม่มี request)
 */
export const RejectPrompt = ({ payout, onClose }: { payout: Payout; onClose: () => void }) => {
  const { t } = useTranslation("ecom-affiliate")
  const queryClient = useQueryClient()
  const form = useForm({ defaultValues: { reason: "" } })
  const [submitOnce] = useState(createSingleFlight)
  const restoreFocus = useRestoreOpenerFocus()

  // reject คืน entry ให้ถอนใหม่ได้ — สถานะ entry ไม่เปลี่ยน จึงโหลดเฉพาะรายการ payout
  const refetch = () => queryClient.invalidateQueries({ queryKey: affiliateKeys.list("payouts") })

  const reject = useMutation({
    // ADM-8b: key เดียวกับ action อื่นของ payout นี้ — เมนูของแถว disable ระหว่างส่ง
    mutationKey: affiliateKeys.payoutAction(payout.id),
    mutationFn: (body: { reason?: string }) => rejectPayout(payout.id, body),
    onSuccess: () => {
      toast.success(t("payouts.rejected"))
      onClose()
      return refetch()
    },
    onError: (e: Error) => {
      toast.error(payoutActionErrorMessage(e))
      onClose()
      return refetch()
    },
  })

  const confirm = form.handleSubmit(({ reason }) => {
    const result = rejectBody(reason)
    if ("error" in result) {
      form.setError("reason", { message: result.error })
      return
    }
    return submitOnce(() => reject.mutateAsync(result.body).catch(() => undefined))
  })

  return (
    <Prompt open variant="confirmation" onOpenChange={(open) => !open && !reject.isPending && onClose()}>
      <Prompt.Content {...restoreFocus}>
        <Form {...form}>
          <KeyboundForm noValidate onSubmit={confirm}>
            <Prompt.Header>
              <Prompt.Title>{t("rejectPrompt.title")}</Prompt.Title>
              <Prompt.Description>
                {t("rejectPrompt.description", { amount: getLocaleAmount(castNumber(payout.amount), payout.currency) })}
              </Prompt.Description>
            </Prompt.Header>
            <div className="px-6 pb-6">
              <Form.Field
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <Form.Item>
                    <Form.Label>{t("rejectPrompt.reason")}</Form.Label>
                    <Form.Control>
                      <Textarea {...field} rows={3} data-testid="affiliate-payout-reject-reason" />
                    </Form.Control>
                    <Form.ErrorMessage data-testid="affiliate-payout-reject-error" />
                  </Form.Item>
                )}
              />
            </div>
            <Prompt.Footer>
              <Prompt.Cancel disabled={reject.isPending} data-testid="affiliate-payout-reject-dismiss">
                {t("rejectPrompt.dismiss")}
              </Prompt.Cancel>
              <Button
                size="small"
                variant="danger"
                type="submit"
                isLoading={reject.isPending}
                disabled={reject.isPending}
                data-testid="affiliate-payout-reject-confirm"
              >
                {t("rejectPrompt.confirm")}
              </Button>
            </Prompt.Footer>
          </KeyboundForm>
        </Form>
      </Prompt.Content>
    </Prompt>
  )
}
