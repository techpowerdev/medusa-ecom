// AC-375 (XP-2, spec 12 กฎ 11, 13): สัญญาของ Xendit จำลอง `tools/xendit-mock/server.mjs` — เริ่มเป็น process ลูกผ่าน helper เดียวกับ integration
import { createServer, type IncomingHttpHeaders, type Server } from "http"
import type { AddressInfo } from "net"
import {
  startXenditMock,
  XENDIT_TEST_ACCOUNTS,
  XENDIT_TEST_SECRET_KEY,
  XENDIT_TEST_WEBHOOK_TOKEN,
  useXenditMock,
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
    // spec 13 กฎ 21 (KYC-5a): Xendit จริงบังคับ city + street_line_1 (XP-11 probe 2026-12-20)
    address: { street_line_1: "99/1 Test Village", city: "Phra Nakhon", country: "TH" },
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
  purpose_code: "OTHER",
  description: "affiliate withdrawal",
})

type Json = Record<string, any>

// field บังคับตาม OpenAPI `CreatePayoutRequest` / `Recipient` / `RecipientAccountDetails` / `PayoutDetails` (docs.xendit.co create-payout-v3)
const REQUIRED_PATHS = [
  "reference_id",
  "recipient",
  "recipient.type",
  "recipient.relationship",
  "recipient.address",
  "recipient.account_details",
  "recipient.account_details.currency",
  "recipient.account_details.account_country",
  "recipient.account_details.account_holder_name",
  "recipient.account_details.account_number",
  "recipient.account_details.routing_type_1",
  "recipient.account_details.routing_value_1",
  "payout_details",
  "payout_details.source_currency",
  "payout_details.destination_currency",
  "payout_details.destination_amount",
  "source_of_fund",
  "purpose_code",
  // spec 13 กฎ 21: ที่อยู่ผู้รับ (ผล probe Xendit v3 จริง)
  "recipient.address.city",
  "recipient.address.street_line_1",
  // conditional: INDIVIDUAL ต้องมี given_name + surname
  "recipient.given_name",
  "recipient.surname",
]

const mutate = (path: string, value: unknown) => {
  const body = payoutBody("v") as Json
  const keys = path.split(".")
  const parent = keys.slice(0, -1).reduce((o, k) => o[k], body)
  if (value === undefined) delete parent[keys[keys.length - 1]]
  else parent[keys[keys.length - 1]] = value
  return body
}

// ค่าที่ Xendit จริงตอบ 400 (enum / conditional / maxLength / ยอด)
const INVALID_CASES: [string, Json][] = [
  ["recipient.type นอก enum", mutate("recipient.type", "PERSON")],
  ["recipient.relationship นอก enum", mutate("recipient.relationship", "AFFILIATE")],
  ["source_of_fund นอก enum", mutate("source_of_fund", "COMMISSION")],
  ["purpose_code นอก enum", mutate("purpose_code", "COMMISSION")],
  ["source_currency นอก enum", mutate("payout_details.source_currency", "XXX")],
  ["destination_currency นอก enum", mutate("payout_details.destination_currency", "thb")],
  ["routing_type_1 นอก enum", mutate("recipient.account_details.routing_type_1", "BANK_CODE")],
  ["BUSINESS ไม่มี business_name", mutate("recipient.type", "BUSINESS")],
  ["given_name ยาวเกิน 50", mutate("recipient.given_name", "a".repeat(51))],
  ["surname ยาวเกิน 50", mutate("recipient.surname", "a".repeat(51))],
  ["account_holder_name ยาวเกิน 255", mutate("recipient.account_details.account_holder_name", "a".repeat(256))],
  ["reference_id ยาวเกิน 255", mutate("reference_id", "a".repeat(256))],
  ["ส่งทั้ง source_amount และ destination_amount", mutate("payout_details.source_amount", 48550)],
  ["ยอดไม่ใช่จำนวนเต็ม", mutate("payout_details.destination_amount", 485.5)],
  ["ยอดเป็น string", mutate("payout_details.destination_amount", "48550")],
  ["ยอดเป็น 0", mutate("payout_details.destination_amount", 0)],
]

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
    ["TRANSFER_ERROR", XENDIT_TEST_ACCOUNTS.TRANSFER_ERROR, "FAILED", "TRANSFER_ERROR"],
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

  // XP-N14 (AC-414, กฎ 37g) + XP-N17 (กฎ 41e): เพดานต่อรายการของ SWIFT (สตางค์) — เกิน → 400 INVALID_VALUE_ERROR ไม่บันทึก แต่นับ create ของ key
  it("SWIFT ยอดเท่าเพดาน → 200; เกิน 1 สตางค์ → 400 INVALID_VALUE_ERROR และไม่บันทึก", async () => {
    const max = 70_000_000
    const ok = await create("cap-ok", payoutBody("cap-ok", "1234567890", max))
    expect(ok.status).toBe(200)
    expect((await mock.stats()).payouts).toBe(1)

    const key = "cap-over"
    const over = await create(key, payoutBody(key, "1234567890", max + 1))
    expect(over.status).toBe(400)
    expect(over.body).toEqual({
      error_code: "INVALID_VALUE_ERROR",
      message:
        "The transfer amount requested is higher than the prescribed maximum for the region. Amend the transfer amount before retrying.",
    })
    const stats = await mock.stats()
    expect(stats.payouts).toBe(1)
    expect(stats.creates[key]).toBe(1)
  })

  // XP-N17 (AC-427, กฎ 41e): ปลายทางถอนเหลือบัญชีธนาคาร — routing_type_1 นอก SWIFT (เช่น PromptPay) → 400 ไม่บันทึก
  // เป็นด่านของ mock กันโค้ดของเราส่ง PromptPay หลุด ไม่ใช่พฤติกรรมของ Xendit (ของจริงรับ MOBILE_NO/NATIONAL_ID — กฎ 39 เดิม)
  const routedAs = (key: string, routingType: string, number: string) => {
    const b = payoutBody(key, number) as Json
    b.recipient.account_details.routing_type_1 = routingType
    b.recipient.account_details.routing_value_1 = number
    return b
  }

  it.each([["MOBILE_NO", "0812345678"], ["NATIONAL_ID", "1101700203451"]])(
    "AC-427 routing_type_1 %s (routing_value_1 = account_number) → 400 API_VALIDATION_ERROR errors[] string และไม่บันทึก",
    async (routingType, number) => {
      const res = await create(`pp-${routingType}`, routedAs(`pp-${routingType}`, routingType, number))
      expect(res.status).toBe(400)
      expect(res.body.error_code).toBe("API_VALIDATION_ERROR")
      expect(Array.isArray(res.body.errors) && res.body.errors.length > 0).toBe(true)
      for (const e of res.body.errors) expect(typeof e).toBe("string")
      expect(JSON.stringify(res.body)).not.toContain(number)
      expect((await mock.stats()).payouts).toBe(0)
    }
  )

  it("AC-416 error validation ทุกแบบคืน errors[] เป็น array ของ string (รูปแบบเดียวกับ Xendit) ไม่มีค่าที่ส่ง", async () => {
    const res = await create("v-shape", mutate("recipient.account_details.routing_type_1", "BANK_CODE"))
    expect(res.status).toBe(400)
    expect(res.body.error_code).toBe("API_VALIDATION_ERROR")
    expect(Array.isArray(res.body.errors) && res.body.errors.length > 0).toBe(true)
    for (const e of res.body.errors) expect(typeof e).toBe("string")
    expect(JSON.stringify(res.body.errors)).not.toContain("BANK_CODE")
    expect(JSON.stringify(res.body.errors)).not.toContain("1234567890")
  })

  it.each(REQUIRED_PATHS)("ขาด field บังคับ %s → 400 API_VALIDATION_ERROR และไม่บันทึก", async (path) => {
    const res = await create("v-missing", mutate(path, undefined))
    expect(res.status).toBe(400)
    expect(res.body.error_code).toBe("API_VALIDATION_ERROR")
    expect(JSON.stringify(res.body)).not.toContain("Ann Tester")
    expect(res.body.errors).toEqual(expect.arrayContaining([expect.any(String)]))
    expect((await mock.stats()).payouts).toBe(0)
  })

  // spec 13 AC-421 (KYC-5a, กฎ 21): errors เป็น array ของ string ที่มีชื่อ path (รูปแบบ XP-N16 #897) ไม่มีค่าที่ส่ง
  it.each([
    ["ไม่มี city", "recipient.address.city", undefined],
    ["city ว่าง", "recipient.address.city", ""],
    ["ไม่มี street_line_1", "recipient.address.street_line_1", undefined],
  ])("AC-421 %s → 400 API_VALIDATION_ERROR + errors (string) ระบุ path และไม่บันทึก", async (_case, path, value) => {
    const res = await create("v-address", mutate(path, value))
    expect(res.status).toBe(400)
    expect(res.body.error_code).toBe("API_VALIDATION_ERROR")
    expect(Array.isArray(res.body.errors)).toBe(true)
    expect(res.body.errors.every((e: unknown) => typeof e === "string")).toBe(true)
    expect(res.body.errors.some((e: string) => e.includes(path))).toBe(true)
    expect(JSON.stringify(res.body)).not.toContain("Test Village")
    expect((await mock.stats()).payouts).toBe(0)
  })

  it("AC-421 ที่อยู่ไทยครบ (city + street_line_1) → 2xx", async () => {
    const body = payoutBody("v-thai") as Json
    body.recipient.address = {
      street_line_1: "99/1 หมู่บ้านทดสอบ",
      street_line_2: "แขวงพระบรมมหาราชวัง",
      city: "เขตพระนคร",
      province_state: "กรุงเทพมหานคร",
      postal_code: "10200",
      country: "TH",
    }
    const res = await create("v-thai", body)
    expect(res.status).toBe(200)
    expect(res.body.status).toBe("ACCEPTED")
  })

  it.each(INVALID_CASES)("%s → 400 API_VALIDATION_ERROR และไม่บันทึก", async (_case, body) => {
    const res = await create("v-invalid", body)
    expect(res.status).toBe(400)
    expect(res.body.error_code).toBe("API_VALIDATION_ERROR")
    expect((await mock.stats()).payouts).toBe(0)
  })

  it("BUSINESS + business_name (ไม่มี given_name/surname) และ source_amount อย่างเดียว → 200", async () => {
    const body = mutate("recipient.type", "BUSINESS")
    body.recipient.business_name = "Ann Co"
    delete body.recipient.given_name
    delete body.recipient.surname
    body.payout_details = { source_currency: "THB", destination_currency: "THB", source_amount: 48550 }
    const res = await create("v-business", body)
    expect(res.status).toBe(200)
    expect(res.body.destination_amount).toBe(48550)
  })

  it("quote_id (mock ไม่มี quote) → 404 DATA_NOT_FOUND และไม่บันทึก", async () => {
    const body = payoutBody("v-quote") as Json
    body.payout_details = { quote_id: "quote-x" }
    const res = await create("v-quote", body)
    expect(res.status).toBe(404)
    expect(res.body.error_code).toBe("DATA_NOT_FOUND")
    expect((await mock.stats()).payouts).toBe(0)
  })

  it("idempotency-key ยาวเกิน 100 → 400", async () => {
    expect((await create("k".repeat(101), payoutBody("v-key"))).status).toBe(400)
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

  it("reset({ keep_webhook: true }) ล้าง payout/สถิติ/balance แต่คง webhook_url; reset() ล้าง webhook_url ด้วย", async () => {
    await mock.configure({ balance: 1 })
    await create("rs-1", payoutBody("rs-1"))
    await mock.reset({ keep_webhook: true })
    expect(await mock.stats()).toMatchObject({ payouts: 0, total_creates: 0 })
    const created = await create("rs-2", payoutBody("rs-2"))
    expect((await get(`/v3/payouts/${created.body.payout_id}`)).body.status).toBe("SUCCEEDED")
    expect((await mock.setStatus(created.body.payout_id, "REVERSED")).webhook).toEqual({ status: 200 })
    await mock.reset()
    const again = await create("rs-3", payoutBody("rs-3"))
    expect((await mock.setStatus(again.body.payout_id, "SUCCEEDED")).webhook).toBeNull()
  })
})

describe("useXenditMock (helper ของ integration)", () => {
  const mock = useXenditMock()

  it("ตั้ง env ของ backend ให้ชี้ mock และสร้าง payout ได้", async () => {
    expect(process.env.XENDIT_API_BASE_URL).toBe(mock().baseUrl)
    expect(process.env.XENDIT_SECRET_KEY).toBe(XENDIT_TEST_SECRET_KEY)
    expect(process.env.XENDIT_WEBHOOK_TOKEN).toBe(XENDIT_TEST_WEBHOOK_TOKEN)
    await mock().configure({ webhook_url: "http://127.0.0.1:1/hooks/xendit/payout" })
    await fetch(`${mock().baseUrl}/v3/payouts`, {
      method: "POST",
      headers: { authorization: AUTH, "api-version": "2025-09-01", "content-type": "application/json" },
      body: JSON.stringify(payoutBody("helper-1")),
    })
    expect((await mock().stats()).payouts).toBe(1)
  })

  it("beforeEach ของ helper ล้าง state ระหว่าง test แต่คง webhook_url ที่ตั้งไว้", async () => {
    expect((await mock().stats()).payouts).toBe(0)
    const res = await fetch(`${mock().baseUrl}/v3/payouts`, {
      method: "POST",
      headers: { authorization: AUTH, "api-version": "2025-09-01", "content-type": "application/json" },
      body: JSON.stringify(payoutBody("helper-2")),
    })
    const { payout_id } = (await res.json()) as Json
    // webhook_url ยังอยู่ → mock พยายามยิง (port 1 ปิดอยู่ → error) ไม่ใช่ null
    expect((await mock().setStatus(payout_id, "SUCCEEDED")).webhook).toHaveProperty("error")
  })
})
