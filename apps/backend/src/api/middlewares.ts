import { authenticate, configureStoreSearch, defineMiddlewares, type MiddlewareRoute } from '@medusajs/framework/http'
import { affiliatePortalMiddlewares } from './affiliate/middlewares'
import { adminAffiliateMiddlewares } from './admin/affiliate/middlewares'
import { adminEvoucherMiddlewares } from './admin/evoucher/middlewares'
import { adminFlashSaleMiddlewares } from './admin/flash-sales/middlewares'
import { adminGroupBuyMiddlewares } from './admin/group-buy/middlewares'
import { adminPaymentMiddlewares } from './admin/payments/middlewares'
import { adminPromotionLockMiddlewares } from './admin/promotions/group-buy-lock'
import { adminPromotionTaxInclusiveMiddlewares } from './admin/promotions/fixed-tax-inclusive'
import { adminPromotionStorefrontPublicMiddlewares } from './admin/promotions/storefront-public'
import { storeEvoucherMiddlewares } from './store/evouchers/middlewares'
import { storeFlashSaleMiddlewares } from './store/flash-sales/middlewares'
import { storeCustomerMeMiddlewares } from './store/customers/me/middlewares'
import { storeGroupBuyMiddlewares } from './store/group-buy/middlewares'
import { businessErrorHandler } from './error-handler'
import { storeOwnershipMiddlewares } from './store/ownership/middlewares'
import { guardPaidStripeSession } from './store/payment-collections/stripe-session-guard'
import { guardGroupBuyPaymentWindow } from './store/payment-collections/group-buy-payment-guard'
import { resetRefundedCartPaymentCollection } from './store/payment-collections/refunded-collection-reset'
import { checkoutPhaseTiming } from './store/carts/checkout-phase-timing'
import { guardPaidStripeSessionOfCart, guardPaidStripeSessionOfJoinCart } from './store/carts/paid-session-guard'
import { normalizeEmailMiddlewares } from './normalize-email'
import { storeCustomerLineSignupMiddlewares } from './store/customers/line-signup-guard'
import { lineEmailMiddlewares } from './store/customers/line-email/middlewares'

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  errorHandler: businessErrorHandler, // PROMO-2 (spec 03 กฎข้อ 13)
  routes: [
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    // CORE-80 (spec 01 กฎข้อ 138): อีเมลตัวเล็กก่อนถึง auth/customer route ของ Medusa (customer + affiliate เท่านั้น)
    ...normalizeEmailMiddlewares,
    // LINE-2 (spec 11 กฎ 7d): identity LINE ที่ยังไม่มีอีเมลห้ามสร้าง customer (400 LINE_EMAIL_NOT_VERIFIED)
    ...storeCustomerLineSignupMiddlewares,
    // LINE-3b (spec 11 กฎ 7a, 7e): ขอ OTP ยืนยันอีเมลของ identity LINE + ปิด /auth/verification/request ของ Medusa สำหรับ line_otp
    ...lineEmailMiddlewares,
    // Affiliate portal: separate `affiliate` actor type (spec 05, AC-12, AC-18, กฎ 18, Q6)
    ...affiliatePortalMiddlewares,
    ...adminEvoucherMiddlewares,
    // EV-7a (spec 02 กฎข้อ 22, 23): รายการ code ของลูกค้า + field ของ pool/partner บน GET /store/products*
    ...storeEvoucherMiddlewares,
    ...adminFlashSaleMiddlewares,
    ...storeFlashSaleMiddlewares,
    // route ของเราใต้ /store/customers/me/* (FS-20 allowance)
    ...storeCustomerMeMiddlewares,
    ...adminAffiliateMiddlewares,
    ...adminGroupBuyMiddlewares,
    ...storeGroupBuyMiddlewares,
    // PAY-8 (spec 06 กฎข้อ 10): กัน refund ของ admin เมื่อ order มี active order change (B-1)
    ...adminPaymentMiddlewares,
    // GB-25 (spec 04 กฎข้อ 48, ADR-026): ล็อก promotion `GB-<token>` ของกลุ่ม + campaign ของแคมเปญ group buy ที่ไม่ใช่ draft
    ...adminPromotionLockMiddlewares,
    // CORE-N18 (spec 01 กฎข้อ 198, ADR-011 ภาคผนวก r73): fixed ของสกุลรวมภาษีบันทึก is_tax_inclusive: true — หลัง guard ของ GB (198b)
    ...adminPromotionTaxInclusiveMiddlewares,
    // CORE-N30 (spec 01 กฎข้อ 211, ADR-056): metadata.storefront_public เฉพาะโค้ดที่แสดงต่อสาธารณะได้ — หลัง guard เดิมทั้งหมด
    ...adminPromotionStorefrontPublicMiddlewares,
    // CORE-6 (spec 01 "ไม่มี guest"): cart + checkout ต้องมี customer ที่ล็อกอิน (AC-6)
    {
      matcher: '/store/carts*',
      middlewares: [authenticate('customer', ['session', 'bearer'])],
    },
    {
      matcher: '/store/payment-collections*',
      middlewares: [authenticate('customer', ['session', 'bearer'])],
    },
    // CORE-12 (ADR-013): cart/payment collection/shipping options/order ต้องเป็นของ customer ที่ล็อกอิน
    ...storeOwnershipMiddlewares,
    // PAY-6 (spec 06 กฎข้อ 7A, ADR-015): ระบุ method จึงรันหลัง auth + ownership ที่ไม่ระบุ method (ADR-013, AC-13g)
    // GB-20 (spec 04 กฎข้อ 42, ADR-024 a): guard ช่วงชำระของ group buy ก่อน guardPaidStripeSession — ลำดับตาม ADR-025
    // PAY-9 (spec 06 กฎข้อ 11, ADR-025): reset collection ของ cart ที่ถูกคืนเงินครบ — หลัง GB guard ก่อน guardPaidStripeSession
    {
      method: ['POST'],
      matcher: '/store/payment-collections/:id/payment-sessions',
      middlewares: [guardGroupBuyPaymentWindow, resetRefundedCartPaymentCollection, guardPaidStripeSession],
    },
    // PAY-28 (spec 06 กฎข้อ 30a, ADR-036): route แก้ cart ที่ refresh payment collection (Medusa 2.22.1 + `/taxes` ตั้งแต่ 2.23.0 —
    // OPS-47) — ระบุ method จึงรันหลัง auth + ownership แบบ PAY-6; ไม่ครอบ GET, /complete, POST /store/carts
    ...(
      [
        [['POST'], '/store/carts/:id'],
        [['POST'], '/store/carts/:id/line-items'],
        [['POST', 'DELETE'], '/store/carts/:id/line-items/:line_id'],
        [['POST', 'DELETE'], '/store/carts/:id/promotions'],
        [['POST'], '/store/carts/:id/shipping-methods'],
        [['POST'], '/store/carts/:id/customer'],
        [['POST'], '/store/carts/:id/taxes'],
      ] as const
    ).map(([method, matcher]): MiddlewareRoute => ({ method: [...method], matcher, middlewares: [guardPaidStripeSessionOfCart] })),
    // route ของเราที่แก้ cart เดิม: joinGroupWorkflow ใส่ promotion ของกลุ่มใน cart ของ body
    {
      method: ['POST'],
      matcher: '/store/group-buy/groups/:token/join',
      middlewares: [guardPaidStripeSessionOfJoinCart],
    },
    // OPS-20a (spec 07 AC-31): เวลาเข้า/finish ของ complete (log debug เฉพาะ load run) — หลัง auth + ownership แบบเดียวกับ PAY-6
    {
      method: ['POST'],
      matcher: '/store/carts/:id/complete',
      middlewares: [checkoutPhaseTiming],
    },
  ],
})
