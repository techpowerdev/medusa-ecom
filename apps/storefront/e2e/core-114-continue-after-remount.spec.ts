import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import {
  CARD_PROVIDER,
  HAS_STRIPE_UI,
  PROMPTPAY_PROVIDER,
  cartIdOf,
  cartPaymentState,
  checkoutToPayment,
  continueToReview,
  fillCard,
  sessionIntentId,
} from "./support/stripe"

// CORE-114: spec 01 กฎข้อ 175, AC-246 — cart มี session Stripe (บัตร/พร้อมเพย์) แล้วเลือก manual → กด Continue ครั้งเดียวต้องไป review
// (เดิม qa #717: PaymentWrapper สลับ StripeWrapper → <div> ทำให้ Payment mount ใหม่ state "ไปต่อเมื่อ session มา" หาย ค้างที่ step=payment)
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-114" } })

const MANUAL = "pp_system_default"
const MANUAL_TITLE = "ชำระเงินแบบแมนนวล"
const CARD_TITLE = "บัตรเครดิต/เดบิต"

test.describe("AC-246: Continue ครั้งเดียวไป review แม้ขั้น payment mount ใหม่", () => {
  test.skip(!HAS_STRIPE_UI, "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน")
  test.setTimeout(120_000)

  const setup = async (page: Page, context: BrowserContext, request: APIRequestContext, baseURL: string) => {
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL, customer)
    await checkoutToPayment(page, context, request, pk, customer, CC, "t-shirt")
    const cartId = await cartIdOf(context)
    return { pk, customer, cartId }
  }

  /** เลือก manual แล้วคลิก Continue ครั้งเดียว (continueToReview ไม่คลิกซ้ำ — review ภายใน 10 วินาที) */
  const manualOnce = async (page: Page) => {
    await page.getByTestId(`payment-option-${MANUAL}`).click()
    await expect(page.getByTestId("submit-payment-button")).toBeEnabled()
    await continueToReview(page)
    await expect(page.getByTestId("payment-session-pending-error")).toHaveCount(0)
    await expect(page.getByTestId("payment-method-summary")).toHaveText(MANUAL_TITLE)
  }

  test("(ก) session บัตร → manual → คลิกครั้งเดียว → review แสดง manual", async ({ page, context, request, baseURL, step, evidence }) => {
    const { pk, customer, cartId } = await setup(page, context, request, baseURL!)

    await step("เลือกบัตรจน cart มี session บัตรและช่องบัตรขึ้น", async () => {
      await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
      await sessionIntentId(request, pk, customer, cartId, CARD_PROVIDER)
      await fillCard(page, "4242424242424242")
    })

    await step("เลือก manual → คลิก Continue ครั้งเดียว → review", async () => {
      await manualOnce(page)
      await evidence("01-card-to-manual-review")
      const { sessions } = await cartPaymentState(request, pk, customer, cartId)
      expect(sessions.map((s) => s.provider_id)).toEqual([MANUAL])
    })
  })

  test("(ข) session พร้อมเพย์ → manual → คลิกครั้งเดียว → review แสดง manual", async ({ page, context, request, baseURL, step, evidence }) => {
    const { pk, customer, cartId } = await setup(page, context, request, baseURL!)

    await step("เลือกพร้อมเพย์จนปุ่ม Continue กดได้ (cart มี session พร้อมเพย์)", async () => {
      await page.getByTestId(`payment-option-${PROMPTPAY_PROVIDER}`).click()
      await expect(page.getByTestId("submit-payment-button")).toBeEnabled({ timeout: 15_000 })
      await sessionIntentId(request, pk, customer, cartId, PROMPTPAY_PROVIDER)
    })

    await step("เลือก manual → คลิก Continue ครั้งเดียว → review", async () => {
      await manualOnce(page)
      await evidence("02-promptpay-to-manual-review")
      const { sessions } = await cartPaymentState(request, pk, customer, cartId)
      expect(sessions.map((s) => s.provider_id)).toEqual([MANUAL])
    })
  })

  test("(ค) manual → review → แก้ไข → บัตร → คลิกครั้งเดียว → review แสดงบัตร", async ({ page, context, request, baseURL, step, evidence }) => {
    const { pk, customer, cartId } = await setup(page, context, request, baseURL!)

    await step("manual → review ด้วยคลิกเดียว", async () => {
      await manualOnce(page)
    })

    await step("แก้ไขขั้น payment → เลือกบัตร → กรอกบัตร → คลิกครั้งเดียว → review", async () => {
      await page.getByTestId("edit-payment-button").click()
      await expect(page).toHaveURL(/[?&]step=payment(&|$)/)
      await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
      await fillCard(page, "4242424242424242")
      await continueToReview(page)
      await expect(page.getByTestId("payment-method-summary")).toHaveText(CARD_TITLE)
      await evidence("03-manual-to-card-review")
      const { sessions } = await cartPaymentState(request, pk, customer, cartId)
      expect(sessions.map((s) => s.provider_id)).toEqual([CARD_PROVIDER])
    })
  })
})
