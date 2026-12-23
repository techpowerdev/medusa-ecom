import * as membershipPayment from "../membership-payment"

// GB-28 กฎข้อ 53 (c), AC-71 (c): ชื่อ workflow กับชื่อ step ใน membership-payment.ts ต้องไม่ซ้ำกัน
// (ชื่อซ้ำทำให้ log/execution ของ workflow engine แยก workflow กับ step ไม่ออก)
describe("membership-payment workflow/step names", () => {
  const exported = Object.values(membershipPayment) as any[]
  const workflowNames = exported.filter((v) => typeof v?.getName === "function").map((v) => v.getName() as string)
  const stepNames = exported.filter((v) => typeof v?.__step__ === "string").map((v) => v.__step__ as string)

  it("finds the check workflow and its step", () => {
    expect(workflowNames).toContain(membershipPayment.checkGroupBuyMembershipPaymentWorkflow.getName())
    expect(stepNames).toContain((membershipPayment.checkMembershipPaymentStep as any).__step__)
  })

  it("no workflow shares its name with a step", () => {
    expect(workflowNames.filter((name) => stepNames.includes(name))).toEqual([])
  })
})

// GB-32 กฎข้อ 58 (c), AC-75 (c): query.graph ของ deleteMemberPaymentSessionsStep อยู่ใน best-effort เดียวกับการลบ session
// ล้ม → warn GROUP_BUY_SESSION_CANCEL_FAILED แล้วไปต่อ (workflow ไม่ล้ม → membership/order ที่ยกเลิกแล้วไม่ถูก compensate)
describe("deleteMemberPaymentSessionsStep — best-effort query", () => {
  it("query.graph throws → warns GROUP_BUY_SESSION_CANCEL_FAILED and the workflow succeeds", async () => {
    const { createWorkflow, WorkflowResponse } = jest.requireActual("@medusajs/framework/workflows-sdk")
    const { ContainerRegistrationKeys, createMedusaContainer } = jest.requireActual("@medusajs/framework/utils")
    const { asValue } = jest.requireActual("@medusajs/framework/awilix")
    const logger = { warn: jest.fn(), error: jest.fn(), info: jest.fn(), debug: jest.fn() }
    const container = createMedusaContainer()
    container.register({
      [ContainerRegistrationKeys.LOGGER]: asValue(logger),
      [ContainerRegistrationKeys.QUERY]: asValue({ graph: jest.fn().mockRejectedValue(new Error("db down")) }),
    })
    const workflow = createWorkflow("gb32-test-delete-member-payment-sessions", function (input: { id: string; order_id: string }[]) {
      membershipPayment.deleteMemberPaymentSessionsStep(input)
      return new WorkflowResponse(input)
    })

    const { errors } = await workflow(container).run({
      input: [{ id: "gbmem_1", order_id: "order_1" }],
      throwOnError: false,
    })

    expect(errors).toEqual([])
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`^${membershipPayment.GROUP_BUY_SESSION_CANCEL_FAILED} .*order_1.*db down`))
    )
  })
})

// PAY-N7b (spec 06 กฎข้อ 46, AC-558 — ADR-015 ภาคผนวก 4): checkMembershipPaymentStep ยกเลิก PI ก่อนตัดสิน `unpaid`
describe("checkMembershipPaymentStep — cancel before unpaid", () => {
  const { createWorkflow, WorkflowResponse } = jest.requireActual("@medusajs/framework/workflows-sdk")
  const { ContainerRegistrationKeys, MedusaError, Modules, createMedusaContainer } = jest.requireActual("@medusajs/framework/utils")
  const { asValue } = jest.requireActual("@medusajs/framework/awilix")
  const MINUTE = 60_000
  const notAllowed = () => new MedusaError(MedusaError.Types.NOT_ALLOWED, "not allowed")
  const workflow = createWorkflow("pay-n7b-test-check-membership-payment", function (input: { membership_id: string }) {
    return new WorkflowResponse(membershipPayment.checkMembershipPaymentStep(input))
  })

  type Step = { status?: string; payment?: string; pending?: boolean; error?: string }
  // ผลของ authorize ต่อครั้ง (ครั้งแรก = ตรวจรอบแรก, ครั้งที่สอง = ตรวจซ้ำหลังยกเลิกล้ม)
  async function run(steps: Step[], { cancelFails = false, deadlineMinutesAgo = 1 } = {}) {
    let i = 0
    let current: Step = {}
    const payment = {
      authorizePaymentSession: jest.fn(async () => {
        current = steps[Math.min(i++, steps.length - 1)]
        if (current.payment) {
          return { id: current.payment }
        }
        if (current.pending) {
          return null
        }
        if (current.error) {
          throw new Error(current.error)
        }
        throw notAllowed()
      }),
      retrievePaymentSession: jest.fn(async () => ({ status: "pending", data: { id: "pi_1", status: current.status } })),
      paymentProviderService_: {
        cancelPayment: jest.fn(async () => {
          if (cancelFails) {
            throw new Error("An error occurred in cancelPayment")
          }
          return {}
        }),
      },
    }
    const logger = { warn: jest.fn(), error: jest.fn(), info: jest.fn(), debug: jest.fn() }
    const container = createMedusaContainer()
    container.register({
      [ContainerRegistrationKeys.LOGGER]: asValue(logger),
      [ContainerRegistrationKeys.QUERY]: asValue({
        graph: jest.fn().mockResolvedValue({
          data: [
            {
              id: "gbmem_1",
              status: "awaiting_payment",
              order_id: "order_1",
              group: { pay_deadline_at: new Date(Date.now() - deadlineMinutesAgo * MINUTE).toISOString() },
              order: {
                payment_collections: [
                  {
                    payment_sessions: [
                      { id: "payses_1", provider_id: "pp_stripe-promptpay_stripe", data: { id: "pi_1" }, payment: null },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      }),
      [Modules.PAYMENT]: asValue(payment),
    })
    const { result } = await workflow(container).run({ input: { membership_id: "gbmem_1" } })
    return { result, cancel: payment.paymentProviderService_.cancelPayment, authorize: payment.authorizePaymentSession }
  }

  it("decision is not unpaid → the canceller is not called", async () => {
    for (const steps of [[{ payment: "pay_1" }], [{ pending: true }], [{ status: "processing" }], [{ error: "down" }]]) {
      const { result, cancel } = await run(steps)
      expect(result.decision).not.toEqual("unpaid")
      expect(cancel).not.toHaveBeenCalled()
    }
  })

  it("unpaid + an open PI → cancelled once with the session data (no idempotency key), decision unpaid", async () => {
    const { result, cancel } = await run([{ status: "requires_action" }])
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(cancel).toHaveBeenCalledWith("pp_stripe-promptpay_stripe", { data: { id: "pi_1" } })
    expect(result.decision).toEqual("unpaid")
  })

  it("unpaid + canceled → not cancelled, decision unpaid", async () => {
    const { result, cancel } = await run([{ status: "canceled" }])
    expect(cancel).not.toHaveBeenCalled()
    expect(result.decision).toEqual("unpaid")
  })

  it("unpaid + an unknown or missing status → error → retry (not cancelled)", async () => {
    for (const status of ["requires_capture_unknown", undefined]) {
      const { result, cancel } = await run([{ status }])
      expect(cancel).not.toHaveBeenCalled()
      expect(result.sessions[0].outcome).toEqual("error")
      expect(result.decision).toEqual("retry")
    }
  })

  it("cancel fails + re-check finds a payment → paid with payment_id", async () => {
    const { result, cancel, authorize } = await run([{ status: "requires_action" }, { payment: "pay_1" }], { cancelFails: true })
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(authorize).toHaveBeenCalledTimes(2)
    expect(result.decision).toEqual("paid")
    expect(result.payment_id).toEqual("pay_1")
  })

  it("cancel fails + re-check processing → retry", async () => {
    const { result } = await run([{ status: "requires_action" }, { status: "processing" }], { cancelFails: true })
    expect(result.decision).toEqual("retry")
  })

  it("cancel fails + re-check still open → retry with the cancel error; past the cap → give_up", async () => {
    const open = [{ status: "requires_action" }, { status: "requires_action" }]
    const { result } = await run(open, { cancelFails: true })
    expect(result.decision).toEqual("retry")
    expect(result.sessions[0]).toEqual(expect.objectContaining({ outcome: "error", error: "An error occurred in cancelPayment" }))
    const late = await run(open, { cancelFails: true, deadlineMinutesAgo: 16 })
    expect(late.result.decision).toEqual("give_up")
  })
})
