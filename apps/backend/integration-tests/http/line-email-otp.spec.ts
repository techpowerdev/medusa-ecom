import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { requestVerificationWorkflow } from "@medusajs/medusa/core-flows"
import { useLineMock } from "../helpers/line"

jest.setTimeout(120 * 1000)

// LINE-3a (docs/spec/11-line-login.md AC-353 ส่วน integration; กฎ 7c; ADR-048 D9):
// config ที่มี { resolve, id: "line_otp" } ใน verification.providers บูตได้ และ requestVerificationWorkflow สร้างแถวได้
// useLineMock ตั้ง LINE_CHANNEL_ID ก่อนบูต (line_otp ลงทะเบียนคู่ provider `line` — src/lib/auth-providers.ts)
useLineMock()

const EMAIL = "otp-3a@example.com"

medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    const auth = () => getContainer().resolve(Modules.AUTH)
    let identityId: string

    beforeEach(async () => {
      const identity = await auth().createAuthIdentities({
        provider_identities: [{ provider: "line", entity_id: "U-otp-3a" }],
      })
      identityId = identity.id
    })

    const input = () => ({
      auth_identity_id: identityId,
      entity_id: EMAIL,
      entity_type: "line_email",
      code_provider: "line_otp",
    })

    it("requestVerificationWorkflow ด้วย code_provider line_otp → สร้างแถวที่มี otp_hmac ไม่มี OTP ดิบ", async () => {
      const { result } = await requestVerificationWorkflow(getContainer()).run({ input: input() })

      expect(result).toEqual(expect.objectContaining({ entity_id: EMAIL, code_provider: "line_otp", auth_identity_id: identityId }))
      const rows = await auth().listAuthVerifications({ auth_identity_id: identityId })
      expect(rows).toHaveLength(1)
      expect(rows[0]).toEqual(expect.objectContaining({ entity_type: "line_email", code_provider: "line_otp", verified_at: null }))
      expect(rows[0].provider_metadata).toEqual({
        otp_hmac: expect.stringMatching(/^[0-9a-f]{64}$/),
        attempts: 0,
        request_count: 1,
        window_started_at: expect.any(String),
        superseded: false,
      })
    })

    it("confirmAuthVerification ผ่าน Auth module: ผิด → attempts บันทึกลง DB ไม่ throw; ถูก → verified_at", async () => {
      const { code } = await auth().requestAuthVerification(input())
      expect(code).toMatch(/^\d{6}$/)
      const wrong = code === "000000" ? "111111" : "000000"

      const failed = await auth().confirmAuthVerification({ auth_identity_id: identityId, code: wrong, code_provider: "line_otp" })
      expect(failed.verified_at).toBeNull()
      expect(failed.provider_metadata).toEqual(expect.objectContaining({ attempts: 1, failure: "invalid" }))
      const [afterWrong] = await auth().listAuthVerifications({ auth_identity_id: identityId })
      expect(afterWrong.provider_metadata).toEqual(expect.objectContaining({ attempts: 1 }))

      const ok = await auth().confirmAuthVerification({ auth_identity_id: identityId, code: code!, code_provider: "line_otp" })
      expect(ok.verified_at).not.toBeNull()
      const [afterOk] = await auth().listAuthVerifications({ auth_identity_id: identityId })
      expect(afterOk.verified_at).not.toBeNull()
    })
  },
})
