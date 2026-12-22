import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createStep, createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { existsSync, readdirSync, rmSync } from "fs"
import path from "path"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { setPayeeVerificationStep, type SetPayeeVerificationInput } from "../../src/workflows/affiliate/payee-verification"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile, payeeBody } from "../helpers/affiliate-payee"
import { useXenditMock } from "../helpers/xendit"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// module xendit_payout ลงทะเบียนตาม XENDIT_SECRET_KEY (spec 12 กฎ 19) — mock ตั้ง env ก่อน runner บูต (ประตูถอนต้องเปิดอยู่)
useXenditMock()

type Result = { status: number; data: any }

// ไฟล์เอกสารสังเคราะห์ (magic bytes PNG + ช่องว่าง) — dev/CI ใช้ file-local ที่ <cwd>/private-uploads (KYC-4c)
const privateDir = path.join(process.cwd(), "private-uploads")
const png = (fill: number) => {
  const buf = Buffer.alloc(1024, fill)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf)
  return buf.toString("base64")
}

// AC-425 (compensation ของกฎ 20): step หลังเขียนผลการตรวจล้ม → แถวกลับเป็นค่าเดิมทุก field
const failAfterVerificationStep = createStep("kyc-7b1-fail-after-verification", async () => {
  throw new Error("kyc-7b1 forced failure")
})
const verifyThenFailWorkflow = createWorkflow("kyc-7b1-verify-then-fail", function (input: SetPayeeVerificationInput) {
  const row = setPayeeVerificationStep(input)
  failAfterVerificationStep()
  return new WorkflowResponse(row)
})

// spec 13 AC-425 (KYC-7b1, กฎ 7, 8, 20): แอดมิน verify/reject ข้อมูลผู้รับเงิน — POST /admin/affiliate/affiliates/:id/payee/{verify,reject}
// lock affiliate-payout:<id> ตัวเดียวกับคำขอถอน/การแก้ profile; expected_updated_at ต้องตรง updated_at ของแถว (ไม่งั้น 409 AFFILIATE_PAYEE_CHANGED)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const service = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    const created: string[] = []
    let admin: { userId: string; headers: Record<string, string> }

    beforeEach(async () => {
      admin = await createAdminUser(getContainer())
      // XP-N22 (spec 12 กฎ 43a, AC-439): ไม่ตั้งอัตราหักภาษี = ปิดการถอน/สร้าง payout manual — ตั้ง "0" (ค่าที่คาดเดิมไม่เปลี่ยน)
      await setAffiliateSettings(api, admin.headers, { withdrawal_wht_rate: "0" })
    })
    afterEach(() => {
      // ลบเฉพาะไฟล์ของ affiliate ที่ไฟล์นี้สร้าง (ไฟล์ test อื่นอาจรันขนานใน worker อื่น)
      const ids = created.splice(0)
      if (!existsSync(privateDir)) {
        return
      }
      for (const file of readdirSync(privateDir)) {
        if (ids.some((id) => file.includes(id))) {
          rmSync(path.join(privateDir, file), { force: true })
        }
      }
    })

    // error ของ axios ห่อเป็น object ธรรมดา (circular reference — CLAUDE.md)
    const call = (p: Promise<{ status: number; data: any }>): Promise<Result> =>
      p.then(
        (res) => ({ status: res.status, data: res.data }),
        (e) => {
          if (!e.response) {
            throw new Error(String(e?.message))
          }
          return { status: e.response.status, data: e.response.data }
        }
      )
    const headersOf = (id: string) => ({ headers: affiliateHeaders(getContainer(), id) })

    const adminPayee = (id: string) => call(api.get(`/admin/affiliate/affiliates/${id}/payee`, { headers: admin.headers }))
    const verify = (id: string, body: unknown, headers: Record<string, string> | undefined = admin.headers) =>
      call(api.post(`/admin/affiliate/affiliates/${id}/payee/verify`, body, { headers }))
    const reject = (id: string, body: unknown) =>
      call(api.post(`/admin/affiliate/affiliates/${id}/payee/reject`, body, { headers: admin.headers }))
    const currentUpdatedAt = async (id: string) => {
      const res = await adminPayee(id)
      expect(res.status).toBe(200)
      return res.data.updated_at as string
    }
    const upload = (id: string, kind: "id_card" | "bank_book", fill: number) =>
      call(api.post(`/affiliate/me/payee/documents/${kind}`, { content_base64: png(fill) }, headersOf(id)))
    const portalPayee = (id: string) => call(api.get("/affiliate/me/payee", headersOf(id)))

    /** affiliate active + ฿600 ที่ถอนได้ + profile ครบผ่าน portal API (เอกสารสองใบ) — ยัง pending_review */
    const seedComplete = async (code: string, overrides: Record<string, unknown> = {}, documents = true) => {
      const aff = await service().createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })
      created.push(aff.id)
      await service().createAffiliateCommissionEntries([
        {
          affiliate_id: aff.id,
          program_id: "affprog_kyc7b1",
          order_id: `${code}_o1`,
          line_item_id: `${code}_o1_line`,
          amount: 600,
          currency: "thb",
          status: "approved",
        },
      ])
      expect((await call(api.post("/affiliate/me/payee", payeeBody(overrides), headersOf(aff.id)))).status).toBe(200)
      if (documents) {
        expect((await upload(aff.id, "id_card", 0x20)).status).toBe(200)
        expect((await upload(aff.id, "bank_book", 0x21)).status).toBe(200)
      }
      return aff
    }
    const setFee = async () => {
      expect((await call(api.post("/admin/affiliate/settings", { withdrawal_fee: "15" }, { headers: admin.headers }))).status).toBe(
        200
      )
    }
    const withdrawable = (id: string) => call(api.get("/affiliate/me/withdrawable", headersOf(id)))
    const withdraw = (id: string) =>
      call(api.post("/affiliate/me/withdrawals", { expected_amount: "600", expected_fee: "15", expected_wht_amount: "0" }, headersOf(id)))

    it("pending_review → ถอนไม่ได้; verify ด้วย expected_updated_at ปัจจุบัน → verified (verified_at/by) แล้วถอนได้", async () => {
      await setFee()
      const ann = await seedComplete("ann")

      const before = await withdrawable(ann.id)
      expect(before.data).toEqual(expect.objectContaining({ payout_ready: false, payee_missing: ["verification"] }))
      const denied = await withdraw(ann.id)
      expect(denied.status).toBe(400)
      expect(denied.data.code).toBe("AFFILIATE_PAYOUT_INFO_REQUIRED")

      const res = await verify(ann.id, { expected_updated_at: await currentUpdatedAt(ann.id) })
      expect(res.status).toBe(200)
      expect(res.data.missing).toEqual([])
      expect(res.data.payee.verification).toEqual(
        expect.objectContaining({ status: "verified", rejection_reason: null, verified_by: admin.userId })
      )
      expect(res.data.payee.verification.verified_at).toEqual(expect.any(String))
      // response รูปเดียวกับ GET ของแอดมิน (KYC-7a)
      expect(res.data).toEqual((await adminPayee(ann.id)).data)

      const after = await withdrawable(ann.id)
      expect(after.data).toEqual(expect.objectContaining({ payout_ready: true, payee_missing: [] }))
      expect((await withdraw(ann.id)).status).toBe(200)
    })

    it.each([
      ["phone", (id: string) => call(api.post("/affiliate/me/payee", { phone: "0899999999" }, headersOf(id)))],
      [
        "bank",
        (id: string) =>
          call(
            api.post(
              "/affiliate/me/payee",
              { bank: { bank_code: "TH_SCB", account_number: "9876543210", account_name: "ทดสอบ ระบบ" } },
              headersOf(id)
            )
          ),
      ],
      [
        "ที่อยู่",
        (id: string) =>
          call(api.post("/affiliate/me/payee", { address: { ...payeeBody().address, address_line: "1 ซอยใหม่" } }, headersOf(id))),
      ],
      ["อัปเอกสาร", (id: string) => upload(id, "bank_book", 0x22)],
    ])("verified แล้ว affiliate แก้ %s → กลับ pending_review (ล้าง verified_at/by)", async (_label, edit) => {
      const ann = await seedComplete("ann")
      expect((await verify(ann.id, { expected_updated_at: await currentUpdatedAt(ann.id) })).status).toBe(200)

      expect((await edit(ann.id)).status).toBe(200)

      const res = await adminPayee(ann.id)
      expect(res.data.missing).toEqual(["verification"])
      expect(res.data.payee.verification).toEqual(
        expect.objectContaining({ status: "pending_review", verified_at: null, verified_by: null })
      )
    })

    it("expected_updated_at เก่า (affiliate แก้หลังแอดมินโหลด) → 409 AFFILIATE_PAYEE_CHANGED และสถานะไม่เปลี่ยน", async () => {
      const ann = await seedComplete("ann")
      const loaded = await currentUpdatedAt(ann.id)
      expect((await call(api.post("/affiliate/me/payee", { phone: "0899999999" }, headersOf(ann.id)))).status).toBe(200)
      const fresh = await currentUpdatedAt(ann.id)

      const res = await verify(ann.id, { expected_updated_at: loaded })
      expect(res.status).toBe(409)
      expect(res.data).toEqual(expect.objectContaining({ type: "conflict", code: "AFFILIATE_PAYEE_CHANGED" }))
      const rejected = await reject(ann.id, { expected_updated_at: loaded, reason: "ภาพไม่ชัด" })
      expect(rejected.status).toBe(409)
      expect(rejected.data.code).toBe("AFFILIATE_PAYEE_CHANGED")

      const row = await adminPayee(ann.id)
      expect(row.data.payee.verification.status).toBe("pending_review")
      expect(row.data.updated_at).toBe(fresh)
    })

    it("ขาดเอกสาร → verify 400 AFFILIATE_PAYEE_INCOMPLETE และไม่เขียน", async () => {
      const ann = await seedComplete("ann", {}, false)
      const updatedAt = await currentUpdatedAt(ann.id)

      const res = await verify(ann.id, { expected_updated_at: updatedAt })
      expect(res.status).toBe(400)
      expect(res.data.code).toBe("AFFILIATE_PAYEE_INCOMPLETE")

      const row = await adminPayee(ann.id)
      expect(row.data.payee.verification.status).toBe("pending_review")
      expect(row.data.updated_at).toBe(updatedAt)
    })

    it("ที่อยู่กรอกเอง (address_manual) ครบ → verify 200", async () => {
      const ann = await seedComplete("ann", { address: { ...payeeBody().address, manual: true } })

      const res = await verify(ann.id, { expected_updated_at: await currentUpdatedAt(ann.id) })
      expect(res.status).toBe(200)
      expect(res.data.payee.address.manual).toBe(true)
      expect(res.data.payee.verification.status).toBe("verified")
    })

    it("reject: ไม่มีเหตุผล / ช่องว่าง / ยาว 501 → 400; มีเหตุผล → rejected + portal เห็นเหตุผล; แก้หลัง reject → pending_review", async () => {
      const ann = await seedComplete("ann")
      const expected_updated_at = await currentUpdatedAt(ann.id)

      for (const body of [{ expected_updated_at }, { expected_updated_at, reason: "   " }, { expected_updated_at, reason: "ก".repeat(501) }]) {
        const res = await reject(ann.id, body)
        expect(res.status).toBe(400)
        expect(res.data.type).toBe("invalid_data")
      }

      const res = await reject(ann.id, { expected_updated_at, reason: "  ชื่อบัญชีไม่ตรงบัตร  " })
      expect(res.status).toBe(200)
      expect(res.data.payee.verification).toEqual(
        expect.objectContaining({ status: "rejected", rejection_reason: "ชื่อบัญชีไม่ตรงบัตร", verified_at: null, verified_by: null })
      )
      const portal = await portalPayee(ann.id)
      expect(portal.data.payee.verification).toEqual({ status: "rejected", rejection_reason: "ชื่อบัญชีไม่ตรงบัตร" })
      expect(portal.data.missing).toEqual(["verification"])

      expect((await call(api.post("/affiliate/me/payee", { phone: "0899999999" }, headersOf(ann.id)))).status).toBe(200)
      expect((await portalPayee(ann.id)).data.payee.verification).toEqual({ status: "pending_review", rejection_reason: null })
    })

    it("reject ยาว 500 ตัวอักษรได้; verify หลัง reject ล้างเหตุผล", async () => {
      const ann = await seedComplete("ann")
      const rejected = await reject(ann.id, { expected_updated_at: await currentUpdatedAt(ann.id), reason: "ข".repeat(500) })
      expect(rejected.status).toBe(200)

      const res = await verify(ann.id, { expected_updated_at: rejected.data.updated_at })
      expect(res.status).toBe(200)
      expect(res.data.payee.verification).toEqual(expect.objectContaining({ status: "verified", rejection_reason: null }))
    })

    it("verify พร้อมกันสองครั้ง → 200 + (200 หรือ 409) เท่านั้น และผลสุดท้าย verified", async () => {
      const ann = await seedComplete("ann")
      const expected_updated_at = await currentUpdatedAt(ann.id)

      const results = await Promise.all([verify(ann.id, { expected_updated_at }), verify(ann.id, { expected_updated_at })])

      const statuses = results.map((r) => r.status).sort()
      expect(statuses[0]).toBe(200)
      expect([200, 409]).toContain(statuses[1])
      expect((await adminPayee(ann.id)).data.payee.verification.status).toBe("verified")
    })

    it.each([
      ["ไม่มี expected_updated_at", {}],
      ["null", { expected_updated_at: null }],
      ["ตัวเลข", { expected_updated_at: 0 }],
      ["วันที่ล้วน", { expected_updated_at: "2026-12-20" }],
      ["ไม่มี offset", { expected_updated_at: "2026-12-20T10:00:00" }],
      ["key เกิน", { expected_updated_at: "2026-12-20T10:00:00Z", status: "verified" }],
    ])("verify body %s → 400 invalid_data", async (_label, body) => {
      const ann = await seedComplete("ann")
      const res = await verify(ann.id, body)
      expect(res.status).toBe(400)
      expect(res.data.type).toBe("invalid_data")
      expect((await adminPayee(ann.id)).data.payee.verification.status).toBe("pending_review")
    })

    it("affiliate ไม่มีจริง → 404; ไม่มีแถว profile → 404; ไม่มี token admin → 401", async () => {
      const body = { expected_updated_at: new Date().toISOString() }
      expect((await verify("aff_does_not_exist", body)).status).toBe(404)
      expect((await reject("aff_does_not_exist", { ...body, reason: "x" })).status).toBe(404)

      const bob = await service().createAffiliates({ email: "bob@example.com", name: "bob", code: "bob", status: "active" })
      expect((await verify(bob.id, body)).status).toBe(404)
      expect((await reject(bob.id, { ...body, reason: "x" })).status).toBe(404)

      expect((await verify(bob.id, body, {})).status).toBe(401)
    })

    it("compensation: step หลังเขียนผลการตรวจล้ม → สถานะ/เวลาตรวจกลับเป็นค่าเดิม", async () => {
      const ann = await seedComplete("ann")
      const before = (await adminPayee(ann.id)).data

      const { errors } = await verifyThenFailWorkflow(getContainer()).run({
        input: {
          affiliate_id: ann.id,
          expected_updated_at: new Date(before.updated_at),
          decision: { status: "verified", actor_id: admin.userId },
        },
        throwOnError: false,
      })
      expect(errors.map((e) => String((e.error as Error)?.message))).toEqual(
        expect.arrayContaining([expect.stringContaining("kyc-7b1 forced failure")])
      )

      const after = (await adminPayee(ann.id)).data
      expect(after.payee.verification).toEqual(before.payee.verification)
      expect(after.missing).toEqual(["verification"])
    })

    it("helper integration (AC-421/AC-431) verify ผ่าน route นี้: verified_by = admin user ไม่ใช่ค่าที่ตั้งใน DB", async () => {
      const cid = await service().createAffiliates({ email: "cid@example.com", name: "cid", code: "cid", status: "active" })

      await createVerifiedPayeeProfile(getContainer(), api, cid.id)

      const res = await adminPayee(cid.id)
      expect(res.data.missing).toEqual([])
      expect(res.data.payee.verification.verified_by).toMatch(/^user_/)
      expect(res.data.payee.verification.verified_by).not.toBe("user_kyc_helper")
    })
  },
})
