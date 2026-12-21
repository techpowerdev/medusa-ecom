import { Form, KeyboundForm } from "@medusajs/dashboard/components"
import { Button, Prompt, Textarea, toast } from "@medusajs/ui"
import { useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { AdminAffiliate, rejectAffiliatePayee } from "../../lib/affiliate"
import { payeeActionErrorMessage, payeeRejectReason } from "../../lib/affiliate-payee"
import { createSingleFlight } from "../../lib/single-flight"

type Props = {
  affiliate: Pick<AdminAffiliate, "id" | "name">
  /** `updated_at` ของข้อมูลที่ drawer แสดง → `expected_updated_at` (affiliate แก้หลังเปิด → 409) */
  expectedUpdatedAt: string
  /** โหลด drawer + ตาราง Affiliates ใหม่ (ทั้งสำเร็จและล้ม — 409 ต้องได้ updated_at ใหม่) */
  refresh: () => Promise<unknown>
  onClose: () => void
}

/**
 * spec 13 KYC-7b2 (AC-429, กฎ 20): ไม่ผ่านข้อมูลผู้รับเงินพร้อมเหตุผล (บังคับ trim 1–500 — validator ของ KYC-7b1; portal แสดงเหตุผล)
 * แบบ `reject-prompt.tsx` ของ payout: `usePrompt` ไม่มีช่องกรอก จึงใช้ `Prompt` + `Form`/`KeyboundForm` (react-hook-form); ตรวจเหตุผลก่อนส่ง (ไม่มี request)
 * mount ต่อการเปิดแต่ละครั้ง — ปิดโดยไม่ยืนยัน = ไม่มี request; กันกดซ้ำด้วย `createSingleFlight` + disable ระหว่างส่ง
 */
export const PayeeRejectPrompt = ({ affiliate, expectedUpdatedAt, refresh, onClose }: Props) => {
  const { t } = useTranslation("ecom-affiliate")
  const form = useForm({ defaultValues: { reason: "" } })
  const [submitOnce] = useState(createSingleFlight)

  const reject = useMutation({
    mutationFn: (reason: string) => rejectAffiliatePayee(affiliate.id, { expected_updated_at: expectedUpdatedAt, reason }),
    onSuccess: () => {
      toast.success(t("payee.rejectedToast"))
      onClose()
      return refresh()
    },
    onError: (e: Error) => {
      toast.error(payeeActionErrorMessage(e))
      onClose()
      return refresh()
    },
  })

  const confirm = form.handleSubmit(({ reason }) => {
    const result = payeeRejectReason(reason)
    if ("error" in result) {
      form.setError("reason", { message: result.error })
      return
    }
    return submitOnce(() => reject.mutateAsync(result.reason).catch(() => undefined))
  })

  return (
    <Prompt open variant="confirmation" onOpenChange={(open) => !open && !reject.isPending && onClose()}>
      <Prompt.Content>
        <Form {...form}>
          <KeyboundForm noValidate onSubmit={confirm}>
            <Prompt.Header>
              <Prompt.Title>{t("payee.rejectPrompt.title", { name: affiliate.name })}</Prompt.Title>
              <Prompt.Description>{t("payee.rejectPrompt.description")}</Prompt.Description>
            </Prompt.Header>
            <div className="px-6 pb-6">
              <Form.Field
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <Form.Item>
                    <Form.Label>{t("payee.rejectPrompt.reason")}</Form.Label>
                    <Form.Control>
                      <Textarea {...field} rows={3} data-testid="affiliate-payee-reject-reason" />
                    </Form.Control>
                    <Form.ErrorMessage data-testid="affiliate-payee-reject-error" />
                  </Form.Item>
                )}
              />
            </div>
            <Prompt.Footer>
              <Prompt.Cancel disabled={reject.isPending} data-testid="affiliate-payee-reject-dismiss">
                {t("payee.rejectPrompt.dismiss")}
              </Prompt.Cancel>
              <Button
                size="small"
                variant="danger"
                type="submit"
                isLoading={reject.isPending}
                disabled={reject.isPending}
                data-testid="affiliate-payee-reject-confirm"
              >
                {t("payee.rejectPrompt.confirm")}
              </Button>
            </Prompt.Footer>
          </KeyboundForm>
        </Form>
      </Prompt.Content>
    </Prompt>
  )
}
