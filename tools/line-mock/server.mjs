#!/usr/bin/env node
// verify จำลองของ LINE สำหรับ CI/ทดสอบเท่านั้น (docs/spec/11-line-login.md กฎ 5, Test plan; ADR-048 D2)
// ทำแค่ `POST /oauth2/v2.1/verify` (form: id_token, client_id) ตอบแบบ endpoint จริงของ LINE
// backend ชี้มาที่นี่ด้วย LINE_API_BASE_URL — boot guard ห้ามตั้งใน production (เว้น ALLOW_TEST_PROVIDERS=true)
//
// id_token ของ mock = "mock." + base64url(JSON) — JSON: { sub (บังคับ), name?, picture?, email?, exp? (unix วินาที; ไม่ใส่ = อีก 1 ชม.), aud? (ไม่ใส่ = client_id) }
// ตอบ 400 { error: "invalid_request", error_description } เมื่อ: รูปแบบผิด / client_id ไม่ตรง LINE_MOCK_CHANNEL_ID / aud ไม่ตรง client_id / exp ผ่านแล้ว
//
// env: LINE_MOCK_CHANNEL_ID (ค่าเดียวกับ LINE_CHANNEL_ID ของ backend), LINE_MOCK_PORT (ค่าเริ่มต้น 4010; 0 = port ว่างใดก็ได้)
// เริ่มแล้วพิมพ์บรรทัดเดียว `line-mock listening on http://127.0.0.1:<port>` ทาง stdout
import { createServer } from "node:http"

const channelId = process.env.LINE_MOCK_CHANNEL_ID ?? process.env.LINE_CHANNEL_ID ?? ""
const port = Number(process.env.LINE_MOCK_PORT ?? 4010)
const PREFIX = "mock."

const reject = (res, description) => send(res, 400, { error: "invalid_request", error_description: description })

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(body))
}

function decode(idToken) {
  if (typeof idToken !== "string" || !idToken.startsWith(PREFIX)) return null
  try {
    const payload = JSON.parse(Buffer.from(idToken.slice(PREFIX.length), "base64url").toString("utf8"))
    return payload && typeof payload.sub === "string" && payload.sub ? payload : null
  } catch {
    return null
  }
}

function verify(params, res) {
  const clientId = params.get("client_id")
  if (!clientId || !channelId || clientId !== channelId) return reject(res, "Invalid client_id.")
  const payload = decode(params.get("id_token"))
  if (!payload) return reject(res, "Invalid IdToken.")
  const now = Math.floor(Date.now() / 1000)
  const aud = payload.aud ?? clientId
  if (aud !== clientId) return reject(res, "Invalid IdToken Audience.")
  const exp = payload.exp ?? now + 3600
  if (exp <= now) return reject(res, "IdToken expired.")
  const body = { iss: "https://access.line.me", sub: payload.sub, aud, exp, iat: now, amr: ["linesso"] }
  for (const key of ["name", "picture", "email"]) {
    if (payload[key] !== undefined) body[key] = payload[key]
  }
  return send(res, 200, body)
}

const server = createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/oauth2/v2.1/verify") return send(res, 404, { error: "not_found" })
  let raw = ""
  req.setEncoding("utf8")
  req.on("data", (chunk) => {
    raw += chunk
  })
  req.on("end", () => verify(new URLSearchParams(raw), res))
})

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`line-mock listening on http://127.0.0.1:${server.address().port}\n`)
})

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
