import { EmailTemplates, renderEmailTemplate } from "../templates"

const order = {
  id: "order_01",
  display_id: 1042,
  email: "somchai@example.com",
  currency_code: "thb",
  total: 1605,
  subtotal: 1500,
  shipping_total: 105,
  tax_total: 105,
  customer: { first_name: "Somchai" },
  items: [
    {
      id: "ordli_01",
      product_title: "Thai Tea <Limited>",
      variant_title: "500g",
      quantity: 2,
      total: 1500,
    },
  ],
}

describe("renderEmailTemplate", () => {
  describe("order-placed", () => {
    it("renders subject with display id and an html body with items and THB totals", () => {
      const email = renderEmailTemplate(EmailTemplates.ORDER_PLACED, { order })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("#1042")
      expect(email!.html).toContain("Somchai")
      expect(email!.html).toContain("500g")
      expect(email!.html).toContain("× 2")
      // Intl th-TH THB format: ฿1,605.00
      expect(email!.html).toContain("฿1,605.00")
      expect(email!.html).toContain("฿105.00")
    })

    it("escapes html in user-controlled values", () => {
      const email = renderEmailTemplate(EmailTemplates.ORDER_PLACED, {
        order: { ...order, customer: { first_name: "<script>x</script>" } },
      })

      expect(email!.html).not.toContain("<script>")
      expect(email!.html).toContain("&lt;script&gt;")
      expect(email!.html).toContain("Thai Tea &lt;Limited&gt;")
    })
  })

  describe("order-shipped", () => {
    it("renders subject with display id and lists tracking numbers", () => {
      const email = renderEmailTemplate(EmailTemplates.ORDER_SHIPPED, {
        order,
        fulfillment: {
          labels: [
            { tracking_number: "TH123456789", tracking_url: "https://track.example.com/TH123456789" },
          ],
        },
      })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("#1042")
      expect(email!.html).toContain("TH123456789")
      expect(email!.html).toContain('href="https://track.example.com/TH123456789"')
      expect(email!.html).toContain("500g")
    })

    it("lists shipped items with quantity but without prices (CORE-11)", () => {
      const email = renderEmailTemplate(EmailTemplates.ORDER_SHIPPED, {
        order: {
          ...order,
          items: [{ id: "ordli_01", product_title: "Thai Tea", variant_title: "500g", quantity: 1 }],
        },
        fulfillment: { labels: [] },
      })

      expect(email!.html).toContain("Thai Tea — 500g × 1")
      expect(email!.html).not.toContain("฿")
    })

    it("renders without tracking labels", () => {
      const email = renderEmailTemplate(EmailTemplates.ORDER_SHIPPED, {
        order,
        fulfillment: { labels: [] },
      })

      expect(email!.html).toContain("#1042")
    })

    it("drops non-http tracking urls", () => {
      const email = renderEmailTemplate(EmailTemplates.ORDER_SHIPPED, {
        order,
        fulfillment: {
          labels: [{ tracking_number: "TH1", tracking_url: "javascript:alert(1)" }],
        },
      })

      expect(email!.html).not.toContain("javascript:")
      expect(email!.html).toContain("TH1")
    })
  })

  it("returns null for an unknown template", () => {
    expect(renderEmailTemplate("unknown", { order })).toBeNull()
  })

  describe("e-voucher admin emails (EV-5)", () => {
    it("renders the low-stock alert with pool name, available count and threshold", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_LOW_STOCK, {
        pool: { id: "evpool_1", name: "Lotus <500>", available: 3, low_stock_threshold: 20 },
      })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("Lotus")
      expect(email!.html).toContain("Lotus &lt;500&gt;")
      expect(email!.html).toContain("<b>3</b>")
      expect(email!.html).toContain("<b>20</b>")
    })

    it("renders the daily expiry summary with voided counts per pool", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_EXPIRY_SUMMARY, {
        date: "2026-10-25",
        total_voided: 5,
        pools: [
          { id: "evpool_1", name: "Lotus 500", voided: 2 },
          { id: "evpool_2", name: "Big C <100>", voided: 3 },
        ],
      })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("2026-10-25")
      expect(email!.html).toContain("Lotus 500")
      expect(email!.html).toContain("Big C &lt;100&gt;")
      expect(email!.html).toContain("<b>5</b>")
    })

    // EV-12 (กฎข้อ 12b d): แสดงจำนวนที่เว้น + วันหมดอายุเร็วสุด และเตือนเฉพาะ pool ที่ code ไม่พอสำหรับ order ที่จอง
    it("renders kept codes with their earliest expiry and a shortfall warning only for short pools", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_EXPIRY_SUMMARY, {
        date: "2026-10-27",
        total_voided: 1,
        pools: [
          { id: "evpool_p", name: "Pool P", voided: 1, kept: 2, kept_earliest_expires_at: "2026-10-31T01:00:00.000Z", shortfall: 0 },
          { id: "evpool_s", name: "Pool S", voided: 0, kept: 1, kept_earliest_expires_at: "2026-10-30T01:00:00.000Z", shortfall: 2 },
          { id: "evpool_q", name: "Pool Q", voided: 2, kept: 0, kept_earliest_expires_at: null, shortfall: 0 },
        ],
      })!

      const row = (name: string) => email.html.slice(email.html.indexOf(name)).split("</tr>")[0]
      expect(row("Pool P")).toContain("2026-10-31")
      expect(row("Pool P")).not.toContain("code ไม่พอสำหรับ order ที่จอง")
      expect(row("Pool S")).toContain("code ไม่พอสำหรับ order ที่จอง")
      expect(row("Pool S")).toMatch(/ขาด\s*<b>2<\/b>/)
      expect(row("Pool Q")).not.toContain("code ไม่พอสำหรับ order ที่จอง")
    })
  })
  describe("e-voucher delivery emails (EV-4)", () => {
    const delivered = {
      order: { id: "order_01", display_id: 1042 },
      vouchers: [
        {
          title: "Lotus Gift Voucher <500>",
          partner: { name: "Lotus", logo_url: "https://cdn.example.com/lotus.png" },
          how_to_use: "แสดง code ที่แคชเชียร์ <ทุกสาขา>",
          validity_note: "ใช้ได้ทุกสาขา",
          // code/PIN ใน notification.data เป็น ciphertext เสมอ — ถอดตอน render เท่านั้น
          codes: [
            { code: "enc:LOTUS-0001", pin: "enc:1111", expires_at: "2026-12-31T16:59:59.999Z" },
            { code: "enc:LOTUS-0002", pin: null, expires_at: null },
          ],
        },
      ],
    }

    const decrypt = (value: string) => value.replace(/^enc:/, "")

    it("renders every code with PIN, expiry (Thai date), partner logo and how-to-use block", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_DELIVERED, delivered, { decrypt })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("#1042")
      expect(email!.html).toContain("LOTUS-0001")
      expect(email!.html).toContain("LOTUS-0002")
      expect(email!.html).toContain("1111")
      // 2026-12-31T16:59:59.999Z = สิ้นวัน 31 ธ.ค. 2026 เวลาไทย
      expect(email!.html).toContain("2026-12-31")
      expect(email!.html).toContain('src="https://cdn.example.com/lotus.png"')
      expect(email!.html).toContain("แสดง code ที่แคชเชียร์ &lt;ทุกสาขา&gt;")
      expect(email!.html).toContain("Lotus Gift Voucher &lt;500&gt;")
      expect(email!.html).toContain("ใช้ได้ทุกสาขา")
      expect(email!.html).not.toContain("enc:")
    })

    it("refuses to render codes without a decrypt function", () => {
      expect(() => renderEmailTemplate(EmailTemplates.EVOUCHER_DELIVERED, delivered)).toThrow(/decrypt/)
    })

    it("renders the delivery-failed admin alert with the order id", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_DELIVERY_FAILED, {
        order: { id: "order_01", display_id: 1042, email: "somchai@example.com" },
        error: "resend down <x>",
      })

      expect(email!.subject).toContain("#1042")
      expect(email!.html).toContain("order_01")
      expect(email!.html).toContain("somchai@example.com")
      expect(email!.html).toContain("resend down &lt;x&gt;")
    })

    it("drops a non-http partner logo url", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_DELIVERED, {
        ...delivered,
        vouchers: [{ ...delivered.vouchers[0], partner: { name: "Lotus", logo_url: "javascript:alert(1)" } }],
      }, { decrypt })

      expect(email!.html).not.toContain("javascript:")
    })

    it("renders the backordered admin alert with order and the short line items", () => {
      const email = renderEmailTemplate(EmailTemplates.EVOUCHER_BACKORDERED, {
        order: { id: "order_01", display_id: 1042, email: "somchai@example.com" },
        items: [{ line_item_id: "ordli_01", title: "Lotus <500>", quantity: 2, pool_name: "Lotus pool" }],
      })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("#1042")
      expect(email!.html).toContain("order_01")
      expect(email!.html).toContain("somchai@example.com")
      expect(email!.html).toContain("Lotus &lt;500&gt;")
      expect(email!.html).toContain("× 2")
      expect(email!.html).toContain("Lotus pool")
    })
  })

  // PAY-6b (spec 06 กฎข้อ 7D, ADR-015 D): อีเมลถึง OPS_ALERT_EMAIL เมื่อ webhook ชำระแล้วแต่หา session ไม่เจอ
  describe("payment-webhook-orphan", () => {
    it("renders the PI id, session id, amount and the runbook title (escaped)", () => {
      const email = renderEmailTemplate(EmailTemplates.PAYMENT_WEBHOOK_ORPHAN, {
        provider: "stripe-promptpay_stripe",
        session_id: "payses_<x>",
        payment_intent: "pi_123",
        amount: 500,
      })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("PAYMENT_WEBHOOK_SESSION_NOT_FOUND")
      expect(email!.subject).toContain("pi_123")
      expect(email!.html).toContain("pi_123")
      expect(email!.html).toContain("payses_&lt;x&gt;")
      expect(email!.html).toContain("stripe-promptpay_stripe")
      expect(email!.html).toContain("500")
      expect(email!.html).toContain("เงินถูกตัดแต่ไม่มี order (ADR-015)")
    })
  })

  // PAY-20 (spec 06 กฎข้อ 22c, ADR-029): อีเมล ops เมื่อคืนเงินล้ม/ค้าง — template เดียวใช้ร่วม PAY-21 (ระบุแหล่งใน data)
  describe("refund-failed", () => {
    it("renders the code, refund/payment ids, amount, cart/order and the ADR-029 runbook title (escaped)", () => {
      const email = renderEmailTemplate(EmailTemplates.REFUND_FAILED, {
        code: "REFUND_FAILED",
        source: "medusa",
        refund_id: "ref_1",
        payment_id: "pay_<1>",
        amount: "810",
        currency_code: "thb",
        provider_id: "pp_stripe-promptpay_stripe",
        cart_id: "cart_1",
        order_id: null,
        note: "Refunded due to cart completion failure",
      })

      expect(email).not.toBeNull()
      expect(email!.subject).toContain("REFUND_FAILED")
      expect(email!.subject).toContain("pay_<1>")
      for (const text of ["ref_1", "pay_&lt;1&gt;", "810", "thb", "pp_stripe-promptpay_stripe", "cart_1", "medusa", "Refunded due to cart completion failure"]) {
        expect(email!.html).toContain(text)
      }
      expect(email!.html).not.toContain("pay_<1>")
      expect(email!.html).toContain("คืนเงินล้ม/ค้าง (ADR-029)")
    })

    it("skips rows that are not present (e.g. order_id of a cart payment)", () => {
      const email = renderEmailTemplate(EmailTemplates.REFUND_FAILED, { code: "REFUND_STUCK", refund_id: "ref_2", payment_id: "pay_2" })
      expect(email!.subject).toContain("REFUND_STUCK")
      expect(email!.html).not.toContain("Order:")
    })
  })

  // XP-5a (spec 12 กฎ 15): อีเมล ops ของ payout Xendit — id/เหตุ/รหัสเท่านั้น (ไม่มีข้อมูลบัญชี — กฎ 17)
  describe("xendit-payout-alert", () => {
    it("renders the code, payout/affiliate ids, reason and note (escaped) and skips empty rows", () => {
      const email = renderEmailTemplate(EmailTemplates.XENDIT_PAYOUT_ALERT, {
        code: "XENDIT_PAYOUT_DUPLICATE_RISK",
        payout_id: "affpay_<1>",
        affiliate_id: "aff_1",
        reason: "duplicate_risk",
        status: "processing",
        error_code: "DUPLICATE_ERROR",
        note: "เสี่ยงจ่ายซ้ำ",
      })
      expect(email!.subject).toContain("XENDIT_PAYOUT_DUPLICATE_RISK")
      expect(email!.subject).toContain("affpay_<1>")
      for (const text of ["affpay_&lt;1&gt;", "aff_1", "duplicate_risk", "processing", "DUPLICATE_ERROR", "เสี่ยงจ่ายซ้ำ"]) {
        expect(email!.html).toContain(text)
      }
      expect(email!.html).not.toContain("affpay_<1>")
      expect(email!.html).not.toContain("Failure code:")
    })
  })

  // GB-4 (spec 04 กฎข้อ 9): อีเมลถึงสมาชิกกลุ่ม — ข้อความไทย (ADR-014)
  describe("group buy emails (GB-4)", () => {
    const data = {
      order: { id: "order_01", display_id: 1042, currency_code: "thb", total: 350 },
      pay_url: "https://shop.example/account/orders/order_01/pay",
      pay_deadline_at: "2026-10-27T10:00:00.000Z",
    }

    it("renders the succeeded email with the pay link, Bangkok deadline and discounted total", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_SUCCEEDED, data)
      expect(email!.subject).toMatch(/[\u0E00-\u0E7F]/)
      expect(email!.html).toContain('href="https://shop.example/account/orders/order_01/pay"')
      expect(email!.html).toContain("฿350.00")
      expect(email!.html).toContain("17:00")
    })

    it("drops a non-http pay url", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_SUCCEEDED, { ...data, pay_url: "javascript:x" })
      expect(email!.html).not.toContain("javascript:")
    })

    it("renders the failed email in Thai with the order number", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_FAILED, { order: data.order })
      expect(email!.subject).toMatch(/[\u0E00-\u0E7F]/)
      expect(email!.html).toContain("#1042")
    })

    // GB-5 (review #185): alert ถึง ops เมื่อเงินเข้าแต่ไม่มี order ที่ใช้ได้
    it("renders the paid-without-order ops alert with ids, reason and the runbook title (escaped)", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_PAID_WITHOUT_ORDER, {
        reason: "convert_failed",
        membership_id: "gbmem_<1>",
        order_id: "order_01",
        payment_id: "pay_01",
        amount: "700",
        error: "Not enough stock",
      })
      expect(email!.subject).toContain("GROUP_BUY_PAID_WITHOUT_ORDER")
      expect(email!.subject).toContain("order_01")
      expect(email!.html).toContain("gbmem_&lt;1&gt;")
      expect(email!.html).toContain("pay_01")
      expect(email!.html).toContain("convert_failed")
      expect(email!.html).toContain("Not enough stock")
      expect(email!.html).toContain("group buy: เงินเข้าแต่ไม่มี order")
    })

    // GB-21 กฎข้อ 44: alert เหตุ membership_cancelled มีผลการคืนเงินอัตโนมัติ
    it.each(["refunded", "refund_failed"])("renders refund_result=%s in the paid-without-order ops alert", (result) => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_PAID_WITHOUT_ORDER, {
        reason: "membership_cancelled",
        membership_id: "gbmem_01",
        order_id: "order_01",
        payment_id: "pay_01",
        amount: "700",
        refund_result: result,
      })
      expect(email!.html).toContain(`<b>${result}</b>`)
      expect(email!.html).toContain("GET /admin/payments/pay_01")
    })

    // GB-20b กฎข้อ 50 (d): alert ถึง ops เมื่อตรวจสถานะที่ provider ไม่ได้จนเลย 15 นาที
    it("renders the payment-check give-up ops alert with ids, deadline, error and the ADR-015 runbook (escaped)", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_PAYMENT_CHECK_GAVE_UP, {
        membership_id: "gbmem_<1>",
        order_id: "order_01",
        pay_deadline_at: "2026-11-21T10:00:00.000Z",
        sessions: "payses_01",
        error: "provider down",
      })
      expect(email!.subject).toContain("GROUP_BUY_PAYMENT_CHECK_GAVE_UP")
      expect(email!.subject).toContain("order_01")
      expect(email!.html).toContain("gbmem_&lt;1&gt;")
      expect(email!.html).toContain("payses_01")
      expect(email!.html).toContain("2026-11-21T10:00:00.000Z")
      expect(email!.html).toContain("provider down")
      expect(email!.html).toContain("เงินถูกตัดแต่ไม่มี order (ADR-015)")
    })

    // GB-28 กฎข้อ 53 (a), AC-71 (a): alert ส่งก่อน expire → ห้ามบอกว่ายกเลิกสิทธิ์แล้ว
    it("payment-check give-up alert says the membership is being cancelled, not already cancelled", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_PAYMENT_CHECK_GAVE_UP, {
        membership_id: "gbmem_01",
        order_id: "order_01",
      })
      expect(email!.subject).not.toContain("ยกเลิกสิทธิ์แล้ว")
      expect(email!.html).not.toContain("ยกเลิกสิทธิ์แล้ว")
      expect(email!.html).toContain("กำลังยกเลิกสิทธิ์ — ตรวจผลใน admin")
    })

    // GB-5 (AC-10): อีเมล "หมดเวลาชำระเงิน"
    it("renders the payment-expired email in Thai with the order number", () => {
      const email = renderEmailTemplate(EmailTemplates.GROUP_BUY_PAYMENT_EXPIRED, { order: data.order })
      expect(email!.subject).toMatch(/[฀-๿]/)
      expect(email!.html).toContain("#1042")
    })
  })

  // LINE-3b (spec 11 กฎ 7c, ADR-048 D9): รหัสอย่างเดียว ไม่มีลิงก์ ไม่มีรหัสในหัวเรื่อง; code ใน data เป็น ciphertext
  describe("line-email-otp", () => {
    const decryptLineOtp = (ciphertext: string) => (ciphertext === "v1:cipher" ? "042917" : "<b>1</b>")

    it("decrypts the 6-digit code and renders it large and monospaced in Thai, with no link and no code in the subject", () => {
      const email = renderEmailTemplate(
        EmailTemplates.LINE_EMAIL_OTP,
        { code: "v1:cipher", expires_in_minutes: 15 },
        { decryptLineOtp }
      )!
      expect(email.subject).toMatch(/[\u0E00-\u0E7F]/)
      expect(email.subject).not.toContain("042917")
      expect(email.html).toMatch(/font-family:[^"]*monospace[^"]*">042917</)
      expect(email.html).not.toContain("v1:cipher")
      expect(email.html).toContain("15 นาที")
      expect(email.html).not.toMatch(/<a\s|href=/i)
    })

    it("escapes the decrypted value instead of rendering html", () => {
      const email = renderEmailTemplate(EmailTemplates.LINE_EMAIL_OTP, { code: "v1:other" }, { decryptLineOtp })!
      expect(email.html).not.toContain("<b>1</b>")
    })

    it("refuses to render without a decrypt function", () => {
      expect(() => renderEmailTemplate(EmailTemplates.LINE_EMAIL_OTP, { code: "v1:cipher" })).toThrow(/decrypt/)
    })
  })
})
