// AC-375 (XP-2, spec 12 กฎ 11, 13): สัญญาของ Xendit จำลอง `tools/xendit-mock/server.mjs` — เริ่มเป็น process ลูกผ่าน helper เดียวกับ integration
import { createServer, type IncomingHttpHeaders, type Server } from "http"
import type { AddressInfo } from "net"
import {
  startXenditMock,
  XENDIT_TEST_ACCOUNTS,
  XENDIT_TEST_SECRET_KEY,
  XENDIT_TEST_WEBHOOK_TOKEN,
  type XenditMock,
} from "../../integration-tests/helpers/xendit"

jest.setTimeout(20_000)

const AUTH = `Basic ${Buffer.from(`${XENDIT_TEST_SECRET_KEY}:`).toString("base64")}`

const payoutBody = (referenceId: string, accountNumber = "1234567890", amount: unknown = 48550) => ({
  reference_id: referenceId,
  recipient: {
    type: "INDIVIDUAL",
    given_name: "Ann",
    surname: "Tester",
    relationship: "CUSTOMER",
    address: { country: "TH" },
    account_details: {
      currency: "THB",
      account_country: "TH",
      account_holder_name: "Ann Tester",
      account_number: accountNumber,
      routing_type_1: "SWIFT",
      routing_value_1: "KASITHBK",
    },
  },
  payout_details: { source_currency: "THB", destination_currency: "THB", destination_amount: amount },
  source_of_fund: "BUSINESS_REVENUE",
  purpose_code: "COMMISSION",
  description: "affiliate withdrawal",
})

type Json = Record<string, any>

describe("tools/xendit-mock (AC-375)", () => {
  let mock: XenditMock
  let hook: Server
  let hookUrl: string
  const received: { headers: IncomingHttpHeaders; body: Json }[] = []

  const create = async (key: string | undefined, body: unknown, headers: Record<string, string> = {}) => {
    const res = await fetch(`${mock.baseUrl}/v3/payouts`, {
      method: "POST",
      headers: {
        authorization: AUTH,
        "api-version": "2025-09-01",
        "content-type": "application/json",
        ...(key ? { "idempotency-key": key } : {}),
        ...headers,
      },
      body: JSON.stringify(body),
    })
    return { status: res.status, body: (await res.json()) as Json }
  }
  const get = async (path: string, auth = AUTH) => {
    const res = await fetch(`${mock.baseUrl}${path}`, { headers: { authorization: auth, "api-version": "2025-09-01" } })
    return { status: res.status, body: (await res.json()) as Json }
  }

  beforeAll(async () => {
    hook = createServer((req, res) => {
      let raw = ""
      req.setEncoding("utf8")
      req.on("data", (c) => (raw += c))
      req.on("end", () => {
        received.push({ headers: req.headers, body: JSON.parse(raw) })
        res.writeHead(200, { "content-type": "application/json" })
        res.end('{"received":true}')
      })
    })
    await new Promise<void>((resolve) => hook.listen(0, "127.0.0.1", resolve))
    hookUrl = `http://127.0.0.1:${(hook.address() as AddressInfo).port}/hooks/xendit/payout`
    mock = await startXenditMock()
  })

  afterAll(async () => {
    await mock?.stop()
    await new Promise((resolve) => hook?.close(resolve))
  })

  beforeEach(async () => {
    received.length = 0
    await mock.reset()
    await mock.configure({ webhook_url: hookUrl })
  })

  it("POST ซ้ำด้วย key + body เดิม → payout id เดิม และนับ create ต่อ key", async () => {
    const first = await create("affpay_1", payoutBody("affpay_1"))
    expect(first.status).toBe(200)
    expect(first.body).toMatchObject({
      status: "ACCEPTED",
      reference_id: "affpay_1",
      destination_currency: "THB",
      destination_amount: 48550,
    })
    expect(first.body.payout_id).toMatch(/^po-/)
    const second = await create("affpay_1", payoutBody("affpay_1"))
    expect(second.status).toBe(200)
    expect(second.body.payout_id).toBe(first.body.payout_id)
    expect(await mock.stats()).toMatchObject({ creates: { affpay_1: 2 }, total_creates: 2, payouts: 1 })
  })

  it("key เดิม body ต่าง → 409 DUPLICATE_ERROR และไม่สร้างรายการใหม่", async () => {
    await create("affpay_2", payoutBody("affpay_2"))
    const res = await create("affpay_2", payoutBody("affpay_2", "1234567890", 48551))
    expect(res.status).toBe(409)
    expect(res.body.error_code).toBe("DUPLICATE_ERROR")
    expect((await mock.stats()).payouts).toBe(1)
  })

  // title ใช้ชื่อ scenario ไม่ใช่เลขบัญชี (spec 12 กฎ 17 — เลขบัญชีไม่ลง test title/evidence)
  it.each([
    ["INVALID_DESTINATION", XENDIT_TEST_ACCOUNTS.INVALID_DESTINATION, "FAILED", "INVALID_DESTINATION"],
    ["REJECTED_BY_CHANNEL", XENDIT_TEST_ACCOUNTS.REJECTED_BY_CHANNEL, "FAILED", "REJECTED_BY_CHANNEL"],
    ["TEMPORARY_TRANSFER_ERROR", XENDIT_TEST_ACCOUNTS.TEMPORARY_TRANSFER_ERROR, "FAILED", "TEMPORARY_TRANSFER_ERROR"],
    ["บัญชีอื่น", "1234567890", "SUCCEEDED", undefined],
  ])("บัญชีทดสอบ %s → GET ได้ status/failure_code ตาม test mode", async (_scenario, account, status, failureCode) => {
    const created = await create(`k-${account}`, payoutBody(`ref-${account}`, account))
    expect(created.status).toBe(200)
    const res = await get(`/v3/payouts/${created.body.payout_id}`)
    expect(res.status).toBe(200)
    expect(res.body.status).toBe(status)
    expect(res.body.failure_code).toBe(failureCode)
    expect(res.body.reference_id).toBe(`ref-${account}`)
  })

  it("ยอดคงเหลือไม่พอ → GET ได้ FAILED/INSUFFICIENT_BALANCE; พอ → SUCCEEDED และหักยอด", async () => {
    await mock.configure({ balance: 50000 })
    const ok = await create("bal-1", payoutBody("bal-1", "1234567890", 30000))
    expect((await get(`/v3/payouts/${ok.body.payout_id}`)).body.status).toBe("SUCCEEDED")
    const short = await create("bal-2", payoutBody("bal-2", "1234567890", 30000))
    const res = await get(`/v3/payouts/${short.body.payout_id}`)
    expect(res.body).toMatchObject({ status: "FAILED", failure_code: "INSUFFICIENT_BALANCE" })
  })

  it("ขาด field บังคับ / จำนวนไม่ใช่จำนวนเต็ม → 400 API_VALIDATION_ERROR และไม่บันทึก", async () => {
    const missing = payoutBody("v-1") as Json
    delete missing.recipient.account_details.account_number
    const r1 = await create("v-1", missing)
    expect(r1.status).toBe(400)
    expect(r1.body.error_code).toBe("API_VALIDATION_ERROR")
    expect(JSON.stringify(r1.body)).not.toContain("Ann Tester")
    const r2 = await create("v-2", payoutBody("v-2", "1234567890", 485.5))
    expect(r2.status).toBe(400)
    expect(r2.body.error_code).toBe("API_VALIDATION_ERROR")
    const r3 = await create("v-3", payoutBody("v-3", "1234567890", "48550"))
    expect(r3.status).toBe(400)
    expect((await mock.stats()).payouts).toBe(0)
  })

  it("ไม่มี/ผิด Basic auth → 401 INVALID_API_KEY; api-version ผิด → 400", async () => {
    const bad = await create("a-1", payoutBody("a-1"), { authorization: "Basic eA==" })
    expect(bad.status).toBe(401)
    expect(bad.body.error_code).toBe("INVALID_API_KEY")
    const ver = await create("a-2", payoutBody("a-2"), { "api-version": "2020-01-01" })
    expect(ver.status).toBe(400)
    expect((await get("/v3/payouts/po-x", "Basic eA==")).status).toBe(401)
  })

  it("GET id ที่ไม่มี → 404; GET ?reference_id= → 404 (Xendit ไม่มี endpoint ค้นด้วย reference)", async () => {
    await create("r-1", payoutBody("r-1"))
    expect((await get("/v3/payouts/po-unknown")).status).toBe(404)
    const byRef = await get("/v3/payouts?reference_id=r-1")
    expect(byRef.status).toBe(404)
    expect(byRef.body.error_code).toBe("DATA_NOT_FOUND")
  })

  it("fail-next after → บันทึก payout แล้วตอบ 503; POST ซ้ำ key เดิมได้ payout เดิม", async () => {
    await mock.failNext({ when: "after", status: 503 })
    const lost = await create("f-1", payoutBody("f-1"))
    expect(lost.status).toBe(503)
    expect(lost.body.error_code).toBe("SERVER_ERROR")
    expect(lost.body.payout_id).toBeUndefined()
    const [saved] = await mock.findByReference("f-1")
    expect(saved.payout_id).toMatch(/^po-/)
    const retry = await create("f-1", payoutBody("f-1"))
    expect(retry.status).toBe(200)
    expect(retry.body.payout_id).toBe(saved.payout_id)
    expect(await mock.stats()).toMatchObject({ creates: { "f-1": 2 }, payouts: 1 })
  })

  it("fail-next before → ตอบ 503 โดยไม่บันทึก; request ถัดไปปกติ", async () => {
    await mock.failNext({ when: "before", status: 503 })
    expect((await create("f-2", payoutBody("f-2"))).status).toBe(503)
    expect(await mock.findByReference("f-2")).toEqual([])
    expect((await create("f-2", payoutBody("f-2"))).status).toBe(200)
  })

  it("fail-next แบบหน่วง (delay_ms) → ตอบช้าแต่บันทึกแล้ว; status อื่น (429) ได้ error_code ตรงชนิด", async () => {
    await mock.failNext({ when: "after", delay_ms: 300 })
    const started = Date.now()
    const slow = await create("d-1", payoutBody("d-1"))
    expect(Date.now() - started).toBeGreaterThanOrEqual(290)
    expect(slow.status).toBe(200)
    await mock.failNext({ when: "before", status: 429 })
    const limited = await create("d-2", payoutBody("d-2"))
    expect(limited.status).toBe(429)
    expect(limited.body.error_code).toBe("RATE_LIMIT_EXCEEDED")
  })

  it("fail-next on get → GET ถัดไปตอบ 503", async () => {
    const created = await create("g-1", payoutBody("g-1"))
    await mock.failNext({ on: "get", status: 503 })
    expect((await get(`/v3/payouts/${created.body.payout_id}`)).status).toBe(503)
    expect((await get(`/v3/payouts/${created.body.payout_id}`)).status).toBe(200)
  })

  it("control เปลี่ยนสถานะ (รวม REVERSED) → GET เห็นค่าใหม่ และยิง webhook v3 พร้อม x-callback-token", async () => {
    const created = await create("w-1", payoutBody("w-1"))
    const id = created.body.payout_id
    const succeeded = await mock.setStatus(id, "SUCCEEDED")
    expect(succeeded.webhook).toEqual({ status: 200 })
    const reversed = await mock.setStatus(id, "REVERSED")
    expect(reversed.webhook).toEqual({ status: 200 })
    expect((await get(`/v3/payouts/${id}`)).body.status).toBe("REVERSED")
    expect(received.map((r) => r.body.event)).toEqual(["v3_payout.succeeded", "v3_payout.reversed"])
    for (const r of received) {
      expect(r.headers["x-callback-token"]).toBe(XENDIT_TEST_WEBHOOK_TOKEN)
      expect(r.body.data).toMatchObject({ payout_id: id, reference_id: "w-1" })
      expect(r.body).toHaveProperty("business_id")
    }
  })

  it("control FAILED + failure_code, ACCEPTED คงสถานะ (ไม่ settle ตามเลขบัญชี), token/webhook=false ปรับได้", async () => {
    const created = await create("w-2", payoutBody("w-2"))
    const id = created.body.payout_id
    await mock.setStatus(id, "ACCEPTED", { webhook: false })
    expect((await get(`/v3/payouts/${id}`)).body.status).toBe("ACCEPTED")
    expect(received).toHaveLength(0)
    await mock.setStatus(id, "FAILED", { failure_code: "TRANSFER_ERROR", token: "wrong" })
    expect(received[0].body.event).toBe("v3_payout.failed")
    expect(received[0].body.data.failure_code).toBe("TRANSFER_ERROR")
    expect(received[0].headers["x-callback-token"]).toBe("wrong")
  })

  it("control กับ id ที่ไม่มี → 404", async () => {
    const res = await fetch(`${mock.baseUrl}/__control/payouts/po-none/status`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "SUCCEEDED" }),
    })
    expect(res.status).toBe(404)
  })
})
