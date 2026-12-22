// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import path from "node:path"
import { act, createElement, useLayoutEffect } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useScrollTopOnAuthSwap } from "./use-scroll-top-on-auth-swap"

// CORE-N5 (spec 01 กฎข้อ 186a, AC-492 (3)): ฟอร์ม login/สมัครถูก unmount ขณะ action pending (= สำเร็จแล้ว layout สลับเป็น dashboard
// โดยไม่ navigate) → scrollTo(0, 0) ครั้งเดียวใน cleanup ของ useLayoutEffect (ก่อน paint); unmount ตอนไม่ pending → ไม่ scroll

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const Form = ({ isPending }: { isPending: boolean }) => {
  useScrollTopOnAuthSwap(isPending)
  return createElement("form", { "data-testid": "form" })
}

// dashboard ที่มาแทนฟอร์มใน commit เดียวกัน — บันทึกจำนวนครั้งที่ scroll แล้ว ณ layout effect ตอน mount (ก่อน paint)
const Dashboard = ({ onMount }: { onMount: () => void }) => {
  useLayoutEffect(onMount, [onMount])
  return createElement("nav", { "data-testid": "account-nav" })
}

describe("useScrollTopOnAuthSwap (CORE-N5)", () => {
  let container: HTMLDivElement
  let root: Root
  const scrollTo = vi.fn()

  beforeEach(() => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    scrollTo.mockClear()
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("unmount ขณะ isPending = true → scrollTo(0, 0) 1 ครั้ง", () => {
    act(() => root.render(createElement(Form, { isPending: false })))
    act(() => root.render(createElement(Form, { isPending: true })))
    expect(scrollTo).not.toHaveBeenCalled()
    act(() => root.render(null))
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it("unmount ขณะ isPending = false (ล้ม/ยืนยันอีเมลแล้วผู้ใช้ออกจากฟอร์ม) → ไม่ scroll", () => {
    act(() => root.render(createElement(Form, { isPending: true })))
    act(() => root.render(createElement(Form, { isPending: false })))
    act(() => root.render(null))
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it("scroll เกิดใน commit เดียวกับที่ dashboard mount (ก่อน layout effect ของ dashboard — ไม่แวบ 1 frame)", () => {
    let callsAtDashboardMount = -1
    const onMount = () => {
      callsAtDashboardMount = scrollTo.mock.calls.length
    }
    act(() => root.render(createElement(Form, { isPending: true })))
    act(() => root.render(createElement(Dashboard, { onMount })))
    expect(callsAtDashboardMount).toBe(1)
  })
})

describe("login/register ใช้ hook ร่วม (CORE-N5 static)", () => {
  const read = (file: string) =>
    readFileSync(path.resolve(__dirname, "../../modules/account/components", file, "index.tsx"), "utf8")

  it.each(["login", "register"])("%s/index.tsx import useScrollTopOnAuthSwap และเรียกด้วย isPending", (file) => {
    const source = read(file)
    expect(source).toMatch(/import \{ useScrollTopOnAuthSwap \} from "@lib\/hooks\/use-scroll-top-on-auth-swap"/)
    expect(source).toMatch(/useScrollTopOnAuthSwap\(isPending\)/)
  })

  it("register/index.tsx ไม่มี window.scrollTo เอง (ห้ามสองกลไกซ้อน)", () => {
    expect(read("register")).not.toMatch(/window\.scrollTo/)
  })
})
