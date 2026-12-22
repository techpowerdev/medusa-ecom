import { randomBytes } from "node:crypto"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createAdminUser } from "../helpers/admin"
import {
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createStockLocationsWorkflow,
} from "@medusajs/medusa/core-flows"
import { EVOUCHER_MODULE } from "../../src/modules/evoucher"
import EvoucherModuleService from "../../src/modules/evoucher/service"
import { EVOUCHER_CODE_NOT_AVAILABLE } from "../../src/modules/evoucher/errors"
import evoucherDailyJob, { config as jobConfig } from "../../src/jobs/evoucher-daily"
import { expiryCutoff } from "../../src/modules/evoucher/utils/expiry"
import { voidExpiringEvoucherCodesWorkflow } from "../../src/workflows/evoucher/void-evoucher-codes"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

// ต้องตั้งก่อน runner โหลด medusa-config (module evoucher อ่าน key จาก env)
process.env.EVOUCHER_ENCRYPTION_KEY = randomBytes(32).toString("hex")

const ADMIN_EMAIL = "admin@example.com"
// owner ตัดสิน Q-A: อีเมลแจ้ง admin ส่งหา mailbox เดียวจาก env (ไม่ใช่ admin user ทุกคน)
const OPS_EMAIL = "evoucher-ops@example.com"
const DAY = 24 * 60 * 60 * 1000
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString()

const csvForm = (content: string) => {
  const form = new FormData()
  form.append("file", new Blob([content], { type: "text/csv" }), "codes.csv")
  return form
}

// EV-5: void code (admin) + job รายวัน expiry/low-stock (AC-5, AC-9, AC-10)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let headers: Record<string, string>
    let service: EvoucherModuleService
    let partnerId: string

    // product + variant (manage_inventory) + inventory level 0 ที่ stock location เดียว
    const createVoucherVariant = async (title: string) => {
      const container = getContainer()
      const { result: products } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title,
              options: [{ title: "Value", values: ["500"] }],
              variants: [{ title: "500 THB", options: { Value: "500" }, manage_inventory: true }],
            },
          ],
        },
      })
      const variantId = products[0].variants[0].id
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "product_variant",
        fields: ["inventory_items.inventory_item_id"],
        filters: { id: variantId },
      })
      const inventoryItemId = data[0].inventory_items![0]!.inventory_item_id
      const { result: locations } = await createStockLocationsWorkflow(container).run({
        input: { locations: [{ name: `Digital ${title}` }] },
      })
      await createInventoryLevelsWorkflow(container).run({
        input: {
          inventory_levels: [
            { inventory_item_id: inventoryItemId, location_id: locations[0].id, stocked_quantity: 0 },
          ],
        },
      })
      return { variantId, inventoryItemId }
    }

    const stockedQuantity = async (inventoryItemId: string) => {
      const inventory = getContainer().resolve(Modules.INVENTORY)
      const levels = await inventory.listInventoryLevels({ inventory_item_id: inventoryItemId })
      return levels.reduce((sum, l) => sum + Number(l.stocked_quantity), 0)
    }

    const createPool = async (name: string, extra: Record<string, unknown> = {}) => {
      const { variantId, inventoryItemId } = await createVoucherVariant(name)
      const res = await api.post(
        "/admin/evoucher/pools",
        { partner_id: partnerId, variant_id: variantId, name, how_to_use: "แสดง code ที่แคชเชียร์", ...extra },
        { headers }
      )
      return { poolId: res.data.pool.id as string, inventoryItemId }
    }

    const importCsv = async (poolId: string, content: string) => {
      const res = await api.post(`/admin/evoucher/pools/${poolId}/import`, csvForm(content), { headers })
      return res.data
    }

    const codesOf = (poolId: string) =>
      service.listEvoucherCodes({ pool_id: poolId }, { order: { created_at: "ASC" } })

    const listEmails = (template: string) =>
      getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ template, channel: "email" })

    beforeEach(async () => {
      const container = getContainer()
      service = container.resolve(EVOUCHER_MODULE)

      headers = (await createAdminUser(container, ADMIN_EMAIL)).headers

      const partner = await api.post("/admin/evoucher/partners", { name: "Lotus" }, { headers })
      partnerId = partner.data.partner.id
    })

    describe("POST /admin/evoucher/codes/:id/void (AC-10)", () => {
      it("requires an authenticated admin", async () => {
        const res = await api
          .post("/admin/evoucher/codes/evcode_x/void", { reason: "x" })
          .catch((e) => e.response)
        expect(res.status).toBe(401)
      })

      it("voids an available code with the reason and decrements variant inventory by 1", async () => {
        const { poolId, inventoryItemId } = await createPool("Lotus 500")
        await importCsv(poolId, "V-0001\nV-0002\n")
        expect(await stockedQuantity(inventoryItemId)).toBe(2)
        const [code] = await codesOf(poolId)

        const res = await api.post(
          `/admin/evoucher/codes/${code.id}/void`,
          { reason: "partner recalled" },
          { headers }
        )

        expect(res.status).toBe(200)
        expect(res.data.code).toMatchObject({
          id: code.id,
          status: "void",
          void_reason: "partner recalled",
        })
        expect(JSON.stringify(res.data)).not.toContain("v1:")
        const row = await service.retrieveEvoucherCode(code.id)
        expect(row).toMatchObject({ status: "void", void_reason: "partner recalled" })
        expect(await stockedQuantity(inventoryItemId)).toBe(1)
      })

      it.each([
        ["missing", {}],
        ["empty", { reason: "" }],
        ["blank", { reason: "   " }],
      ])("rejects a %s reason with 400 and leaves the code untouched", async (_label, body) => {
        const { poolId, inventoryItemId } = await createPool("Lotus 500")
        await importCsv(poolId, "V-0001\n")
        const [code] = await codesOf(poolId)

        const res = await api
          .post(`/admin/evoucher/codes/${code.id}/void`, body, { headers })
          .catch((e) => e.response)

        expect(res.status).toBe(400)
        const row = await service.retrieveEvoucherCode(code.id)
        expect(row).toMatchObject({ status: "available", void_reason: null })
        expect(await stockedQuantity(inventoryItemId)).toBe(1)
      })

      it.each(["allocated", "delivered", "void"] as const)(
        "returns 409 for a %s code and changes nothing",
        async (status) => {
          const { poolId, inventoryItemId } = await createPool("Lotus 500")
          await importCsv(poolId, "V-0001\n")
          const [code] = await codesOf(poolId)
          await service.updateEvoucherCodes({ id: code.id, status })

          const res = await api
            .post(`/admin/evoucher/codes/${code.id}/void`, { reason: "partner recalled" }, { headers })
            .catch((e) => e.response)

          expect(res.status).toBe(409)
          // PROMO-2 (spec 03 กฎข้อ 13, spec 02 กฎข้อ 10): 409 ผ่าน errorHandler กลาง พร้อม code ของเรา
          expect(res.data).toEqual({
            type: "conflict",
            code: EVOUCHER_CODE_NOT_AVAILABLE,
            message: expect.stringMatching(/available/),
          })
          const row = await service.retrieveEvoucherCode(code.id)
          expect(row).toMatchObject({ status, void_reason: null })
          expect(await stockedQuantity(inventoryItemId)).toBe(1)
        }
      )

      it("returns 404 for an unknown code", async () => {
        const res = await api
          .post("/admin/evoucher/codes/evcode_missing/void", { reason: "x" }, { headers })
          .catch((e) => e.response)
        expect(res.status).toBe(404)
      })

      it("restores the code to available when the inventory adjustment fails (compensation)", async () => {
        const { poolId, inventoryItemId } = await createPool("Lotus 500")
        await importCsv(poolId, "V-0001\n")
        const [code] = await codesOf(poolId)
        const inventory = getContainer().resolve(Modules.INVENTORY)
        const spy = jest
          .spyOn(inventory, "adjustInventory")
          .mockRejectedValueOnce(new Error("inventory down"))
        try {
          const res = await api
            .post(`/admin/evoucher/codes/${code.id}/void`, { reason: "partner recalled" }, { headers })
            .catch((e) => e.response)
          expect(res.status).toBeGreaterThanOrEqual(400)
        } finally {
          spy.mockRestore()
        }
        const row = await service.retrieveEvoucherCode(code.id)
        expect(row).toMatchObject({ status: "available", void_reason: null })
        expect(await stockedQuantity(inventoryItemId)).toBe(1)
      })
    })

    describe("daily job (AC-5, AC-9, AC-10)", () => {
      beforeEach(() => {
        process.env.EVOUCHER_ADMIN_EMAIL = OPS_EMAIL
      })

      afterEach(() => {
        delete process.env.EVOUCHER_ADMIN_EMAIL
      })

      it("sends admin alerts only to EVOUCHER_ADMIN_EMAIL, not to every admin user", async () => {
        const { poolId } = await createPool("Lotus 500", { low_stock_threshold: 5 })
        await importCsv(poolId, `code,pin,expires_at\nSOON-1,,${inDays(1)}\n`)

        await evoucherDailyJob(getContainer())

        const emails = [
          ...(await listEmails("evoucher-expiry-summary")),
          ...(await listEmails("evoucher-low-stock")),
        ]
        expect(emails).toHaveLength(2)
        expect(emails.map((e) => e.to)).toEqual([OPS_EMAIL, OPS_EMAIL])
      })

      // EV-20 (กฎข้อ 36c — session หลักตัดสิน 2026-11-21): job ใช้นิยาม low stock เดียวกับ route — pool ที่ไม่มี code เลยไม่ถูกแจ้ง
      it("does not send a low-stock alert for a pool without any codes", async () => {
        const empty = await createPool("Empty 500", { low_stock_threshold: 5 })
        const low = await createPool("Low 500", { low_stock_threshold: 5 })
        await importCsv(low.poolId, "LOW-1\n")

        await evoucherDailyJob(getContainer())

        const alerts = await listEmails("evoucher-low-stock")
        expect(alerts.map((e) => e.resource_id)).toEqual([low.poolId])
        expect(alerts.map((e) => e.resource_id)).not.toContain(empty.poolId)
      })

      it("logs a warning and skips admin emails when EVOUCHER_ADMIN_EMAIL is not set (job still voids)", async () => {
        delete process.env.EVOUCHER_ADMIN_EMAIL
        const { poolId, inventoryItemId } = await createPool("Lotus 500", { low_stock_threshold: 5 })
        await importCsv(poolId, `code,pin,expires_at\nSOON-1,,${inDays(1)}\n`)
        const logger = getContainer().resolve(ContainerRegistrationKeys.LOGGER)
        const warn = jest.spyOn(logger, "warn")
        try {
          await expect(evoucherDailyJob(getContainer())).resolves.toBeUndefined()
          expect(warn).toHaveBeenCalledWith(expect.stringContaining("EVOUCHER_ADMIN_EMAIL"))
        } finally {
          warn.mockRestore()
        }

        expect((await codesOf(poolId))[0]).toMatchObject({ status: "void", void_reason: "expiring" })
        expect(await stockedQuantity(inventoryItemId)).toBe(0)
        expect(await listEmails("evoucher-expiry-summary")).toHaveLength(0)
        expect(await listEmails("evoucher-low-stock")).toHaveLength(0)
      })

      it("is scheduled once a day", () => {
        expect(jobConfig.name).toBe("evoucher-daily")
        expect(jobConfig.schedule.split(" ")).toHaveLength(5)
        expect(jobConfig.schedule).toMatch(/^\d+ \d+ \* \* \*$/)
      })

      it("AC-5 voids available codes expiring within 7 days with reason 'expiring' and decrements inventory", async () => {
        const { poolId, inventoryItemId } = await createPool("Lotus 500", { low_stock_threshold: 0 })
        await importCsv(
          poolId,
          [
            "code,pin,expires_at",
            `SOON-1,,${inDays(3)}`,
            `SOON-2,,${inDays(6.9)}`,
            `PAST-1,,${inDays(-1)}`,
            `LATER-1,,${inDays(30)}`,
            `NOEXP-1,,`,
          ].join("\n")
        )
        const byCode = async () => {
          const rows = await codesOf(poolId)
          const entries = await Promise.all(
            rows.map(async (r) => [await service.decryptSecret(r.code), [r.status, r.void_reason]] as const)
          )
          return Object.fromEntries(entries)
        }
        // code ที่ไม่ใช่ available ห้ามถูกแตะแม้ใกล้หมดอายุ
        const rowsBefore = await codesOf(poolId)
        const decrypted = await Promise.all(rowsBefore.map((r) => service.decryptSecret(r.code)))
        const allocatedId = rowsBefore[decrypted.indexOf("SOON-1")].id
        await service.updateEvoucherCodes({ id: allocatedId, status: "allocated" })
        expect(await stockedQuantity(inventoryItemId)).toBe(5)

        await evoucherDailyJob(getContainer())

        expect(await byCode()).toEqual({
          "SOON-1": ["allocated", null],
          "SOON-2": ["void", "expiring"],
          "PAST-1": ["void", "expiring"],
          "LATER-1": ["available", null],
          "NOEXP-1": ["available", null],
        })
        expect(await stockedQuantity(inventoryItemId)).toBe(3)

        // รันซ้ำวันเดียวกัน → ไม่ void/ลด inventory ซ้ำ
        await evoucherDailyJob(getContainer())
        expect(await stockedQuantity(inventoryItemId)).toBe(3)

        const summaries = await listEmails("evoucher-expiry-summary")
        expect(summaries).toHaveLength(1)
        expect(summaries[0]).toMatchObject({
          to: OPS_EMAIL,
          status: "success",
          data: expect.objectContaining({
            total_voided: 2,
            pools: [expect.objectContaining({ id: poolId, name: "Lotus 500", voided: 2 })],
          }),
        })
      })

      it("sends no expiry summary when nothing was voided", async () => {
        const { poolId } = await createPool("Lotus 500", { low_stock_threshold: 0 })
        await importCsv(poolId, `code,pin,expires_at\nLATER-1,,${inDays(30)}\n`)

        await evoucherDailyJob(getContainer())

        expect(await listEmails("evoucher-expiry-summary")).toHaveLength(0)
      })

      it("keeps other pools going when one pool fails", async () => {
        const broken = await createPool("Broken pool", { low_stock_threshold: 0 })
        const healthy = await createPool("Healthy pool", { low_stock_threshold: 0 })
        await importCsv(broken.poolId, `code,pin,expires_at\nB-1,,${inDays(1)}\n`)
        await importCsv(healthy.poolId, `code,pin,expires_at\nH-1,,${inDays(1)}\n`)
        const inventory = getContainer().resolve(Modules.INVENTORY)
        const original = inventory.adjustInventory.bind(inventory)
        const spy = jest
          .spyOn(inventory, "adjustInventory")
          .mockImplementation((async (...args: Parameters<typeof original>) => {
            const [first] = args as unknown as [unknown]
            if (JSON.stringify(first).includes(broken.inventoryItemId)) {
              throw new Error("inventory down")
            }
            return original(...args)
          }) as typeof original)
        try {
          await evoucherDailyJob(getContainer())
        } finally {
          spy.mockRestore()
        }

        expect((await codesOf(broken.poolId))[0]).toMatchObject({ status: "available", void_reason: null })
        expect(await stockedQuantity(broken.inventoryItemId)).toBe(1)
        expect((await codesOf(healthy.poolId))[0]).toMatchObject({ status: "void", void_reason: "expiring" })
        expect(await stockedQuantity(healthy.inventoryItemId)).toBe(0)
      })

      // EV-12 (กฎข้อ 12b, owner Q6): เว้น code ใกล้หมดอายุไว้เท่าที่ order ที่จองแล้วต้องใช้
      it("AC-30 keeps near-expiry codes for reserved orders (farthest first) and reports kept/shortfall per pool", async () => {
        const inventory = getContainer().resolve(Modules.INVENTORY)
        // order ที่จองแล้วแต่ยังไม่ capture — ตั้ง reserved ผ่าน Inventory module (allow_backorder: S จองเกิน stock)
        const reserve = async (inventoryItemId: string, quantity: number) => {
          const [level] = await inventory.listInventoryLevels({ inventory_item_id: inventoryItemId })
          await inventory.createReservationItems({
            inventory_item_id: inventoryItemId,
            location_id: level.location_id,
            quantity,
            allow_backorder: true,
          })
        }
        const statusByCode = async (poolId: string) => {
          const rows = await codesOf(poolId)
          const entries = await Promise.all(
            rows.map(async (r) => [await service.decryptSecret(r.code), r.status] as const)
          )
          return Object.fromEntries(entries)
        }
        const csv = (rows: [string, number][]) =>
          ["code,pin,expires_at", ...rows.map(([code, days]) => `${code},,${inDays(days)}`)].join("\n")

        const P = await createPool("P", { low_stock_threshold: 0 })
        await importCsv(P.poolId, csv([["P-2", 2], ["P-4", 4], ["P-5", 5]]))
        await reserve(P.inventoryItemId, 2)
        const Q = await createPool("Q", { low_stock_threshold: 0 })
        await importCsv(Q.poolId, csv([["Q-1", 1], ["Q-3", 3]]))
        const R = await createPool("R", { low_stock_threshold: 0 })
        await importCsv(R.poolId, csv([["R-LONG", 30], ["R-1", 1], ["R-3", 3]]))
        await reserve(R.inventoryItemId, 1)
        const S = await createPool("S", { low_stock_threshold: 0 })
        await importCsv(S.poolId, csv([["S-3", 3]]))
        await reserve(S.inventoryItemId, 3)
        const T = await createPool("T", { low_stock_threshold: 0 })
        await importCsv(T.poolId, csv([["T-PAST", -1]]))
        await reserve(T.inventoryItemId, 1)

        await evoucherDailyJob(getContainer())

        // (a) P: เว้น 4 และ 5 วัน, void 2 วัน
        expect(await statusByCode(P.poolId)).toEqual({ "P-2": "void", "P-4": "available", "P-5": "available" })
        expect((await codesOf(P.poolId)).find((c) => c.status === "void")).toMatchObject({ void_reason: "expiring" })
        expect(await stockedQuantity(P.inventoryItemId)).toBe(2)
        // (b) Q: reserved=0 → void ทั้งหมด
        expect(await statusByCode(Q.poolId)).toEqual({ "Q-1": "void", "Q-3": "void" })
        expect(await stockedQuantity(Q.inventoryItemId)).toBe(0)
        // (c) R: long=1 ครอบ reserved=1
        expect(await statusByCode(R.poolId)).toEqual({ "R-LONG": "available", "R-1": "void", "R-3": "void" })
        expect(await stockedQuantity(R.inventoryItemId)).toBe(1)
        // (d) S: keep=min(1, 3)
        expect(await statusByCode(S.poolId)).toEqual({ "S-3": "available" })
        expect(await stockedQuantity(S.inventoryItemId)).toBe(1)
        // (f) T: code ที่หมดอายุแล้วไม่ถูกเว้น
        expect(await statusByCode(T.poolId)).toEqual({ "T-PAST": "void" })

        // (e) อีเมลสรุป 1 ฉบับ — assert จาก notification.data
        const summaries = await listEmails("evoucher-expiry-summary")
        expect(summaries).toHaveLength(1)
        expect(summaries[0].to).toBe(OPS_EMAIL)
        const pools = Object.fromEntries(
          (summaries[0].data!.pools as { name: string }[]).map((p) => [p.name, p])
        )
        const [p4] = (await codesOf(P.poolId)).filter((c) => c.status === "available").sort(
          (a, b) => new Date(a.expires_at!).getTime() - new Date(b.expires_at!).getTime()
        )
        expect(pools.P).toMatchObject({
          voided: 1,
          kept: 2,
          kept_earliest_expires_at: new Date(p4.expires_at!).toISOString(),
          shortfall: 0,
        })
        expect(pools.Q).toMatchObject({ voided: 2, kept: 0, kept_earliest_expires_at: null, shortfall: 0 })
        expect(pools.R).toMatchObject({ voided: 2, kept: 0, kept_earliest_expires_at: null, shortfall: 0 })
        expect(pools.S).toMatchObject({ voided: 0, kept: 1, shortfall: 2 })
        expect(summaries[0].data).toMatchObject({ total_voided: 6 })
      })

      // EV-N1 (AC-38, กฎข้อ 12b a): `long` = expires_at >= now + 7 วัน (ขอบรวม), `near` = < now + 7 วัน
      // ควบคุมเวลา: รัน workflow ของ job ด้วย now/expires_before ที่ตั้งเอง (job ส่งค่าเดียวกันจาก new Date())
      it("AC-38 counts a code expiring exactly at now + 7 days as long and one 1ms earlier as near, in one query per pool", async () => {
        const { poolId, inventoryItemId } = await createPool("Edge pool", { low_stock_threshold: 0 })
        const now = new Date(Date.now() + 60 * 1000)
        const cutoff = expiryCutoff(now)
        await importCsv(
          poolId,
          [
            "code,pin,expires_at",
            `AT-CUTOFF,,${cutoff.toISOString()}`,
            `BEFORE-CUTOFF,,${new Date(cutoff.getTime() - 1).toISOString()}`,
          ].join("\n")
        )
        // reserved = 1 → keep = max(0, 1 − long): ถ้า AT-CUTOFF นับเป็น long จะไม่เว้น BEFORE-CUTOFF
        const inventory = getContainer().resolve(Modules.INVENTORY)
        const [level] = await inventory.listInventoryLevels({ inventory_item_id: inventoryItemId })
        await inventory.createReservationItems({
          inventory_item_id: inventoryItemId,
          location_id: level.location_id,
          quantity: 1,
        })
        const candidates = jest.spyOn(service, "listExpiryCandidates")
        const list = jest.spyOn(service, "listEvoucherCodes")
        const count = jest.spyOn(service, "countCodesByStatus")
        try {
          const { result } = await voidExpiringEvoucherCodesWorkflow(getContainer()).run({
            input: { pool_id: poolId, now: now.toISOString(), expires_before: cutoff.toISOString() },
          })
          expect(result).toMatchObject({ voided: 1, kept: 0, shortfall: 0 })
          expect(candidates).toHaveBeenCalledTimes(1)
          expect(list).not.toHaveBeenCalled()
          expect(count).not.toHaveBeenCalled()
        } finally {
          candidates.mockRestore()
          list.mockRestore()
          count.mockRestore()
        }

        const rows = await codesOf(poolId)
        const status = Object.fromEntries(
          await Promise.all(rows.map(async (r) => [await service.decryptSecret(r.code), r.status] as const))
        )
        expect(status).toEqual({ "AT-CUTOFF": "available", "BEFORE-CUTOFF": "void" })
        expect(await stockedQuantity(inventoryItemId)).toBe(1)
      })

      it("AC-9 sends one low-stock email per pool per day when available < threshold", async () => {
        const low = await createPool("Low pool", { low_stock_threshold: 5 })
        const ok = await createPool("OK pool", { low_stock_threshold: 2 })
        await importCsv(low.poolId, "L-1\nL-2\nL-3\nL-4\nL-5\n") // 5 → ไม่ต่ำกว่า 5
        await importCsv(ok.poolId, "K-1\nK-2\n")
        // void 1 → available 4 < 5
        const [first] = await codesOf(low.poolId)
        await api.post(`/admin/evoucher/codes/${first.id}/void`, { reason: "partner recalled" }, { headers })

        await evoucherDailyJob(getContainer())
        await evoucherDailyJob(getContainer())

        const alerts = await listEmails("evoucher-low-stock")
        expect(alerts).toHaveLength(1)
        expect(alerts[0]).toMatchObject({
          to: OPS_EMAIL,
          status: "success",
          resource_id: low.poolId,
          resource_type: "evoucher_pool",
          data: expect.objectContaining({
            pool: expect.objectContaining({
              id: low.poolId,
              name: "Low pool",
              available: 4,
              low_stock_threshold: 5,
            }),
          }),
        })
      })
    })
  },
})
