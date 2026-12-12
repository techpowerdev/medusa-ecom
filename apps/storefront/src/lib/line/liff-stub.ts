import type { LiffClient } from "./liff-client"

// LINE-6a (spec 11 กฎ 12h, Test plan; ADR-048 D5 ข2): LIFF จำลองสำหรับ e2e — ถูกเลือกตอน build เมื่อ `NEXT_PUBLIC_LIFF_STUB=true` เท่านั้น
// พฤติกรรมอ่านจาก `window.__LIFF_STUB__` ที่ Playwright ตั้งด้วย `addInitScript` (e2e/support/line.ts); สถานะ + การเรียกเก็บใน sessionStorage
// ให้คงอยู่ข้าม navigation ของ `login` — ถ้าหลุดไป production: ไม่มี `__LIFF_STUB__` → ไม่มี id_token → ล็อกอินด้วย LINE ไม่ได้ (backend verify กับ LINE เสมอ)
// LINE-6c: `init` จำลอง secondary redirect ของ SDK (URL มี `liff.state` → ไป endpoint + path — กฎ 12a) และ `getFriendship` (กฎ 15)

type LiffStubConfig = {
  inClient?: boolean
  idToken?: string | null
  login?: "success" | "cancel"
  /** ผลของ liff.getFriendship: ค่า = resolve ค่านั้น (ไม่ตั้ง = `{ friendFlag: false }`), "throw" = reject, "hang" = ไม่ตอบเลย */
  friendship?: { friendFlag: unknown } | "throw" | "hang"
  /** true = secondary redirect ของ init รอจน e2e ตั้ง `window.__LIFF_STUB_RELEASE__ = true` (ตรวจหน้า line-loading ก่อนถูกพาไป) */
  holdRedirect?: boolean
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

/**
 * secondary redirect ของ `liff.init` (ตาม `@liff/init` 2.32.0): endpoint (`/th`) + path ใน `liff.state` (ตัด `//` แรกออกหนึ่งครั้ง)
 * + query/hash ของ `liff.state`; origin เดิมเสมอ
 */
const secondaryRedirectUrl = (state: string) => {
  const target = new URL(`${window.location.origin}${state.startsWith("/") ? "" : "/"}${state}`)
  const endpoint = window.location.pathname.replace(/\/$/, "")
  const pathname = `${endpoint}${target.pathname}`.replace("//", "/")
  return `${window.location.origin}${pathname}${target.search}${target.hash}`
}

export const liffStub = {
  init: async (...args: Parameters<LiffClient["init"]>) => {
    record("init", [args[0]])
    const state = new URLSearchParams(window.location.search).get("liff.state")
    if (state !== null) {
      const released = () => (window as unknown as { __LIFF_STUB_RELEASE__?: boolean }).__LIFF_STUB_RELEASE__ === true
      while (config().holdRedirect && !released()) await new Promise((resolve) => setTimeout(resolve, 50))
      window.location.replace(secondaryRedirectUrl(state))
      // SDK จริงไม่ resolve ระหว่างพาไปหน้าอื่น
      await new Promise(() => {})
    }
  },
  isInClient: () => config().inClient === true,
  isLoggedIn: () => loggedIn(),
  getIDToken: () => (loggedIn() ? (config().idToken ?? null) : null),
  getFriendship: async () => {
    const friendship = config().friendship ?? { friendFlag: false }
    record("getFriendship", [])
    if (friendship === "throw") throw new Error("liff stub: getFriendship failed")
    if (friendship === "hang") return new Promise(() => {})
    return friendship
  },
  login: (...args: Parameters<LiffClient["login"]>) => {
    const ok = config().login !== "cancel"
    record("login", [args[0]], ok ? { loggedIn: true } : {})
    window.location.assign(args[0]?.redirectUri ?? window.location.href)
  },
  logout: () => {
    record("logout", [], { loggedIn: false })
  },
} as unknown as LiffClient
