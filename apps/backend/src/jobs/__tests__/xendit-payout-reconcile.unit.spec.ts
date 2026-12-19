import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { reconcileXenditPayouts } from "../xendit-payout-reconcile"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import { XENDIT_PAYOUT_MODULE } from "../../modules/xendit-payout"
import { applyXenditPayoutStatusWorkflow } from "../../workflows/affiliate/apply-xendit-payout-status"

const run = jest.fn()
jest.mock("../../workflows/affiliate/apply-xendit-payout-status", () => ({
  applyXenditPayoutStatusWorkflow: jest.fn(() => ({ run })),
  alertXenditPayout: jest.fn(),
}))
jest.mock("../../workflows/affiliate/resend-xendit-payout", () => ({
  resendXenditPayoutWorkflow: jest.fn(() => ({ run })),
}))

// XP-N8 (spec 12 กฎ 29a, AC-400): job ตั้ง reconcile_checked_at ก่อนเรียก workflow ของรายการ — เขียนล้ม → log แล้วข้ามรายการนั้น
describe("AC-400 xendit-payout-reconcile: เขียน reconcile_checked_at ล้ม", () => {
  const payout = (id: string) => ({
    id,
    affiliate_id: "aff_1",
    status: "processing",
    xendit_payout_id: `po-${id}`,
    xendit_status: "ACCEPTED",
    resend_stopped_at: null,
  })
  const service = {
    listAffiliatePayouts: jest.fn(),
    updateAffiliatePayouts: jest.fn(),
  }
  const logger = { error: jest.fn(), warn: jest.fn(), info: jest.fn() }
  const container = {
    hasRegistration: (key: string) => key === XENDIT_PAYOUT_MODULE,
    resolve: (key: string) =>
      ({ [ContainerRegistrationKeys.LOGGER]: logger, [AFFILIATE_MODULE]: service })[key],
  } as unknown as MedusaContainer

  beforeEach(() => {
    jest.clearAllMocks()
    // stale = [A, B]; stuck = []
    service.listAffiliatePayouts.mockImplementation(async (filters: Record<string, unknown>) =>
      "updated_at" in filters ? [payout("affpay_A"), payout("affpay_B")] : []
    )
    service.updateAffiliatePayouts.mockImplementation(async (data: { id: string }) => {
      if (data.id === "affpay_A") {
        throw new Error("db down")
      }
      return data
    })
  })

  it("log xendit_payout_reconcile_mark_failed + ไม่เรียก workflow ของรายการนั้น แต่รายการถัดไปยังทำ", async () => {
    const now = new Date("2026-12-19T10:00:00Z")
    await reconcileXenditPayouts(container, now)

    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("xendit_payout_reconcile_mark_failed payout=affpay_A"))
    // เขียนเฉพาะ id + reconcile_checked_at (ห้ามเขียนทั้ง object — lost update)
    for (const [data] of service.updateAffiliatePayouts.mock.calls) {
      expect(Object.keys(data).sort()).toEqual(["id", "reconcile_checked_at"])
      expect(data.reconcile_checked_at).toEqual(now)
    }
    expect(applyXenditPayoutStatusWorkflow).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledWith({ input: { payout_id: "affpay_B", xendit_payout_id: "po-affpay_B" } })
  })
})

// XP-N11 (spec 12 กฎ 29, AC-409 (2)): ตรึง order/take ของทั้งสอง query — stale ไม่ให้หัวคิวค้าง, stuck keyset (approved_at, id)
describe("AC-409 xendit-payout-reconcile: order และ take ของ query", () => {
  const service = {
    listAffiliatePayouts: jest.fn(async () => []),
    updateAffiliatePayouts: jest.fn(),
  }
  const logger = { error: jest.fn(), warn: jest.fn(), info: jest.fn() }
  const container = {
    hasRegistration: (key: string) => key === XENDIT_PAYOUT_MODULE,
    resolve: (key: string) =>
      ({ [ContainerRegistrationKeys.LOGGER]: logger, [AFFILIATE_MODULE]: service })[key],
  } as unknown as MedusaContainer
  const now = new Date("2026-12-19T10:00:00Z")

  const callsOf = (kind: "stale" | "stuck") =>
    (service.listAffiliatePayouts.mock.calls as unknown as [Record<string, unknown>, Record<string, unknown>][]).filter(
      ([filters]) => ("updated_at" in filters) === (kind === "stale")
    )

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it.each([
    ["ค่าเริ่มต้น (take 100)", undefined, 100],
    ["{ batch: 2 } (take 2)", { batch: 2 }, 2],
  ])("%s → stale เรียง reconcile_checked_at NULLS FIRST + id, stuck เรียง approved_at + id, take ตาม batch", async (_label, options, take) => {
    await reconcileXenditPayouts(container, now, options)

    const stale = callsOf("stale")
    expect(stale).toHaveLength(1)
    expect(stale[0][1].order).toEqual({ reconcile_checked_at: "ASC NULLS FIRST", id: "ASC" })
    expect(stale[0][1].take).toBe(take)

    const stuck = callsOf("stuck")
    expect(stuck).toHaveLength(1)
    expect(stuck[0][1].order).toEqual({ approved_at: "ASC", id: "ASC" })
    expect(stuck[0][1].take).toBe(take)
  })
})
