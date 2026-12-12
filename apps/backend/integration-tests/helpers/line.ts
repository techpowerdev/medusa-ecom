// spec 11 (LINE-2): verify จำลอง `tools/line-mock/server.mjs` สำหรับ integration — เริ่มเป็น process ลูกบน port ว่าง
// เรียก `useLineMock()` ที่ระดับบนสุดของไฟล์ test (นอก medusaIntegrationTestRunner) — beforeAll ของไฟล์รันก่อน runner โหลด medusa-config
import { spawn, type ChildProcess } from "child_process"
import path from "path"

export const LINE_TEST_CHANNEL_ID = "1650000000"

const SERVER = path.resolve(__dirname, "../../../../tools/line-mock/server.mjs")

/** id_token ที่ mock รู้จัก: "mock." + base64url(JSON) — ดูหัวไฟล์ของ server.mjs */
export const lineIdToken = (payload: { sub: string; name?: string; email?: string; exp?: number; aud?: string }) =>
  `mock.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`

const startLineMock = (channelId: string) =>
  new Promise<{ baseUrl: string; child: ChildProcess }>((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER], {
      env: { PATH: process.env.PATH, LINE_MOCK_CHANNEL_ID: channelId, LINE_MOCK_PORT: "0" },
      stdio: ["ignore", "pipe", "inherit"],
    })
    child.once("error", reject)
    child.once("exit", (code) => reject(new Error(`line-mock exited with code ${code}`)))
    child.stdout!.setEncoding("utf8").once("data", (line: string) => {
      const match = /listening on (http:\/\/\S+)/.exec(line)
      if (match) resolve({ baseUrl: match[1], child })
      else reject(new Error("line-mock did not report its URL"))
    })
  })

/** ตั้ง LINE_CHANNEL_ID + LINE_API_BASE_URL ก่อน runner บูต และปิด mock หลังจบไฟล์ */
export function useLineMock(channelId = LINE_TEST_CHANNEL_ID) {
  let child: ChildProcess | undefined
  const original = { id: process.env.LINE_CHANNEL_ID, url: process.env.LINE_API_BASE_URL }
  beforeAll(async () => {
    const mock = await startLineMock(channelId)
    child = mock.child
    process.env.LINE_CHANNEL_ID = channelId
    process.env.LINE_API_BASE_URL = mock.baseUrl
  })
  afterAll(() => {
    child?.removeAllListeners("exit")
    child?.kill()
    process.env.LINE_CHANNEL_ID = original.id ?? ""
    process.env.LINE_API_BASE_URL = original.url ?? ""
  })
}
