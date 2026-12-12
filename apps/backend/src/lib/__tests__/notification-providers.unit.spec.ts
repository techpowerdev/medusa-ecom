import { createHmac } from "crypto"
import { buildNotificationProviders } from "../notification-providers"

describe("buildNotificationProviders", () => {
  it("falls back to Medusa's local provider for email (and feed) when RESEND_API_KEY is missing", () => {
    const providers = buildNotificationProviders({})

    expect(providers).toEqual([
      expect.objectContaining({
        resolve: "@medusajs/medusa/notification-local",
        id: "local",
        options: expect.objectContaining({ channels: ["feed", "email"] }),
      }),
    ])
  })

  it("treats an empty RESEND_API_KEY as missing", () => {
    const providers = buildNotificationProviders({ RESEND_API_KEY: "" })

    expect(providers).toHaveLength(1)
    expect(providers[0].resolve).toEqual("@medusajs/medusa/notification-local")
  })

  it("uses the Resend provider for email and keeps local for the admin feed when the key is set", () => {
    const providers = buildNotificationProviders({
      RESEND_API_KEY: "re_from_env",
      RESEND_FROM_EMAIL: "Shop <shop@example.com>",
      EVOUCHER_ENCRYPTION_KEY: "ab".repeat(32),
      JWT_SECRET: "jwt-secret-for-test",
    })

    expect(providers).toEqual([
      expect.objectContaining({
        resolve: "@medusajs/medusa/notification-local",
        id: "local",
        options: expect.objectContaining({ channels: ["feed"] }),
      }),
      {
        resolve: "./src/modules/resend",
        id: "resend",
        options: {
          channels: ["email"],
          api_key: "re_from_env",
          from: "Shop <shop@example.com>",
          // EV-4: ถอด code/PIN ของ e-voucher ตอน render อีเมล (notification.data เก็บ ciphertext)
          evoucher_encryption_key: "ab".repeat(32),
          // LINE-3b: กุญแจย่อย HMAC(JWT_SECRET, "line-otp-enc-v1") — ถอด OTP ตอน render
          line_otp_encryption_key: createHmac("sha256", "jwt-secret-for-test").update("line-otp-enc-v1").digest("hex"),
        },
      },
    ])
  })
})
