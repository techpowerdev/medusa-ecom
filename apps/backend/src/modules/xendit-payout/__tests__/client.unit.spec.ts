import XenditPayoutModuleService from "../service"
import { XenditPayoutError } from "../errors"
import { toXenditPayoutRequest, type XenditPayoutSource } from "../request"
import { findXenditThBank, XENDIT_TH_BANK_CODES } from "../banks"
// test เท่านั้น: ใช้ dataset ผ่าน wrapper ของ affiliate เพื่อพิสูจน์กฎ 27c (โค้ด runtime ของ module นี้ไม่ import module อื่น)
import { loadThaiAddressData, toStoredArea } from "../../affiliate/utils/thai-address"

// XP-1 (docs/spec/12-affiliate-xendit-payout.md AC-373, กฎ 11, 13, 17; ADR-050 D1/D5)
// ข้อมูลบัญชีปลอมของ test — ใช้ตรวจว่าไม่หลุดไป error message/log
const ACCOUNT_NUMBER = "9081726354"
const ACCOUNT_NAME = "สมหญิง ทดสอบบัญชี"
const SECRET_KEY = "xnd_development_fixture"
const WEBHOOK_TOKEN = "callback-token-fixture"
const BASE = "http://127.0.0.1:4999"
const PAYOUT_ID = "affpay_01XP1"
const XENDIT_ID = "po-11111111-2222-3333-4444-555555555555"

const makeLogger = () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  log: jest.fn(),
})

// spec 13 กฎ 9–10 (KYC-5a): snapshot ผู้รับจาก profile — ชื่อ/ที่อยู่ไทยตามที่เก็บ (ยังไม่มีคำนำหน้า แขวง/เขต)
const BANGKOK_ADDRESS = {
  street_line_1: "99/1 หมู่บ้านทดสอบ",
  street_line_2: "พระบรมมหาราชวัง",
  city: "พระนคร",
  province_state: "กรุงเทพมหานคร",
  postal_code: "10200",
  country: "TH" as const,
}
const RECIPIENT = { type: "INDIVIDUAL" as const, given_name: "สมหญิง", surname: "ทดสอบบัญชี", address: BANGKOK_ADDRESS }

const payout = (overrides: Partial<XenditPayoutSource> = {}): XenditPayoutSource => ({
  id: PAYOUT_ID,
  net_amount: "485.50",
  currency_code: "thb",
  destination: {
    account_type: "BANK_ACCOUNT",
    bank_code: "TH_KKB",
    account_number: ACCOUNT_NUMBER,
    account_name: ACCOUNT_NAME,
    recipient: RECIPIENT,
  },
  ...overrides,
})

const json = (status: number, body: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as Response

const xenditPayout = (overrides: Record<string, unknown> = {}) => ({
  payout_id: XENDIT_ID,
  reference_id: PAYOUT_ID,
  status: "ACCEPTED",
  destination_currency: "THB",
  destination_amount: 48550,
  recipient: { account_details: { account_number: ACCOUNT_NUMBER, account_holder_name: ACCOUNT_NAME } },
  ...overrides,
})

describe("AC-373 xendit-payout client", () => {
  const fetchMock = jest.fn()
  const originalFetch = global.fetch
  let logger: ReturnType<typeof makeLogger>
  const messages: string[] = []

  const service = (options: Record<string, unknown> = {}) =>
    new XenditPayoutModuleService(
      { logger } as never,
      { secret_key: SECRET_KEY, webhook_token: WEBHOOK_TOKEN, api_base_url: BASE, ...options } as never
    )

  /** เก็บข้อความ error ไว้ตรวจ PII ท้ายไฟล์ */
  const captureError = async (promise: Promise<unknown>) => {
    try {
      await promise
    } catch (error) {
      messages.push((error as Error).message)
      return error as XenditPayoutError
    }
    throw new Error("expected rejection")
  }

  beforeEach(() => {
    fetchMock.mockReset()
    global.fetch = fetchMock as unknown as typeof fetch
    logger = makeLogger()
  })

  afterEach(() => {
    for (const fn of Object.values(logger)) {
      for (const call of fn.mock.calls) {
        messages.push(call.map(String).join(" "))
      }
    }
    global.fetch = originalFetch
    jest.useRealTimers()
  })

  afterAll(() => {
    // กฎ 17: ทุก error message และทุก log ไม่มีเลขบัญชี/ชื่อบัญชีของ input
    expect(messages.length).toBeGreaterThan(0)
    for (const message of messages) {
      expect(message).not.toContain(ACCOUNT_NUMBER)
      expect(message).not.toContain(ACCOUNT_NAME)
      expect(message).not.toContain("สมหญิง")
      expect(message).not.toContain(SECRET_KEY)
    }
  })

  describe("createPayout", () => {
    it("ยิง POST {base}/v3/payouts พร้อม Basic auth, api-version, idempotency-key = payout.id และจำนวนเป็นสตางค์", async () => {
      fetchMock.mockResolvedValue(json(200, xenditPayout()))

      const result = await service().createPayout(payout())

      expect(fetchMock).toHaveBeenCalledTimes(1)
      const [url, init] = fetchMock.mock.calls[0]
      expect(url).toBe(`${BASE}/v3/payouts`)
      expect(init.method).toBe("POST")
      expect(init.headers).toEqual(
        expect.objectContaining({
          authorization: `Basic ${Buffer.from(`${SECRET_KEY}:`).toString("base64")}`,
          "api-version": "2025-09-01",
          "idempotency-key": PAYOUT_ID,
          "content-type": "application/json",
        })
      )
      const body = JSON.parse(init.body)
      expect(body).toEqual(toXenditPayoutRequest(payout()))
      expect(body.reference_id).toBe(PAYOUT_ID)
      expect(body.payout_details).toEqual({ source_currency: "THB", destination_currency: "THB", destination_amount: 48550 })
      expect(Number.isInteger(body.payout_details.destination_amount)).toBe(true)
      // ผลลัพธ์ไม่ส่ง recipient (PII) ต่อ
      expect(result).toEqual({
        payout_id: XENDIT_ID,
        reference_id: PAYOUT_ID,
        status: "ACCEPTED",
        destination_currency: "THB",
        destination_amount: 48550,
        failure_code: null,
      })
      expect(JSON.stringify(result)).not.toContain(ACCOUNT_NUMBER)
    })

    it("base URL ค่าเริ่มต้น https://api.xendit.co และตัด / ท้าย", async () => {
      fetchMock.mockResolvedValue(json(200, xenditPayout()))
      await service({ api_base_url: undefined }).createPayout(payout())
      await service({ api_base_url: `${BASE}/` }).createPayout(payout())
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["https://api.xendit.co/v3/payouts", `${BASE}/v3/payouts`])
    })

    it.each([["1.005"], ["0.001"]])("net_amount %s แปลงเป็นสตางค์ไม่ลงตัว → throw ก่อนยิง", async (net) => {
      const error = await captureError(service().createPayout(payout({ net_amount: net })))
      expect(error).toBeInstanceOf(XenditPayoutError)
      expect(error.kind).toBe("rejected")
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it.each([[400, "API_VALIDATION_ERROR"], [401, "INVALID_API_KEY"], [403, "REQUEST_FORBIDDEN_ERROR"], [404, "DATA_NOT_FOUND"]])(
      "HTTP %s → error ถาวร (rejected) มี error_code %s",
      async (status, code) => {
        fetchMock.mockResolvedValue(
          json(status, { error_code: code, message: `bad account ${ACCOUNT_NUMBER} for ${ACCOUNT_NAME}` })
        )
        const error = await captureError(service().createPayout(payout()))
        expect(error).toBeInstanceOf(XenditPayoutError)
        expect(error.kind).toBe("rejected")
        expect(error.status).toBe(status)
        expect(error.error_code).toBe(code)
        expect(error.duplicate).toBe(false)
        expect(error.message).toContain(code)
      }
    )

    it("409 DUPLICATE_ERROR → ผลไม่แน่ชัด แยกชนิดได้ด้วย duplicate", async () => {
      fetchMock.mockResolvedValue(json(409, { error_code: "DUPLICATE_ERROR", message: "duplicate" }))
      const error = await captureError(service().createPayout(payout()))
      expect(error).toBeInstanceOf(XenditPayoutError)
      expect(error.kind).toBe("uncertain")
      expect(error.status).toBe(409)
      expect(error.error_code).toBe("DUPLICATE_ERROR")
      expect(error.duplicate).toBe(true)
    })

    // XP-N5 (AC-394, กฎ 24): create ใช้ idempotency key = payout id → 409 ทุกรหัส = Xendit มีรายการของ key นี้แล้ว
    it.each([["IDEMPOTENCY_KEY_CONFLICT"], [undefined]])("409 error_code %s → duplicate (ไม่ผูก DUPLICATE_ERROR)", async (code) => {
      fetchMock.mockResolvedValue(json(409, code ? { error_code: code, message: "x" } : { message: "x" }))
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("uncertain")
      expect(error.status).toBe(409)
      expect(error.duplicate).toBe(true)
    })

    it("409 ที่ body ไม่ใช่ JSON → duplicate", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => {
          throw new SyntaxError("Unexpected token")
        },
      } as unknown as Response)
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("uncertain")
      expect(error.status).toBe(409)
      expect(error.error_code).toBeUndefined()
      expect(error.duplicate).toBe(true)
    })

    it.each([[500], [503], [429]])("HTTP %s → ผลไม่แน่ชัด (ไม่ใช่ duplicate)", async (status) => {
      fetchMock.mockResolvedValue(json(status, { error_code: "SERVER_ERROR", message: "x" }))
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("uncertain")
      expect(error.status).toBe(status)
      expect(error.duplicate).toBe(false)
    })

    it("error_code ที่ไม่ใช่รูปแบบรหัส (อาจมีข้อมูลอื่น) ไม่ถูกเก็บ", async () => {
      fetchMock.mockResolvedValue(json(400, { error_code: `bad ${ACCOUNT_NUMBER}`, message: "x" }))
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("rejected")
      expect(error.error_code).toBeUndefined()
    })

    // XP-N17 (AC-427, กฎ 41b): ปลายทางเหลือบัญชีธนาคาร — snapshot PromptPay เดิม (กฎ 41g) → throw rejected invalid_request ก่อนยิง
    it.each([["MOBILE_NO", "0812345678"], ["NATIONAL_ID", "1101700203451"]])(
      "AC-427 destination %s → throw rejected invalid_request ก่อนยิง (fetch ไม่ถูกเรียก) และ message ไม่มีค่าปลายทาง",
      async (accountType, number) => {
        const destination = { account_type: accountType, account_number: number, account_name: "Somchai" } as unknown as XenditPayoutSource["destination"]
        expect(() => toXenditPayoutRequest(payout({ destination }))).toThrow(XenditPayoutError)
        const error = await captureError(service().createPayout(payout({ destination })))
        expect(error).toBeInstanceOf(XenditPayoutError)
        expect(error.kind).toBe("rejected")
        expect(error.reason).toBe("invalid_request")
        expect(error.message).not.toContain(number)
        expect(fetchMock).not.toHaveBeenCalled()
      }
    )

    // XP-N16 (AC-416, กฎ 39): log ของ create ล้มมี errors[] ของ Xendit ที่กรองแล้ว (กฎ 17) — ไม่มีเลขยาว ≥ 6 หลัก/อีเมล/ชื่อ
    it("AC-416: 400 ที่มี errors[] → log xendit_payout_create_failed มีข้อความที่กรองแล้ว ไม่มีค่าบัญชี; error message ไม่มี errors", async () => {
      const real = "MOBILE_NO routing value must contain only digits"
      fetchMock.mockResolvedValue(
        json(400, {
          error_code: "API_VALIDATION_ERROR",
          message: `bad ${ACCOUNT_NUMBER}`,
          errors: [
            real,
            `account_number ${ACCOUNT_NUMBER} is invalid`,
            "account 081-234-5678 is invalid",
            "contact ann.tester@example.com",
            "x".repeat(500),
          ],
        })
      )
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("rejected")
      expect(error.message).not.toContain(real)
      const warned = logger.warn.mock.calls.map((call) => String(call[0]))
      expect(warned).toHaveLength(1)
      expect(warned[0]).toContain("xendit_payout_create_failed")
      expect(warned[0]).toContain(`errors=${JSON.stringify([real, "[redacted]", "[redacted]", "[redacted]", "x".repeat(200)])}`)
      expect(warned[0]).not.toContain("0812345678")
      expect(warned[0]).not.toContain("081-234-5678")
      expect(warned[0]).not.toContain("@")
      expect(warned[0]).not.toContain("x".repeat(201))
    })

    it("AC-416: errors[] เกิน 5 ข้อ → log 5 ข้อแรก; ชื่อไทย/ไม่ใช่ string → [redacted]; ไม่ใช่ array → ไม่มี errors= ใน log", async () => {
      fetchMock.mockResolvedValueOnce(json(400, { error_code: "API_VALIDATION_ERROR", errors: ["a", "b", "c", "d", "e", "f"] }))
      await captureError(service().createPayout(payout()))
      fetchMock.mockResolvedValueOnce(
        json(400, { error_code: "API_VALIDATION_ERROR", errors: [`holder ${ACCOUNT_NAME} mismatch`, { path: "recipient" }] })
      )
      await captureError(service().createPayout(payout()))
      fetchMock.mockResolvedValueOnce(json(400, { error_code: "API_VALIDATION_ERROR", errors: "recipient invalid" }))
      await captureError(service().createPayout(payout()))
      const warned = logger.warn.mock.calls.map((call) => String(call[0]))
      expect(warned[0]).toContain(`errors=${JSON.stringify(["a", "b", "c", "d", "e"])}`)
      expect(warned[1]).toContain(`errors=${JSON.stringify(["[redacted]", "[redacted]"])}`)
      expect(warned[2]).not.toContain("errors=")
    })

    it("timeout 15 วิ → ผลไม่แน่ชัด (fake timer)", async () => {
      jest.useFakeTimers()
      fetchMock.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })))
          })
      )
      const pending = captureError(service().createPayout(payout()))
      await jest.advanceTimersByTimeAsync(14_999)
      expect((fetchMock.mock.calls[0][1] as RequestInit).signal?.aborted).toBe(false)
      await jest.advanceTimersByTimeAsync(1)
      const error = await pending
      expect(error).toBeInstanceOf(XenditPayoutError)
      expect(error.kind).toBe("uncertain")
      expect(error.reason).toBe("timeout")
      expect(error.status).toBeUndefined()
    })

    it("timeout ตั้งได้ด้วย option http_timeout_ms (integration จำลอง timeout เร็ว)", async () => {
      jest.useFakeTimers()
      fetchMock.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })))
          })
      )
      const pending = captureError(service({ http_timeout_ms: 200 }).createPayout(payout()))
      await jest.advanceTimersByTimeAsync(199)
      expect((fetchMock.mock.calls[0][1] as RequestInit).signal?.aborted).toBe(false)
      await jest.advanceTimersByTimeAsync(1)
      expect((await pending).reason).toBe("timeout")
    })

    it("AC-399: http_timeout_ms เกินเพดาน (60,000) → ตัดเหลือ 15,000 ms (ttl ของ lock ครอบเสมอ — กฎ 28b)", async () => {
      jest.useFakeTimers()
      fetchMock.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })))
          })
      )
      const pending = captureError(service({ http_timeout_ms: 60_000 }).createPayout(payout()))
      await jest.advanceTimersByTimeAsync(14_999)
      expect((fetchMock.mock.calls[0][1] as RequestInit).signal?.aborted).toBe(false)
      await jest.advanceTimersByTimeAsync(1)
      const error = await pending
      expect(error.kind).toBe("uncertain")
      expect(error.reason).toBe("timeout")
    })

    it("timeout ครอบถึงการอ่าน body: header มาแล้วแต่ body ค้าง → abort ที่ 15 วิ = ผลไม่แน่ชัด", async () => {
      jest.useFakeTimers()
      fetchMock.mockImplementation(async (_url: string, init: RequestInit) => ({
        ok: true,
        status: 200,
        json: () =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })))
          }),
      }))
      const pending = captureError(service().createPayout(payout()))
      await jest.advanceTimersByTimeAsync(15_000)
      const error = await pending
      expect(error.kind).toBe("uncertain")
      expect(error.reason).toBe("timeout")
    })

    it("2xx ที่ reference_id ไม่ตรง payout.id → ผลไม่แน่ชัด และไม่คืน id ของ Xendit", async () => {
      fetchMock.mockResolvedValue(json(200, xenditPayout({ reference_id: "affpay_OTHER" })))
      const error = await captureError(service().createPayout(payout()))
      expect(error).toBeInstanceOf(XenditPayoutError)
      expect(error.kind).toBe("uncertain")
      expect(error.reason).toBe("invalid_response")
      expect(error.message).not.toContain(XENDIT_ID)
    })

    it("AC-395: 2xx อื่น (201) ที่ reference_id ไม่ตรง → log status จริง (201) ไม่ใช่ 200 คงที่", async () => {
      fetchMock.mockResolvedValue(json(201, xenditPayout({ reference_id: "affpay_OTHER" })))
      const error = await captureError(service().createPayout(payout()))
      expect(error.reason).toBe("invalid_response")
      expect(error.status).toBe(201)
      const warned = logger.warn.mock.calls.map((call) => String(call[0]))
      expect(warned).toEqual([expect.stringContaining("xendit_payout_create_failed")])
      expect(warned[0]).toContain("status=201")
      expect(warned[0]).not.toContain("status=200")
    })

    it("network error → ผลไม่แน่ชัด", async () => {
      fetchMock.mockRejectedValue(new TypeError("fetch failed"))
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("uncertain")
      expect(error.reason).toBe("network")
    })

    it("200 แต่ body อ่านไม่ได้ → ผลไม่แน่ชัด (Xendit อาจรับแล้ว)", async () => {
      fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => Promise.reject(new SyntaxError("x")) })
      const error = await captureError(service().createPayout(payout()))
      expect(error.kind).toBe("uncertain")
    })
  })

  describe("getPayout", () => {
    it("ยิง GET {base}/v3/payouts/{id} พร้อม auth + api-version และคืนสถานะ/ยอด/failure_code", async () => {
      fetchMock.mockResolvedValue(json(200, xenditPayout({ status: "FAILED", failure_code: "INVALID_DESTINATION" })))

      const result = await service().getPayout(XENDIT_ID)

      const [url, init] = fetchMock.mock.calls[0]
      expect(url).toBe(`${BASE}/v3/payouts/${XENDIT_ID}`)
      expect(init.method).toBe("GET")
      expect(init.body).toBeUndefined()
      expect(init.headers).toEqual(
        expect.objectContaining({
          authorization: `Basic ${Buffer.from(`${SECRET_KEY}:`).toString("base64")}`,
          "api-version": "2025-09-01",
        })
      )
      expect(init.headers["idempotency-key"]).toBeUndefined()
      expect(result).toEqual({
        payout_id: XENDIT_ID,
        reference_id: PAYOUT_ID,
        status: "FAILED",
        destination_currency: "THB",
        destination_amount: 48550,
        failure_code: "INVALID_DESTINATION",
      })
    })

    it("id มีอักขระพิเศษถูก encode (ไม่หลุด path)", async () => {
      fetchMock.mockResolvedValue(json(200, xenditPayout()))
      await service().getPayout("po-1/../x")
      expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/v3/payouts/po-1%2F..%2Fx`)
    })

    it("404 → rejected มี error_code", async () => {
      fetchMock.mockResolvedValue(json(404, { error_code: "DATA_NOT_FOUND", message: "x" }))
      const error = await captureError(service().getPayout(XENDIT_ID))
      expect(error.kind).toBe("rejected")
      expect(error.error_code).toBe("DATA_NOT_FOUND")
    })

    it("503 → ผลไม่แน่ชัด", async () => {
      fetchMock.mockResolvedValue(json(503, {}))
      const error = await captureError(service().getPayout(XENDIT_ID))
      expect(error.kind).toBe("uncertain")
    })
  })

  describe("verifyCallbackToken", () => {
    it("token ถูก → true", async () => {
      expect(await service().verifyCallbackToken(WEBHOOK_TOKEN)).toBe(true)
    })

    it.each([
      ["ผิด", "callback-token-fixturX"],
      ["ยาวต่าง", `${WEBHOOK_TOKEN}-longer`],
      ["ว่าง", ""],
      ["undefined", undefined],
      ["array", [WEBHOOK_TOKEN]],
    ])("%s → false ไม่ throw", async (_label, token) => {
      await expect(service().verifyCallbackToken(token)).resolves.toBe(false)
    })

    it.each([[undefined], [""]])("ไม่ตั้ง webhook_token (%j) → false ทุกค่า", async (configured) => {
      await expect(service({ webhook_token: configured }).verifyCallbackToken(WEBHOOK_TOKEN)).resolves.toBe(false)
      await expect(service({ webhook_token: configured }).verifyCallbackToken("")).resolves.toBe(false)
    })
  })

  it("client ไม่มี method ค้นด้วย reference_id (Xendit v3 ไม่มี endpoint นี้ — กฎ 12c)", () => {
    const methods = Object.getOwnPropertyNames(XenditPayoutModuleService.prototype)
    expect(methods).toEqual(expect.arrayContaining(["createPayout", "getPayout", "verifyCallbackToken"]))
    expect(methods.filter((name) => /reference|list|search|find/i.test(name))).toEqual([])
  })
})

describe("AC-373 toXenditPayoutRequest (กฎ 11 — ฟังก์ชันเดียวที่แปลง payout → request)", () => {
  it("บัญชีธนาคาร: reference_id = payout.id, THB, ยอดเป็นสตางค์ (MathBN), recipient ครบ field บังคับของ v3", () => {
    const bank = findXenditThBank("TH_KKB")!
    expect(toXenditPayoutRequest(payout())).toEqual({
      reference_id: PAYOUT_ID,
      recipient: {
        type: "INDIVIDUAL",
        given_name: "สมหญิง",
        surname: "ทดสอบบัญชี",
        relationship: "BUSINESS_PARTNER",
        address: {
          street_line_1: "99/1 หมู่บ้านทดสอบ",
          street_line_2: "แขวงพระบรมมหาราชวัง",
          city: "เขตพระนคร",
          province_state: "กรุงเทพมหานคร",
          postal_code: "10200",
          country: "TH",
        },
        account_details: {
          currency: "THB",
          account_country: "TH",
          account_holder_name: ACCOUNT_NAME,
          account_number: ACCOUNT_NUMBER,
          routing_type_1: "SWIFT",
          routing_value_1: bank.swift,
        },
      },
      payout_details: { source_currency: "THB", destination_currency: "THB", destination_amount: 48550 },
      source_of_fund: "BUSINESS_REVENUE",
      purpose_code: "OTHER",
    })
  })

  it("ค่า enum ทุกตัวอยู่ใน OpenAPI ของ Create Payout v3 (docs 2026-12-19) และมี field บังคับครบ", () => {
    const enums = {
      EntityType: ["INDIVIDUAL", "BUSINESS"],
      Relationship: ["BUSINESS_PARTNER", "CUSTOMER", "EMPLOYEE", "SUPPLIER", "OTHER"],
      SourceOfFund: ["INVESTMENT", "PERSONAL_SAVINGS", "BUSINESS_REVENUE", "LEGACY", "BUSINESS_ARRANGEMENT", "LOAN", "SALARY", "OTHER"],
      PurposeCode: ["ADVERTISING", "ROYALTY_FEES", "BROKER_FEES", "SALARY", "REFUND", "OTHER"],
      RoutingType1: ["SWIFT", "IBAN", "SORT_CODE", "ABA", "BSB", "WALLET", "CLABE", "MOBILE_NO", "BUSINESS_REG_NO", "NATIONAL_ID"],
    }
    for (const destination of [payout().destination]) {
      const r = toXenditPayoutRequest(payout({ destination }))
      expect(Object.keys(r)).toEqual(expect.arrayContaining(["reference_id", "recipient", "payout_details", "source_of_fund", "purpose_code"]))
      expect(Object.keys(r.recipient)).toEqual(expect.arrayContaining(["type", "relationship", "account_details", "address"]))
      expect(r.recipient.type).toBe("INDIVIDUAL")
      expect(r.recipient.given_name).toBeTruthy()
      expect(r.recipient.surname).toBeTruthy()
      expect(r.recipient).not.toHaveProperty("business_name")
      expect(enums.EntityType).toContain(r.recipient.type)
      expect(enums.Relationship).toContain(r.recipient.relationship)
      expect(enums.SourceOfFund).toContain(r.source_of_fund)
      expect(enums.PurposeCode).toContain(r.purpose_code)
      expect(r.purpose_code).not.toBe("COMMISSION")
      expect(enums.RoutingType1).toContain(r.recipient.account_details.routing_type_1)
      // source_currency บังคับเมื่อไม่มี quote_id; source_amount ต้องว่างเมื่อส่ง destination_amount
      expect(r.payout_details).toEqual({ source_currency: "THB", destination_currency: "THB", destination_amount: expect.any(Number) })
      expect(r.recipient.account_details).toEqual(
        expect.objectContaining({ currency: "THB", account_country: "TH", account_holder_name: expect.any(String), account_number: expect.any(String), routing_value_1: expect.any(String) })
      )
    }
  })

  it.each([
    ["10", 1000],
    ["0.1", 10],
    ["1999999.99", 199999999],
    ["485.5", 48550],
  ])("net_amount %s → %s สตางค์ (จำนวนเต็ม)", (net, minor) => {
    expect(toXenditPayoutRequest(payout({ net_amount: net })).payout_details.destination_amount).toBe(minor)
  })

  it("รับ BigNumber-like ({ value }) ได้", () => {
    expect(toXenditPayoutRequest(payout({ net_amount: { value: "485.50", precision: 20 } })).payout_details.destination_amount).toBe(48550)
  })

  it.each([
    ["1.005 (ไม่ลงตัว)", { net_amount: "1.005" }],
    ["0", { net_amount: "0" }],
    ["ติดลบ", { net_amount: "-5" }],
    ["สกุล usd", { currency_code: "usd" }],
    ["bank_code นอกรายการ", { destination: { account_type: "BANK_ACCOUNT", bank_code: "TH_NOPE", account_number: ACCOUNT_NUMBER, account_name: ACCOUNT_NAME } }],
    ["bank ไม่มี bank_code", { destination: { account_type: "BANK_ACCOUNT", account_number: ACCOUNT_NUMBER, account_name: ACCOUNT_NAME } }],
    ["account_type ไม่รู้จัก", { destination: { account_type: "EWALLET", account_number: ACCOUNT_NUMBER, account_name: ACCOUNT_NAME } }],
    ["ชื่อบัญชีว่าง", { destination: { account_type: "BANK_ACCOUNT", bank_code: "TH_KKB", account_number: ACCOUNT_NUMBER, account_name: "  " } }],
  ] as [string, Partial<XenditPayoutSource>][])("%s → throw โดย message ไม่มีข้อมูลบัญชี", (_label, overrides) => {
    let message = ""
    expect(() => {
      try {
        toXenditPayoutRequest(payout(overrides))
      } catch (error) {
        message = (error as Error).message
        throw error
      }
    }).toThrow(XenditPayoutError)
    expect(message).not.toContain(ACCOUNT_NUMBER)
    expect(message).not.toContain("สมหญิง")
  })

  it("error จากการแปลง request = XenditPayoutError ชนิด rejected (ถาวร) reason invalid_request", () => {
    try {
      toXenditPayoutRequest(payout({ net_amount: "1.005" }))
      throw new Error("expected throw")
    } catch (error) {
      expect(error).toBeInstanceOf(XenditPayoutError)
      expect((error as XenditPayoutError).kind).toBe("rejected")
      expect((error as XenditPayoutError).reason).toBe("invalid_request")
      expect((error as XenditPayoutError).status).toBeUndefined()
    }
  })

  describe("ชื่อผู้รับ (schema v3: given_name/surname บังคับ ≤ 50, account_holder_name ≤ 255 — review #844; spec 13 กฎ 10)", () => {
    const named = (given_name: string, surname: string, account_name = ACCOUNT_NAME) =>
      toXenditPayoutRequest(
        payout({
          destination: {
            account_type: "BANK_ACCOUNT",
            bank_code: "TH_KKB",
            account_number: ACCOUNT_NUMBER,
            account_name,
            recipient: { ...RECIPIENT, given_name, surname },
          },
        })
      )
    // maxLength ของ JSON schema นับเป็น code point
    const len = (value?: string) => Array.from(value ?? "").length

    it("KYC-5a: given_name/surname มาจาก recipient (ไม่แยกจาก account_name); account_holder_name = ชื่อบัญชีเต็มที่ trim", () => {
      const { recipient } = named("Ann", "Smith", "  Ann  Marie Smith ")
      expect(recipient.given_name).toBe("Ann")
      expect(recipient.surname).toBe("Smith")
      expect(recipient.account_details.account_holder_name).toBe("Ann  Marie Smith")
    })

    it("ชื่อยาว 60 ตัว → ตัดเหลือ ≤ 50 แต่ account_holder_name เท่าชื่อเต็ม", () => {
      const { recipient } = named("A".repeat(60), `${"B".repeat(30)} ${"C".repeat(30)}`, "Ann Smith")
      expect(recipient.given_name).toBe("A".repeat(50))
      expect(recipient.surname).toBe(`${"B".repeat(30)} ${"C".repeat(19)}`)
      expect(recipient.account_details.account_holder_name).toBe("Ann Smith")
    })

    it("ภาษาไทยยาว → ≤ 50 code point โดยตัดที่ขอบ grapheme (สระ/วรรณยุกต์ไม่ขาดจากพยัญชนะ)", () => {
      // "กี้" = 1 grapheme แต่ 3 code point — ตัดที่ code point ที่ 50 ตรงๆ จะได้ "…ก" ที่สระ/วรรณยุกต์หลุด
      const word = "กี้".repeat(20)
      const { recipient } = named(word, word)
      expect(recipient.given_name).toBe("กี้".repeat(16))
      expect(recipient.surname).toBe("กี้".repeat(16))
      expect(len(recipient.given_name)).toBeLessThanOrEqual(50)
    })

    it("AC-395: ชื่อมี emoji ZWJ จนเกิน 50 code point → given_name ≤ 50 และไม่ตัดกลาง grapheme", () => {
      // 👨‍👩‍👧 = 1 grapheme แต่ 5 code point (ZWJ สองตัว) — 9 ตัว + "A" × 6 = 51 code point
      const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"
      const first = `${"A".repeat(6)}${family.repeat(9)}`
      expect(len(first)).toBe(51)
      const { recipient } = named(first, "Smith")
      expect(len(recipient.given_name)).toBeLessThanOrEqual(50)
      // ตัด emoji ตัวสุดท้ายทั้งตัว — ไม่มี ZWJ ห้อยท้ายหรือคนครึ่งครอบครัว
      expect(recipient.given_name).toBe(`${"A".repeat(6)}${family.repeat(8)}`)
      expect(recipient.surname).toBe("Smith")
    })

    it.each([
      ["given_name ว่าง", "  ", "Smith"],
      ["surname ว่าง", "Ann", ""],
    ])("%s → throw rejected invalid_request ก่อนยิง", (_label, given, surname) => {
      expect(() => named(given, surname)).toThrow(XenditPayoutError)
    })

    it("ชื่อบัญชี 255 ตัวผ่าน; 256 ตัว → throw rejected ก่อนยิง และ message ไม่มีชื่อ", () => {
      expect(named("N", "M", `${"N".repeat(100)} ${"M".repeat(154)}`).recipient.account_details.account_holder_name).toHaveLength(255)
      const long = `สมหญิง ${"ก".repeat(250)}`
      let caught: unknown
      try {
        named("สมหญิง", "ทดสอบบัญชี", long)
      } catch (error) {
        caught = error
      }
      expect(caught).toBeInstanceOf(XenditPayoutError)
      expect((caught as XenditPayoutError).kind).toBe("rejected")
      expect((caught as Error).message).not.toContain("สมหญิง")
      expect((caught as Error).message).not.toContain("กกกก")
    })
  })

  // spec 13 AC-421 (KYC-5a, กฎ 10; spec 12 กฎ 40c, 42): ชื่อ/ที่อยู่ไทยจาก snapshot ผู้รับ — Xendit บังคับ address.city + street_line_1
  describe("AC-421 ผู้รับจาก profile (spec 13 กฎ 10)", () => {
    const fetchMock = jest.fn()
    const originalFetch = global.fetch
    beforeEach(() => {
      fetchMock.mockReset()
      global.fetch = fetchMock as unknown as typeof fetch
    })
    afterAll(() => {
      global.fetch = originalFetch
    })

    const somchai = (address: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) =>
      payout({
        destination: {
          account_type: "BANK_ACCOUNT",
          bank_code: "TH_KKB",
          account_number: ACCOUNT_NUMBER,
          account_name: "นาย สมชาย ใจดี",
          recipient: { type: "INDIVIDUAL", given_name: "สมชาย", surname: "ใจดี", address: { ...BANGKOK_ADDRESS, ...address } },
          ...extra,
        } as XenditPayoutSource["destination"],
      })

    it("กรุงเทพฯ → given_name/surname จาก recipient, street_line_2 \"แขวง…\", city \"เขต…\", account_holder_name = ชื่อบัญชีเต็ม", () => {
      const { recipient } = toXenditPayoutRequest(somchai())
      expect(recipient.type).toBe("INDIVIDUAL")
      expect(recipient.given_name).toBe("สมชาย")
      expect(recipient.surname).toBe("ใจดี")
      expect(recipient.address).toEqual({
        street_line_1: "99/1 หมู่บ้านทดสอบ",
        street_line_2: "แขวงพระบรมมหาราชวัง",
        city: "เขตพระนคร",
        province_state: "กรุงเทพมหานคร",
        postal_code: "10200",
        country: "TH",
      })
      expect(recipient.account_details.account_holder_name).toBe("นาย สมชาย ใจดี")
      // ไม่ส่ง details (ADR-051 D4)
      expect(recipient).not.toHaveProperty("details")
    })

    it("จังหวัดอื่น → street_line_2 \"ตำบล…\", city \"อำเภอ…\"", () => {
      const { recipient } = toXenditPayoutRequest(
        somchai({ street_line_2: "ศรีภูมิ", city: "เมืองเชียงใหม่", province_state: "เชียงใหม่", postal_code: "50200" })
      )
      expect(recipient.address).toEqual(
        expect.objectContaining({ street_line_2: "ตำบลศรีภูมิ", city: "อำเภอเมืองเชียงใหม่", province_state: "เชียงใหม่", postal_code: "50200" })
      )
    })

    it.each([
      ["ไม่มี recipient", somchai({}, { recipient: undefined })],
      ["city ว่าง", somchai({ city: "" })],
      ["city เป็นช่องว่าง", somchai({ city: "  " })],
      ["street_line_1 ว่าง", somchai({ street_line_1: "" })],
      ["ไม่มี address", somchai({}, { recipient: { type: "INDIVIDUAL", given_name: "สมชาย", surname: "ใจดี" } })],
      ["recipient.type ไม่ใช่ INDIVIDUAL", somchai({}, { recipient: { type: "BUSINESS", given_name: "สมชาย", surname: "ใจดี", address: BANGKOK_ADDRESS } })],
    ])("%s → throw rejected invalid_request ก่อนยิง (fetch ไม่ถูกเรียก) และ message ไม่มีชื่อ/ที่อยู่", async (_label, source) => {
      expect(() => toXenditPayoutRequest(source)).toThrow(XenditPayoutError)
      const service = new XenditPayoutModuleService(
        { logger: makeLogger() } as never,
        { secret_key: SECRET_KEY, api_base_url: BASE } as never
      )
      let caught: XenditPayoutError | undefined
      try {
        await service.createPayout(source)
      } catch (error) {
        caught = error as XenditPayoutError
      }
      expect(caught).toBeInstanceOf(XenditPayoutError)
      expect(caught!.kind).toBe("rejected")
      expect(caught!.reason).toBe("invalid_request")
      expect(caught!.message).not.toMatch(/สมชาย|ใจดี|พระนคร/)
      expect(fetchMock).not.toHaveBeenCalled()
    })

    // spec 13 AC-445 (KYC-N1, กฎ 27b–c): ไม่เติมคำนำหน้าซ้อน + ตัดสินกรุงเทพฯ ด้วยชุดชื่อเดียวกับตอนบันทึก
    describe("AC-445 คำนำหน้าเขตปกครอง (spec 13 กฎ 27)", () => {
      it("city/street_line_2 ที่มีคำนำหน้าเต็มอยู่แล้ว (snapshot ก่อน KYC-N1) → ไม่ซ้อน", () => {
        const { recipient } = toXenditPayoutRequest(somchai({ street_line_2: "แขวงบางรัก", city: "เขตบางรัก" }))
        expect(recipient.address).toEqual(
          expect.objectContaining({ street_line_2: "แขวงบางรัก", city: "เขตบางรัก", province_state: "กรุงเทพมหานคร" })
        )
      })

      it.each([["กทม."], ["กทม"], ["กรุงเทพ"], ["กรุงเทพฯ"]])("province %s + district บางรัก → city เขตบางรัก", (province) => {
        const { recipient } = toXenditPayoutRequest(
          somchai({ street_line_2: "บางรัก", city: "บางรัก", province_state: province })
        )
        expect(recipient.address).toEqual(expect.objectContaining({ street_line_2: "แขวงบางรัก", city: "เขตบางรัก" }))
      })

      it("ตำบลหนองบัว / อำเภอเมือง จังหวัดอื่น → คงเดิม (ไม่ซ้อน)", () => {
        const { recipient } = toXenditPayoutRequest(
          somchai({ street_line_2: "ตำบลหนองบัว", city: "อำเภอเมืองอุดรธานี", province_state: "อุดรธานี", postal_code: "41000" })
        )
        expect(recipient.address).toEqual(
          expect.objectContaining({ street_line_2: "ตำบลหนองบัว", city: "อำเภอเมืองอุดรธานี", province_state: "อุดรธานี" })
        )
      })

      // review #920: คำนำหน้าที่สระอำแยกเป็น U+0E4D U+0E32 (NFC ไม่รวม) นับเป็นคำนำหน้าเต็มเช่นกัน — ไม่เติมซ้อน, ค่าส่งตามที่เก็บ
      it("ตำบล/อำเภอ ที่สระอำแยก (U+0E4D U+0E32) จังหวัดอื่น → ไม่ซ้อน", () => {
        const subdistrict = "ต\u0E4D\u0E32บลหนองบัว"
        const city = "อ\u0E4D\u0E32เภอเมืองอุดรธานี"
        const { recipient } = toXenditPayoutRequest(
          somchai({ street_line_2: subdistrict, city, province_state: "อุดรธานี", postal_code: "41000" })
        )
        expect(recipient.address).toEqual(expect.objectContaining({ street_line_2: subdistrict, city }))
      })

      it("ทุกแถวของ dataset (toStoredArea → map): คำนำหน้าปรากฏครั้งเดียว และ body เท่ากับสูตรก่อน KYC-N1 ทุกตัวอักษร (invariant ของ recipientOf)", async () => {
        const geo = await loadThaiAddressData()
        // สูตรเดิมของ KYC-5a — snapshot ที่ค้าง processing ต้องได้ body เดิม (ไม่งั้น 409 ตอนส่งซ้ำ)
        const legacy = (area: { subdistrict: string; district: string; province: string }) => {
          const bangkok = area.province === "กรุงเทพมหานคร"
          return {
            street_line_2: `${bangkok ? "แขวง" : "ตำบล"}${area.subdistrict}`,
            city: `${bangkok ? "เขต" : "อำเภอ"}${area.district}`,
          }
        }
        const once = /^(แขวง|ตำบล)(?!แขวง|ตำบล)/
        const onceCity = /^(เขต|อำเภอ)(?!เขต|อำเภอ)/
        const failed: string[] = []
        let rows = 0
        for (const p of geo.provinces()) {
          for (const d of geo.districts(p.code)) {
            for (const s of geo.subdistricts(d.code)) {
              rows++
              const area = toStoredArea({ subdistrict: s, district: d, province: p })
              const { address } = toXenditPayoutRequest(
                somchai({ street_line_2: area.subdistrict, city: area.district, province_state: area.province })
              ).recipient
              const expected = legacy(area)
              if (
                address.street_line_2 !== expected.street_line_2 ||
                address.city !== expected.city ||
                address.province_state !== area.province ||
                !once.test(address.street_line_2 ?? "") ||
                !onceCity.test(address.city)
              ) {
                failed.push(s.code)
              }
            }
          }
        }
        expect(rows).toBeGreaterThan(7000)
        expect(failed).toEqual([])
      })
    })
  })
})

describe("banks.ts XENDIT_TH_BANK_CODES (กฎ 7)", () => {
  it("รหัสไม่ซ้ำ ขึ้นต้น TH_ มีชื่อไทย/อังกฤษ และ SWIFT 8 หรือ 11 ตัว", () => {
    const codes = XENDIT_TH_BANK_CODES.map((b) => b.code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const bank of XENDIT_TH_BANK_CODES) {
      expect(bank.code).toMatch(/^TH_[A-Z]+$/)
      expect(bank.name_th).toMatch(/[฀-๿]/)
      expect(bank.name_en).toMatch(/[A-Za-z]/)
      expect(bank.swift).toMatch(/^[A-Z0-9]{8}([A-Z0-9]{3})?$/)
    }
    expect(codes).toEqual(expect.arrayContaining(["TH_BBL", "TH_KKB", "TH_KTB", "TH_SCB", "TH_BAY", "TH_TTB"]))
  })

  it("findXenditThBank: รหัสในรายการ → entry; อื่น/ชื่อ property ของ Object → undefined", () => {
    expect(findXenditThBank("TH_SCB")?.name_th).toBe("ไทยพาณิชย์")
    expect(findXenditThBank("TH_NOPE")).toBeUndefined()
    expect(findXenditThBank("toString")).toBeUndefined()
    expect(findXenditThBank(undefined)).toBeUndefined()
  })
})

// XP-N5 (AC-394, กฎ 24): duplicate = HTTP 409 ทุก error_code (รวมไม่มีรหัส) — ไม่ใช่ status อื่น
describe("XenditPayoutError.duplicate", () => {
  const make = (status: number, error_code?: string) =>
    new XenditPayoutError("create", { kind: status === 400 ? "rejected" : "uncertain", reason: "http", status, error_code })

  it.each([[undefined], ["DUPLICATE_ERROR"], ["IDEMPOTENCY_KEY_CONFLICT"], ["SOMETHING_ELSE"]])("409 + %s → true", (code) => {
    expect(make(409, code).duplicate).toBe(true)
  })

  it.each([[400], [429], [503]])("%i → false", (status) => {
    expect(make(status, "DUPLICATE_ERROR").duplicate).toBe(false)
  })

  it("ไม่มี HTTP status (timeout) → false", () => {
    expect(new XenditPayoutError("create", { kind: "uncertain", reason: "timeout" }).duplicate).toBe(false)
  })
})
