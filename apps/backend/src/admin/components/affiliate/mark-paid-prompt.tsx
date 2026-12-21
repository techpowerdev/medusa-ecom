import { Form, KeyboundForm } from "@medusajs/dashboard/components"
import { castNumber, getLocaleAmount } from "@medusajs/dashboard/lib"
import { Button, Input, Prompt, toast } from "@medusajs/ui"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { affiliateKeys, markPayoutPaid, Payout } from "../../lib/affiliate"
import { markPaidBody, payoutActionErrorMessage, withholdingSummary } from "../../lib/affiliate-payout"
import { createSingleFlight } from "../../lib/single-flight"
import { useRestoreOpenerFocus } from "../common/use-restore-opener-focus"

/**
 * AF-12c (spec 05 กฎ 37c): กล่องยืนยัน mark paid พร้อมช่อง `reference` (ไม่บังคับ)
 * `usePrompt` ของ @medusajs/ui ไม่มีช่องกรอกข้อความ จึงใช้ `Prompt` (alertdialog เดียวกัน) ประกอบเอง
 * component ถูก mount ต่อการเปิดแต่ละครั้ง — ปิดโดยไม่ยืนยัน = ไม่มี request
 * ADM-9 (spec 08 กฎ 8): Form + KeyboundForm — ⌘/Ctrl+Enter ยืนยันได้; `reference` ไม่บังคับจึงไม่มี schema
 */
export const MarkPaidPrompt = ({ payout, onClose }: { payout: Payout; onClose: () => void }) => {
  const { t } = useTranslation("ecom-affiliate")
  const queryClient = useQueryClient()
  const form = useForm({ defaultValues: { reference: "" } })
  const [submitOnce] = useState(createSingleFlight)
  // spec 08 กฎ 51: ปิดแล้ว focus กลับปุ่ม … ของแถว (Prompt แบบ state ไม่มี Prompt.Trigger — Radix คืน focus ให้ BODY)
  const restoreFocus = useRestoreOpenerFocus()

  // mark paid เปลี่ยนทั้ง payout และ entry ของมัน (approved → paid)
  const refetch = () =>
    Promise.all(
      (["payouts", "entries"] as const).map((r) =>
        queryClient.invalidateQueries({ queryKey: affiliateKeys.list(r) }),
      ),
    )

  const markPaid = useMutation({
    // ADM-8b: key เดียวกับ cancel ของ payout นี้ — เมนูของแถว disable ระหว่างส่ง (และระหว่าง refetch หลังสำเร็จ)
    mutationKey: affiliateKeys.payoutAction(payout.id),
    mutationFn: (reference: string) => markPayoutPaid(payout.id, markPaidBody(reference)),
    onSuccess: () => {
      toast.success(t("markPaid.done"))
      onClose()
      return refetch()
    },
    // spec 13 กฎ 25 (KYC-12b): รหัสที่รู้จัก (เช่น AFFILIATE_PAYOUT_INFO_REQUIRED) → ข้อความ i18n; อื่นๆ ข้อความเดิมของ backend
    onError: (e: Error) => {
      toast.error(payoutActionErrorMessage(e))
      onClose()
      return refetch()
    },
  })

  // XP-N20 (spec 12 กฎ 43f): ยอดที่โอนจริง = ยอดสุทธิหลังหักภาษี (manual ตั้งแต่ XP-N19); payout ก่อน XP-N19 ไม่มี net → ยอดเดิม
  const wht = withholdingSummary(payout)

  const confirm = form.handleSubmit(({ reference }) =>
    submitOnce(() => markPaid.mutateAsync(reference).catch(() => undefined))
  )

  return (
    <Prompt open variant="confirmation" onOpenChange={(open) => !open && !markPaid.isPending && onClose()}>
      <Prompt.Content {...restoreFocus}>
        <Form {...form}>
          <KeyboundForm noValidate onSubmit={confirm}>
            <Prompt.Header>
              <Prompt.Title>{t("markPaid.title")}</Prompt.Title>
              <Prompt.Description>
                {t("markPaid.description", {
                  amount: getLocaleAmount(castNumber(payout.net_amount ?? payout.amount), payout.currency),
                })}
                {/* อยู่ใน Description เดียวกัน (id ของ aria-describedby ไม่ซ้ำ) แยกบรรทัด */}
                {wht && (
                  <span className="mt-2 block" data-testid="affiliate-payout-mark-paid-wht">
                    {wht}
                  </span>
                )}
              </Prompt.Description>
            </Prompt.Header>
            <div className="px-6 pb-6">
              <Form.Field
                control={form.control}
                name="reference"
                render={({ field }) => (
                  <Form.Item>
                    <Form.Label>{t("markPaid.reference")}</Form.Label>
                    <Form.Control>
                      <Input {...field} size="small" data-testid="affiliate-payout-mark-paid-reference" />
                    </Form.Control>
                  </Form.Item>
                )}
              />
            </div>
            <Prompt.Footer>
              <Prompt.Cancel disabled={markPaid.isPending} data-testid="affiliate-payout-mark-paid-dismiss">
                {t("markPaid.dismiss")}
              </Prompt.Cancel>
              <Button
                size="small"
                type="submit"
                isLoading={markPaid.isPending}
                disabled={markPaid.isPending}
                data-testid="affiliate-payout-mark-paid-confirm"
              >
                {t("markPaid.confirm")}
              </Button>
            </Prompt.Footer>
          </KeyboundForm>
        </Form>
      </Prompt.Content>
    </Prompt>
  )
}
