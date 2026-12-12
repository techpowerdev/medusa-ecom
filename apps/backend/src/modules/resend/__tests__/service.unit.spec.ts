import { randomBytes } from "node:crypto"
import ResendNotificationProviderService from "../service"
import { encryptSecret, parseEncryptionKey } from "../../evoucher/utils/crypto"

const mockSend = jest.fn()

// ห้ามเรียก Resend API จริงใน test — mock SDK ทั้งก้อน
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockSend },
  })),
}))

const logger = {
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
} as any

const order = {
  id: "order_01",
  display_id: 7,
  email: "somchai@example.com",
  currency_code: "thb",
  total: 100,
  subtotal: 100,
  shipping_total: 0,
  tax_total: 7,
  items: [],
}

const buildService = () =>
  new ResendNotificationProviderService(
    { logger },
    { api_key: "re_test_dummy", from: "Shop <shop@example.com>" }
  )

describe("ResendNotificationProviderService", () => {
  beforeEach(() => {
    mockSend.mockReset()
  })

  it("uses the notification-resend identifier", () => {
    expect(ResendNotificationProviderService.identifier).toEqual("notification-resend")
  })

  describe("validateOptions", () => {
    it("requires api_key", () => {
      expect(() =>
        ResendNotificationProviderService.validateOptions({ from: "a@b.co" })
      ).toThrow(/api_key/)
    })

    it("requires from", () => {
      expect(() =>
        ResendNotificationProviderService.validateOptions({ api_key: "re_x" })
      ).toThrow(/from/)
    })

    it("accepts valid options", () => {
      expect(() =>
        ResendNotificationProviderService.validateOptions({ api_key: "re_x", from: "a@b.co" })
      ).not.toThrow()
    })
  })

  describe("send", () => {
    it("sends the rendered template through the Resend client and returns its id", async () => {
      mockSend.mockResolvedValue({ data: { id: "email_123" }, error: null })

      const result = await buildService().send({
        to: "somchai@example.com",
        channel: "email",
        template: "order-placed",
        data: { order },
      } as any)

      expect(result).toEqual({ id: "email_123" })
      expect(mockSend).toHaveBeenCalledTimes(1)
      const payload = mockSend.mock.calls[0][0]
      expect(payload.from).toEqual("Shop <shop@example.com>")
      expect(payload.to).toEqual(["somchai@example.com"])
      expect(payload.subject).toContain("#7")
      expect(payload.html).toContain("฿100.00")
    })

    it("prefers notification.from over the default sender", async () => {
      mockSend.mockResolvedValue({ data: { id: "email_1" }, error: null })

      await buildService().send({
        to: "somchai@example.com",
        from: "Promo <promo@example.com>",
        channel: "email",
        template: "order-placed",
        data: { order },
      } as any)

      expect(mockSend.mock.calls[0][0].from).toEqual("Promo <promo@example.com>")
    })

    it("throws for an unknown template without calling Resend", async () => {
      await expect(
        buildService().send({
          to: "somchai@example.com",
          channel: "email",
          template: "does-not-exist",
          data: {},
        } as any)
      ).rejects.toThrow(/does-not-exist/)

      expect(mockSend).not.toHaveBeenCalled()
    })

    it("throws when Resend returns an error so the notification is marked failed", async () => {
      mockSend.mockResolvedValue({
        data: null,
        error: { name: "validation_error", message: "Invalid `to` field" },
      })

      await expect(
        buildService().send({
          to: "bad",
          channel: "email",
          template: "order-placed",
          data: { order },
        } as any)
      ).rejects.toThrow(/Invalid `to` field/)
    })
    describe("evoucher.delivered (EV-4: ciphertext ใน notification.data)", () => {
      const keyHex = randomBytes(32).toString("hex")
      const key = parseEncryptionKey(keyHex)
      const notification = {
        to: "somchai@example.com",
        channel: "email",
        template: "evoucher.delivered",
        data: {
          order: { id: "order_01", display_id: 7 },
          vouchers: [
            {
              title: "Lotus 500",
              partner: { name: "Lotus" },
              how_to_use: "แสดง code",
              codes: [{ code: encryptSecret("LOTUS-0001", key), pin: encryptSecret("9876", key), expires_at: null }],
            },
          ],
        },
      } as any

      it("decrypts code and PIN only when rendering the email", async () => {
        mockSend.mockResolvedValue({ data: { id: "email_ev" }, error: null })
        const service = new ResendNotificationProviderService(
          { logger },
          { api_key: "re_test_dummy", from: "Shop <shop@example.com>", evoucher_encryption_key: keyHex }
        )

        await service.send(notification)

        const html = mockSend.mock.calls[0][0].html
        expect(html).toContain("LOTUS-0001")
        expect(html).toContain("9876")
        expect(JSON.stringify(notification.data)).not.toContain("LOTUS-0001")
      })

      it("fails (notification marked failed) when the evoucher key is not configured", async () => {
        await expect(buildService().send(notification)).rejects.toThrow(/EVOUCHER_ENCRYPTION_KEY/)
        expect(mockSend).not.toHaveBeenCalled()
      })
    })

    // LINE-3b (spec 11 กฎ 7c): OTP ใน notification.data เป็น ciphertext แบบ EV-4 ด้วยกุญแจย่อยของตัวเอง
    describe("line-email-otp", () => {
      const keyHex = randomBytes(32).toString("hex")
      const notification = {
        to: "typed@example.com",
        channel: "email",
        template: "line-email-otp",
        data: { code: encryptSecret("042917", parseEncryptionKey(keyHex)), expires_in_minutes: 15 },
      } as any

      it("decrypts the OTP only when rendering the email", async () => {
        mockSend.mockResolvedValue({ data: { id: "email_otp" }, error: null })
        const service = new ResendNotificationProviderService(
          { logger },
          { api_key: "re_test_dummy", from: "Shop <shop@example.com>", line_otp_encryption_key: keyHex }
        )

        await service.send(notification)

        expect(mockSend.mock.calls[0][0].html).toContain("042917")
        expect(mockSend.mock.calls[0][0].subject).not.toContain("042917")
        expect(JSON.stringify(notification.data)).not.toContain("042917")
      })

      it("fails without the line_otp key (the evoucher key cannot decrypt it)", async () => {
        const service = new ResendNotificationProviderService(
          { logger },
          { api_key: "re_test_dummy", from: "Shop <shop@example.com>", evoucher_encryption_key: randomBytes(32).toString("hex") }
        )
        // LINE-F1: ข้อความชี้ JWT_SECRET (ที่มาของกุญแจย่อย) ไม่ใช่ EVOUCHER_ENCRYPTION_KEY
        await expect(service.send(notification)).rejects.toThrow(/JWT_SECRET/)
        expect(mockSend).not.toHaveBeenCalled()
      })
    })
  })
})
