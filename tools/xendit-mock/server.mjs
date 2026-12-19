#!/usr/bin/env node
// Xendit payout v3 จำลอง สำหรับ CI/ทดสอบเท่านั้น (docs/spec/12-affiliate-xendit-payout.md AC-375, กฎ 11, 13; ADR-050)
// backend ชี้มาที่นี่ด้วย XENDIT_API_BASE_URL — boot guard ห้ามตั้งใน production (เว้น ALLOW_TEST_PROVIDERS=true)
// ไม่ log body ของ request/response/webhook (กฎ 17 — มีเลขบัญชี)
//
// API (ตาม https://docs.xendit.co/apidocs/create-payout-v3.md; ต้องมี `authorization: Basic base64(XENDIT_MOCK_SECRET_KEY + ":")` + `api-version: 2025-09-01`):
// - POST /v3/payouts — ตรวจ field บังคับ + จำนวนเป็นจำนวนเต็ม (ไม่งั้น 400 API_VALIDATION_ERROR `{ error_code, message, errors: [<string>] }` แบบ Xendit จริง —
//   ข้อความอ้างชื่อ field ไม่มีค่าที่ส่ง; รหัสธนาคาร SWIFT ไม่ตรวจ; ไม่บังคับ recipient.address.city/street_line_1 (รอ spec 13 KYC))
//   PromptPay (XP-N16 กฎ 39 — Xendit test mode จริง 2026-12-20): routing_type_1 MOBILE_NO/NATIONAL_ID → routing_value_1 ต้องเป็นตัวเลขล้วน
//   ("<type> routing value must contain only digits") และเท่ากับ account_number (ข้อความ PROXY_MISMATCH)
//   `idempotency-key` เดิม + body เดิม → payout เดิม; body ต่าง → 409 DUPLICATE_ERROR; ตอบ status ACCEPTED
//   ไม่มี quote_id → บังคับ source_currency + destination_currency; INDIVIDUAL บังคับ given_name + surname, BUSINESS บังคับ business_name;
//   ตรวจ enum (recipient.type, relationship, source_of_fund, purpose_code, สกุล, routing_type_1) + maxLength (ชื่อ 50, account_holder_name/reference_id 255,
//   idempotency-key 100); ยอดส่งได้ฝั่งเดียว (source_amount หรือ destination_amount) เป็นจำนวนเต็มบวก; quote_id ใดๆ → 404 DATA_NOT_FOUND (mock ไม่มี quote)
//   เพดานต่อรายการ (XP-N14 กฎ 37g — amount_limits.maximum ของ payouts_channels TH): ยอด (สตางค์) เกิน SWIFT 70,000,000 / MOBILE_NO,NATIONAL_ID 200,000,000
//   → 400 INVALID_VALUE_ERROR (ข้อความ Http400InvalidValueError_AmountTooHigh) ไม่บันทึก — XP-11 ยืนยันกับของจริง (sync 400 หรือ FAILED/DESTINATION_MAXIMUM_LIMIT)
// - GET /v3/payouts/:id — (mock บังคับ api-version ด้วยโดยตั้งใจ — docs ระบุว่าไม่บังคับสำหรับ GET; เข้มกว่าของจริง) ครั้งแรกที่อ่าน ACCEPTED จะ settle ตามเลขบัญชีทดสอบ: 121212 → FAILED/INVALID_DESTINATION,
//   999999 → FAILED/REJECTED_BY_CHANNEL, 98018521 → FAILED/TRANSFER_ERROR, 123456 → FAILED/TEMPORARY_TRANSFER_ERROR, ยอดเกิน balance → FAILED/INSUFFICIENT_BALANCE, อื่น → SUCCEEDED
// - GET /v3/payouts?reference_id=… → 404 DATA_NOT_FOUND (Xendit ไม่มี endpoint ค้นด้วย reference)
// endpoint ควบคุม (ไม่มี auth):
// - POST /__control/config { webhook_url?, callback_token?, balance? (สตางค์; null = ไม่จำกัด) }
// - POST /__control/payouts/:id/status { status, failure_code?, webhook? (ค่าเริ่มต้น true), token?, event? } — ตั้งสถานะ (คงไว้ ไม่ settle อีก)
//   แล้วยิง webhook v3 `{ event, business_id, created, data: payout }` ไป webhook_url พร้อม `x-callback-token` → ตอบ `{ payout, webhook: { status } | { error } | null }`
// - POST /__control/fail-next { when: "after"|"before" (ค่าเริ่มต้น after), status?, delay_ms?, on: "create"|"get"|"any" (ค่าเริ่มต้น create), error_code? }
//   ใช้กับ request ถัดไปหนึ่งครั้ง; after = บันทึก payout แล้วค่อยหน่วง/ล้ม (จำลอง "Xendit รับแล้วแต่เราไม่ได้คำตอบ")
// - GET /__control/stats → { creates: { [idempotency-key]: จำนวน POST ที่ได้รับ }, total_creates, gets, payouts }
// - GET /__control/payouts?reference_id= → { payouts } · POST /__control/reset { keep_webhook? } (true = คง webhook_url/callback_token)
// - จำลอง timeout: fail-next { delay_ms } มากกว่า timeout ของ client (ตั้งให้สั้นใน test ผ่าน XENDIT_HTTP_TIMEOUT_MS ของ XP-1 — ค่าเริ่มต้น 15 วิ)
//
// env: XENDIT_MOCK_SECRET_KEY (ค่าเดียวกับ XENDIT_SECRET_KEY ของ backend), XENDIT_MOCK_CALLBACK_TOKEN (= XENDIT_WEBHOOK_TOKEN),
//      XENDIT_MOCK_WEBHOOK_URL (ไม่บังคับ), XENDIT_MOCK_PORT (ค่าเริ่มต้น 4301; 0 = port ว่างใดก็ได้)
// เริ่มแล้วพิมพ์บรรทัดเดียว `xendit-mock listening on http://127.0.0.1:<port>` ทาง stdout
import { randomUUID } from "node:crypto"
import { createServer } from "node:http"

const API_VERSION = "2025-09-01"
const BUSINESS_ID = "xendit-mock-business"
const port = Number(process.env.XENDIT_MOCK_PORT ?? 4301)
const secretKey = process.env.XENDIT_MOCK_SECRET_KEY ?? process.env.XENDIT_SECRET_KEY ?? ""
const defaults = () => ({
  webhook_url: process.env.XENDIT_MOCK_WEBHOOK_URL ?? null,
  callback_token: process.env.XENDIT_MOCK_CALLBACK_TOKEN ?? process.env.XENDIT_WEBHOOK_TOKEN ?? "",
  balance: null,
})
const CURRENCIES = ["USD", "SGD", "IDR", "PHP", "MYR", "THB", "VND", "HKD", "MXN", "CNY", "KRW", "AUD", "EUR"]
const TEST_ACCOUNTS = {
  98018521: "TRANSFER_ERROR",
  121212: "INVALID_DESTINATION",
  999999: "REJECTED_BY_CHANNEL",
  123456: "TEMPORARY_TRANSFER_ERROR",
}
const ERROR_CODES = {
  400: "API_VALIDATION_ERROR",
  401: "INVALID_API_KEY",
  403: "REQUEST_FORBIDDEN_ERROR",
  404: "DATA_NOT_FOUND",
  409: "DUPLICATE_ERROR",
  429: "RATE_LIMIT_EXCEEDED",
}
const EVENTS = {
  SUCCEEDED: "v3_payout.succeeded",
  FAILED: "v3_payout.failed",
  CANCELLED: "v3_payout.failed",
  EXPIRED: "v3_payout.failed",
  REVERSED: "v3_payout.reversed",
  REJECTED: "v3_payout.rejected",
  COMPLIANCE_REJECTED: "v3_payout.rejected",
  PENDING_COMPLIANCE_ASSESSMENT: "v3_payout.pending_compliance",
}
const STATUSES = new Set(["ACCEPTED", "PENDING_COMPLIANCE_ASSESSMENT", "ROUTING", "REQUESTED", "READY", "LOCKED", ...Object.keys(EVENTS)])
const REQUIRED = [
  "reference_id",
  "recipient.type",
  "recipient.relationship",
  "recipient.address",
  "recipient.account_details.currency",
  "recipient.account_details.account_country",
  "recipient.account_details.account_holder_name",
  "recipient.account_details.account_number",
  "recipient.account_details.routing_type_1",
  "recipient.account_details.routing_value_1",
  "payout_details",
  "source_of_fund",
  "purpose_code",
]
// enum ตาม OpenAPI ของ create-payout-v3 (ตรวจชนิด routing เท่านั้น — ค่า routing_value/รหัสธนาคารไทยรอ XP-11)
const ENUMS = {
  "recipient.type": ["INDIVIDUAL", "BUSINESS"],
  "recipient.relationship": [
    "BRANCH_REPRESENTATIVE_OFFICE", "BUSINESS_PARTNER", "CHILDREN", "CREDITOR", "CUSTOMER", "DEBTOR", "EMPLOYEE", "EX_SPOUSE",
    "FRANCHISEE_FRANCHISOR", "GRANDPARENTS", "HOLDING_COMPANY", "MAID", "OWNSELF", "PARENTS", "RELATIVE", "SIBLING", "SPOUSE",
    "SUBSIDIARY_COMPANY", "SUPPLIER", "FRIEND", "GOVERNMENT_BODY", "EDUCATION_INSTITUTION", "NON_GOVERNMENT_BODY", "OTHER",
  ],
  source_of_fund: ["INVESTMENT", "PERSONAL_SAVINGS", "BUSINESS_REVENUE", "LEGACY", "BUSINESS_ARRANGEMENT", "LOAN", "SALARY", "OTHER"],
  purpose_code: [
    "SELF", "FAMILY", "EDUCATION", "MEDICAL", "HOTEL", "TRAVEL", "UTILITIES", "LOAN_REPAYMENT", "TAX_PAYMENT", "RESIDENCE_PURCHASE",
    "RESIDENCE_RENT", "INSURANCE", "MUTUAL_FUND", "SHARES_INVESTMENT", "DONATION", "ADVERTISING", "ROYALTY_FEES", "BROKER_FEES",
    "ADVISORS", "OFFICE", "CONSTRUCTION", "SHIPMENT", "EXPORT", "DELIVERY", "TRADES", "SALARY", "REFUND", "OTHER",
  ],
  "payout_details.source_currency": CURRENCIES,
  "payout_details.destination_currency": CURRENCIES,
  "recipient.account_details.routing_type_1": [
    "SWIFT", "IBAN", "SORT_CODE", "ABA", "BSB", "WALLET", "CLABE", "MOBILE_NO", "BUSINESS_REG_NO", "NATIONAL_ID",
  ],
}
const MAX_LENGTH = {
  reference_id: 255,
  "recipient.business_name": 50,
  "recipient.given_name": 50,
  "recipient.surname": 50,
  "recipient.account_details.account_holder_name": 255,
}

// เพดานยอดต่อรายการตาม routing_type_1 (สตางค์) — กฎ 37g
const MAXIMUM_AMOUNT = { SWIFT: 70_000_000, MOBILE_NO: 200_000_000, NATIONAL_ID: 200_000_000 }
const AMOUNT_TOO_HIGH =
  "The transfer amount requested is higher than the prescribed maximum for the region. Amend the transfer amount before retrying."

// ข้อความจริงของ Xendit test mode (2026-12-20) สำหรับ proxy routing (PromptPay) — กฎ 39
const PROXY_ROUTING_TYPES = ["MOBILE_NO", "NATIONAL_ID"]
const PROXY_MISMATCH =
  "recipient.account_details.account_number must match recipient.account_details.routing_value_1 for proxy routing types when provided"

let state
const reset = ({ keep_webhook = false } = {}) => {
  const config = defaults()
  if (keep_webhook && state) Object.assign(config, { webhook_url: state.config.webhook_url, callback_token: state.config.callback_token })
  state = { config, payouts: new Map(), byKey: new Map(), creates: {}, totalCreates: 0, gets: 0, failNext: null }
}
reset()

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pick = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj)
const canonical = (v) =>
  Array.isArray(v)
    ? `[${v.map(canonical).join(",")}]`
    : v && typeof v === "object"
      ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`
      : JSON.stringify(v)

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(body))
}
const error = (res, status, code = ERROR_CODES[status] ?? "SERVER_ERROR", extra = {}) =>
  send(res, status, { error_code: code, message: `xendit-mock ${code}`, ...extra })

// คืนรายการข้อความ error (string) แบบ errors[] ของ Xendit — อ้างชื่อ field เท่านั้น ไม่ใส่ค่าที่ส่งมา
function validate(body) {
  if (!body || typeof body !== "object") return ["body must be an object"]
  const missing = (p) => {
    const v = pick(body, p)
    return v === undefined || v === null || v === ""
  }
  const required = [...REQUIRED]
  const type = pick(body, "recipient.type")
  if (type === "INDIVIDUAL") required.push("recipient.given_name", "recipient.surname")
  if (type === "BUSINESS") required.push("recipient.business_name")
  const details = body.payout_details ?? {}
  // ไม่มี quote_id → ต้องมีสกุลทั้งสองฝั่ง (ห้ามเติมค่าให้เอง)
  if (details.quote_id === undefined) required.push("payout_details.source_currency", "payout_details.destination_currency")
  const errors = required.filter(missing).map((p) => `${p} is required`)
  for (const [p, values] of Object.entries(ENUMS))
    if (!missing(p) && !values.includes(pick(body, p))) errors.push(`${p} must be one of the allowed values`)
  for (const [p, max] of Object.entries(MAX_LENGTH)) {
    const v = pick(body, p)
    if (v !== undefined && (typeof v !== "string" || v.length > max)) errors.push(`${p} must be a string of at most ${max} characters`)
  }
  const account = body.recipient?.account_details ?? {}
  if (PROXY_ROUTING_TYPES.includes(account.routing_type_1) && !missing("recipient.account_details.routing_value_1")) {
    if (typeof account.routing_value_1 !== "string" || !/^\d+$/.test(account.routing_value_1))
      errors.push(`${account.routing_type_1} routing value must contain only digits`)
    else if (account.account_number !== undefined && account.account_number !== account.routing_value_1) errors.push(PROXY_MISMATCH)
  }
  if (details.quote_id !== undefined) return errors
  const amounts = ["source_amount", "destination_amount"].filter((k) => details[k] !== undefined)
  if (amounts.length !== 1) errors.push("payout_details must contain exactly one of source_amount or destination_amount")
  for (const k of amounts)
    if (!Number.isSafeInteger(details[k]) || details[k] <= 0) errors.push(`payout_details.${k} must be a positive integer`)
  return errors
}

function settle(payout) {
  if (payout.pinned || payout.status !== "ACCEPTED") return
  const failure =
    TEST_ACCOUNTS[payout.recipient.account_details.account_number] ??
    (state.config.balance !== null && payout.destination_amount > state.config.balance ? "INSUFFICIENT_BALANCE" : null)
  if (failure) Object.assign(payout, { status: "FAILED", failure_code: failure })
  else {
    payout.status = "SUCCEEDED"
    if (state.config.balance !== null) state.config.balance -= payout.destination_amount
  }
  payout.updated = new Date().toISOString()
}

const view = ({ pinned, ...payout }) => payout

function takeFailure(kind) {
  const f = state.failNext
  if (!f || (f.on !== "any" && f.on !== kind)) return null
  state.failNext = null
  return f
}

async function applyFailure(res, f) {
  if (f.delay_ms) await sleep(f.delay_ms)
  if (f.status) {
    error(res, f.status, f.error_code)
    return true
  }
  return false
}

async function createPayout(req, res, raw) {
  const key = req.headers["idempotency-key"]
  if (key) state.creates[key] = (state.creates[key] ?? 0) + 1
  state.totalCreates += 1
  const failure = takeFailure("create")
  if (failure && failure.when === "before" && (await applyFailure(res, failure))) return
  let body
  try {
    body = JSON.parse(raw)
  } catch {
    return error(res, 400, "API_VALIDATION_ERROR", { errors: ["body must be valid JSON"] })
  }
  if (key && key.length > 100)
    return error(res, 400, "API_VALIDATION_ERROR", { errors: ["idempotency-key must be at most 100 characters"] })
  const invalid = validate(body)
  if (invalid.length) return error(res, 400, "API_VALIDATION_ERROR", { errors: invalid })
  // mock ไม่มี Create Quote → quote_id ใดๆ = ไม่พบ (แบบ Http404DataNotFound_QuoteId)
  if (body.payout_details.quote_id !== undefined) return error(res, 404, "DATA_NOT_FOUND")
  const maximum = MAXIMUM_AMOUNT[body.recipient.account_details.routing_type_1]
  const amount = body.payout_details.destination_amount ?? body.payout_details.source_amount
  if (maximum !== undefined && amount > maximum)
    return send(res, 400, { error_code: "INVALID_VALUE_ERROR", message: AMOUNT_TOO_HIGH })
  let payout
  const existing = key ? state.byKey.get(key) : undefined
  if (existing) {
    if (existing.fingerprint !== canonical(body)) return error(res, 409, "DUPLICATE_ERROR")
    payout = state.payouts.get(existing.id)
  } else {
    const now = new Date().toISOString()
    const details = body.payout_details
    payout = {
      payout_id: `po-${randomUUID()}`,
      status: "ACCEPTED",
      reference_id: body.reference_id,
      type: "B2C",
      source_currency: details.source_currency,
      source_amount: details.source_amount ?? details.destination_amount,
      destination_currency: details.destination_currency,
      destination_amount: details.destination_amount ?? details.source_amount,
      sender: { type: "BUSINESS", business_name: "xendit-mock" },
      recipient: body.recipient,
      source_of_fund: body.source_of_fund,
      purpose_code: body.purpose_code,
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
      created: now,
      updated: now,
      estimated_arrival_time: now,
      business_id: BUSINESS_ID,
    }
    state.payouts.set(payout.payout_id, payout)
    if (key) state.byKey.set(key, { id: payout.payout_id, fingerprint: canonical(body) })
  }
  if (failure && failure.when !== "before" && (await applyFailure(res, failure))) return
  return send(res, 200, view(payout))
}

async function getPayout(res, id) {
  state.gets += 1
  const failure = takeFailure("get")
  if (failure && (await applyFailure(res, failure))) return
  const payout = id ? state.payouts.get(id) : undefined
  if (!payout) return error(res, 404, "DATA_NOT_FOUND")
  settle(payout)
  return send(res, 200, view(payout))
}

async function deliverWebhook(payout, { token, event }) {
  if (!state.config.webhook_url) return null
  try {
    const r = await fetch(state.config.webhook_url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-callback-token": token ?? state.config.callback_token },
      body: JSON.stringify({ event, business_id: BUSINESS_ID, created: new Date().toISOString(), data: view(payout) }),
      signal: AbortSignal.timeout(30_000),
    })
    await r.arrayBuffer()
    return { status: r.status }
  } catch (e) {
    return { error: e instanceof Error ? e.name : "webhook_failed" }
  }
}

async function setStatus(res, id, input) {
  const payout = state.payouts.get(id)
  if (!payout) return error(res, 404, "DATA_NOT_FOUND")
  if (!STATUSES.has(input.status)) return error(res, 400, "API_VALIDATION_ERROR", { errors: [{ path: "status" }] })
  payout.status = input.status
  payout.pinned = true
  payout.updated = new Date().toISOString()
  if (input.failure_code) payout.failure_code = input.failure_code
  else if (!["FAILED", "REVERSED"].includes(input.status)) delete payout.failure_code
  const event = input.event ?? EVENTS[input.status]
  const webhook = input.webhook === false || !event ? null : await deliverWebhook(payout, { token: input.token, event })
  return send(res, 200, { payout: view(payout), webhook })
}

function authorized(req) {
  const expected = `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`
  return Boolean(secretKey) && req.headers.authorization === expected
}

async function route(req, res, raw) {
  const url = new URL(req.url, "http://localhost")
  const parts = url.pathname.split("/").filter(Boolean)
  const json = () => (raw ? JSON.parse(raw) : {})

  if (parts[0] === "__control") {
    const path = parts.slice(1).join("/")
    if (req.method === "POST" && path === "reset") return reset(json()), send(res, 200, { ok: true })
    if (req.method === "POST" && path === "config") {
      const input = json()
      for (const k of ["webhook_url", "callback_token", "balance"]) if (k in input) state.config[k] = input[k]
      return send(res, 200, { ok: true })
    }
    if (req.method === "POST" && path === "fail-next") {
      const { when = "after", on = "create", status, delay_ms, error_code } = json()
      state.failNext = { when, on, status, delay_ms, error_code }
      return send(res, 200, { ok: true })
    }
    if (req.method === "GET" && path === "stats")
      return send(res, 200, { creates: state.creates, total_creates: state.totalCreates, gets: state.gets, payouts: state.payouts.size })
    if (req.method === "GET" && path === "payouts") {
      const ref = url.searchParams.get("reference_id")
      return send(res, 200, { payouts: [...state.payouts.values()].filter((p) => p.reference_id === ref).map(view) })
    }
    if (req.method === "POST" && parts[1] === "payouts" && parts[3] === "status" && parts.length === 4)
      return setStatus(res, decodeURIComponent(parts[2]), json())
    return error(res, 404, "NOT_FOUND")
  }

  if (parts[0] !== "v3" || parts[1] !== "payouts" || parts.length > 3) return error(res, 404, "NOT_FOUND")
  if (!authorized(req)) return error(res, 401, "INVALID_API_KEY")
  if (req.headers["api-version"] !== API_VERSION) return error(res, 400, "API_VALIDATION_ERROR", { errors: [{ path: "api-version" }] })
  if (req.method === "POST" && parts.length === 2) return createPayout(req, res, raw)
  if (req.method === "GET") return getPayout(res, parts[2])
  return error(res, 404, "NOT_FOUND")
}

const server = createServer((req, res) => {
  let raw = ""
  req.setEncoding("utf8")
  req.on("data", (chunk) => {
    raw += chunk
  })
  req.on("end", () => {
    route(req, res, raw).catch(() => {
      if (!res.headersSent) error(res, 500, "SERVER_ERROR")
    })
  })
})

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`xendit-mock listening on http://127.0.0.1:${server.address().port}\n`)
})

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
