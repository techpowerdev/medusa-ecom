import type { LiffClient } from "./liff-client"

// LINE-6a (spec 11 กฎ 12h, Test plan; ADR-048 D5 ข2): LIFF จำลองสำหรับ e2e — ถูกเลือกตอน build เมื่อ `NEXT_PUBLIC_LIFF_STUB=true` เท่านั้น
// พฤติกรรมอ่านจาก `window.__LIFF_STUB__` ที่ Playwright ตั้งด้วย `addInitScript` (e2e/support/line.ts); สถานะ + การเรียกเก็บใน sessionStorage
// ให้คงอยู่ข้าม navigation ของ `login` — ถ้าหลุดไป production: ไม่มี `__LIFF_STUB__` → ไม่มี id_token → ล็อกอินด้วย LINE ไม่ได้ (backend verify กับ LINE เสมอ)

type LiffStubConfig = {
  inClient?: boolean
  idToken?: string | null
  login?: "success" | "cancel"
}

type StubState = { loggedIn?: boolean; calls: { name: string; args: unknown[] }[] }

const STATE_KEY = "__liff_stub_state__"

const config = (): LiffStubConfig =>
  (window as unknown as { __LIFF_STUB__?: LiffStubConfig }).__LIFF_STUB__ ?? {}

const readState = (): StubState => JSON.parse(sessionStorage.getItem(STATE_KEY) ?? '{"calls":[]}')

const writeState = (state: StubState) => sessionStorage.setItem(STATE_KEY, JSON.stringify(state))

const record = (name: string, args: unknown[], update: Partial<StubState> = {}) => {
  const state = readState()
  writeState({ ...state, ...update, calls: [...state.calls, { name, args }] })
}

const loggedIn = () => readState().loggedIn ?? config().inClient === true

export const liffStub = {
  init: async (...args: Parameters<LiffClient["init"]>) => {
    record("init", [args[0]])
  },
  isInClient: () => config().inClient === true,
  isLoggedIn: () => loggedIn(),
  getIDToken: () => (loggedIn() ? (config().idToken ?? null) : null),
  login: (...args: Parameters<LiffClient["login"]>) => {
    const ok = config().login !== "cancel"
    record("login", [args[0]], ok ? { loggedIn: true } : {})
    window.location.assign(args[0]?.redirectUri ?? window.location.href)
  },
  logout: () => {
    record("logout", [], { loggedIn: false })
  },
} as unknown as LiffClient
