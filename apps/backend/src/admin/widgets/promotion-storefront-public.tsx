import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { promotionsQueryKeys } from "@medusajs/dashboard/hooks"
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import { Copy, Label, Switch, Text, toast } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { Container } from "../components/common/container"
import { Header } from "../components/common/header"
import { sdk } from "../lib/client"
import {
  isStorefrontPublic,
  storefrontPromoLink,
  storefrontPublicHint,
  storefrontPublicHintMessage,
} from "../lib/promotion-storefront-public"
import { useSingleFlight } from "../lib/single-flight"

// CORE-N31 (spec 01 กฎข้อ 212, Q-R76-5): สวิตช์ "แสดงในรายการโค้ดของร้าน" (metadata.storefront_public) + ลิงก์แชร์ `/th/promo/<code>`
// ตรวจสิทธิ์จริงที่ backend (guard CORE-N30 กฎ 211b → 400 แสดงเป็น toast); widget ตรวจจาก `data` เท่านั้น (กฎ 212c)
// ใช้ Switch/Copy/toast ของ @medusajs/ui, Container/Header ตาม Custom Component Guides (ADR-018) — ไม่มีฟอร์มใหม่ (กฎ 212e)

type StorefrontUrlResponse = { storefront_url: string | null }

const SWITCH_ID = "promotion-storefront-public"

const PromotionStorefrontPublicWidget = ({ data: promotion }: DetailWidgetProps<HttpTypes.AdminPromotion>) => {
  const { t } = useTranslation("ecom-common")
  const queryClient = useQueryClient()
  // กันกดซ้ำ (CLAUDE.md): คลิกซ้อนใน tick เดียวยังไม่เห็น isPending → single-flight + disabled จน refetch เสร็จ
  const [runOnce, locked] = useSingleFlight()
  const checked = isStorefrontPublic(promotion)
  const hint = storefrontPublicHint(promotion)

  // กฎ 212d: STOREFRONT_URL ตั้งตอน runtime → อ่านจาก backend ครั้งเดียวต่อ session ของ admin
  const storefrontUrl = useQuery({
    queryKey: ["storefront-url"],
    queryFn: () => sdk.client.fetch<StorefrontUrlResponse>("/admin/storefront-url"),
    staleTime: Infinity,
  })
  const link = storefrontUrl.isPending ? null : storefrontPromoLink(storefrontUrl.data?.storefront_url, promotion.code)

  const update = useMutation({
    mutationFn: (value: boolean) =>
      sdk.admin.promotion.update(promotion.id, { metadata: { storefront_public: value } }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: promotionsQueryKeys.detail(promotion.id) }),
        queryClient.invalidateQueries({ queryKey: promotionsQueryKeys.lists() }),
      ])
      toast.success(t("storefrontPublic.saved"))
    },
    // 400 ของ guard (กฎ 211b) = ข้อความสองภาษาคงที่จาก backend; สวิตช์อ่านค่าจาก data จึงคงค่าเดิมเอง
    onError: (error: Error) => {
      toast.error(error.message || t("storefrontPublic.saveFailed"))
    },
  })

  const onCheckedChange = (value: boolean) =>
    runOnce(() => update.mutateAsync(value).catch(() => undefined))

  return (
    <Container data-testid="promotion-storefront-public">
      <Header title={t("storefrontPublic.title")} />
      <div className="flex flex-col gap-y-2 px-6 py-4">
        <div className="flex items-center justify-between gap-x-4">
          <Label htmlFor={SWITCH_ID} size="small" weight="plus">
            {t("storefrontPublic.switchLabel")}
          </Label>
          {/* ปิดได้ทุกเมื่อ (กฎ 211a) — ข้อห้ามของกฎ 212c ปิดเฉพาะการเปิด */}
          <Switch
            id={SWITCH_ID}
            data-testid="promotion-storefront-public-switch"
            checked={checked}
            disabled={locked || update.isPending || (hint?.blocked === true && !checked)}
            onCheckedChange={onCheckedChange}
          />
        </div>
        {hint && (
          <Text size="small" className="text-ui-fg-subtle" data-testid="promotion-storefront-public-hint">
            {storefrontPublicHintMessage(hint.hint)}
          </Text>
        )}
      </div>
      {link && (
        <div className="flex flex-col gap-y-1 px-6 py-4">
          <Text size="small" weight="plus">
            {t("storefrontPublic.linkLabel")}
          </Text>
          <div className="flex items-center gap-x-2">
            <Text size="small" className="text-ui-fg-subtle min-w-0 break-all" data-testid="promotion-storefront-link">
              {link}
            </Text>
            <Copy
              content={link}
              aria-label={t("storefrontPublic.copyLink")}
              data-testid="promotion-storefront-link-copy"
            />
          </div>
        </div>
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  id: "promotion-storefront-public",
  zone: "promotion.details.side",
})

export default PromotionStorefrontPublicWidget
