// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { loginPathForReturn } from "@lib/util/login-return"

// GB-N33 (spec 04 กฎข้อ 85, AC-691): ไม่ login กด `group-create-team-button` → หน้า login พร้อม `return_to` = path ของหน้าที่กด
// (หน้าแรก `/<cc>` หรือหน้ารายการกลุ่ม `/<cc>/group-buy/<id>`) ตามกลไก CORE-30/CORE-103 (`loginPathForReturn` + `safeReturnTo`)
// render component จริง mock เฉพาะ server action + router/pathname
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const createGroupBuyTeam = vi.fn()
const push = vi.fn()
let pathname = "/th"
vi.mock("@lib/data/group-buy", () => ({ createGroupBuyTeam: (...a: unknown[]) => createGroupBuyTeam(...a) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => pathname,
}))

import CreateTeamButton from "@modules/home/components/campaigns/create-team-button"

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.clearAllMocks()
  createGroupBuyTeam.mockResolvedValue({ error: "unauthorized" })
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const clickCreate = async () => {
  await act(async () => root.render(<CreateTeamButton campaignId="gbc_1" countryCode="th" />))
  await act(async () => container.querySelector<HTMLButtonElement>('[data-testid="group-create-team-button"]')!.click())
}

describe("AC-691 (GB-N33, กฎข้อ 85): unauthorized → login แล้วกลับหน้าที่กด", () => {
  it("หน้ารายการกลุ่ม /th/group-buy/<id> → return_to = path นั้น (เดิมกลับ /th)", async () => {
    pathname = "/th/group-buy/gbc_1"
    await clickCreate()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith(loginPathForReturn("th", "/th/group-buy/gbc_1"))
  })

  it("หน้าแรก /th → return_to = /th (พฤติกรรม CORE-30 เดิม)", async () => {
    pathname = "/th"
    await clickCreate()
    expect(push).toHaveBeenCalledWith(loginPathForReturn("th", "/th"))
  })

  it("path ที่ safeReturnTo ไม่รับ (หน้า auth) → return_to = หน้าแรก /th แทน", async () => {
    pathname = "/th/account"
    await clickCreate()
    expect(push).toHaveBeenCalledWith(loginPathForReturn("th", "/th"))
  })

  it("ไม่สร้างทีมให้อัตโนมัติ — เรียก action ครั้งเดียวต่อการกด และปุ่มคง disabled จนเปลี่ยนหน้า", async () => {
    pathname = "/th/group-buy/gbc_1"
    await clickCreate()
    expect(createGroupBuyTeam).toHaveBeenCalledTimes(1)
    expect(container.querySelector<HTMLButtonElement>('[data-testid="group-create-team-button"]')!.disabled).toBe(true)
  })
})
