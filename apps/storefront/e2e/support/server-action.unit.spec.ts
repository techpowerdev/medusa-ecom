import { Page, Response, Route, expect, test } from "@playwright/test"

import {
  holdStockCheck,
  isAddToCartBody,
  isCartIdActionBody,
  isCartIdOnlyBody,
  isPlaceOrderBody,
  isStockCheckAvailable,
  isStockCheckResult,
  isServerAction,
  isLoginFormBody,
  isNavCartReadBody,
  isUpdateCustomerBody,
  waitForServerAction,
} from "./server-action"

// CORE-43 (spec 01 กฎข้อ 101a, AC-137): เลือก response ของ server action ให้ถูกตัว
// หน้า PDP ยิง action อื่นเองระหว่างโหลด/หลังคลิก (เช่น ราคาตาม variant ที่ส่ง array ของ variant id) — ต้องไม่ถูกนับเป็นการเพิ่มลงตะกร้า

const fakeResponse = (method: string, headers: Record<string, string>, body: string | null, status = 200) =>
  ({
    status: () => status,
    request: () => ({ method: () => method, headers: () => headers, postData: () => body }),
  }) as unknown as Response

const ACTION = { "next-action": "40459f38" }
const PDP_PRICES = fakeResponse("POST", { "next-action": "60aed914" }, '["reg_1",["variant_A","variant_B"]]')
const AUTH_REASON = fakeResponse("POST", { "next-action": "7099c07e" }, '["$undefined","$undefined",{"fresh":true}]')
const ADD = fakeResponse("POST", ACTION, '[{"variantId":"variant_A","quantity":1,"countryCode":"th"}]')
const LOGIN = fakeResponse("POST", ACTION, '------x\r\nContent-Disposition: form-data; name="email"\r\n\r\na@example.com\r\n')

/** page ปลอม: `waitForResponse` คืน response แรกที่ predicate ยอมรับตามลำดับที่เกิด */
const fakePage = (responses: Response[]) =>
  ({
    waitForResponse: async (predicate: (r: Response) => boolean) => {
      const found = responses.find(predicate)
      if (!found) throw new Error("ไม่มี response ที่ตรงเงื่อนไข")
      return found
    },
  }) as unknown as Page

test("isServerAction: ต้องเป็น POST ที่มี header next-action", () => {
  expect(isServerAction(ADD.request())).toBe(true)
  expect(isServerAction(fakeResponse("GET", ACTION, null).request())).toBe(false)
  expect(isServerAction(fakeResponse("POST", {}, "{}").request())).toBe(false)
})

test("isAddToCartBody: รับเฉพาะ argument { variantId, quantity } ของ addToCart", () => {
  expect(isAddToCartBody('[{"variantId":"variant_A","quantity":2,"countryCode":"th"}]')).toBe(true)
  expect(isAddToCartBody('["reg_1",["variant_A","variant_B"]]')).toBe(false)
  expect(isAddToCartBody('["$undefined","$undefined",{"fresh":true}]')).toBe(false)
  expect(isAddToCartBody("------x\r\nContent-Disposition: form-data")).toBe(false)
  expect(isAddToCartBody("")).toBe(false)
})

test("waitForServerAction(isAddToCartBody): ข้าม action อื่นของ PDP ที่เกิดก่อน แล้วได้ response ของการเพิ่มลงตะกร้า", async () => {
  const res = await waitForServerAction(fakePage([PDP_PRICES, AUTH_REASON, ADD]), isAddToCartBody)
  expect(res).toBe(ADD)
})

test("waitForServerAction(body มีอีเมล): ได้ action ของฟอร์มที่ส่งอีเมลนั้น ไม่ใช่ action ตอนโหลดหน้า", async () => {
  const res = await waitForServerAction(fakePage([AUTH_REASON, LOGIN]), (body) => body.includes("a@example.com"))
  expect(res).toBe(LOGIN)
})

// EV-7d: placeOrder ส่ง country เพิ่มเป็น argument ที่ 3 — matcher ของ e2e PromptPay ต้องยังแยกจาก action อื่นของ cart เดียวกัน
test.describe("isCartIdActionBody", () => {
  const CART = "cart_1"

  for (const [name, body] of [
    ["getPromptPayState(cartId)", '["cart_1"]'],
    ["placeOrder(cartId, undefined, cc)", '["cart_1","$undefined","th"]'],
  ]) {
    test(`นับ ${name}`, () => {
      expect(isCartIdActionBody(body, CART)).toBe(true)
    })
  }

  for (const [name, body] of [
    ["syncCartAffiliate(cartId, null)", '["cart_1",null]'],
    ["syncCartAffiliate(cartId, metadata)", '["cart_1",{"aff":"x"}]'],
    ["renewPromptPaySession(cart, provider)", '[{"id":"cart_1"},"pp_promptpay_stripe"]'],
    ["cart อื่น", '["cart_2"]'],
    ["body แบบ form-data", '------x\r\nContent-Disposition: form-data; name="email"\r\n'],
  ]) {
    test(`ไม่นับ ${name}`, () => {
      expect(isCartIdActionBody(body, CART)).toBe(false)
    })
  }
})

// hotfix CORE-22 (AC-84): หน้า profile ยิง `retrieveCart(undefined, undefined, { fresh: true })` ของ nav เองหลัง hydrate
// — นับเฉพาะ `updateCustomer(body)` ของ editor ชื่อ/เบอร์โทร
test.describe("isUpdateCustomerBody", () => {
  for (const [name, body] of [
    ["updateCustomer({ phone })", '[{"phone":"0812345678"}]'],
    ["updateCustomer({ phone: null })", '[{"phone":null}]'],
    ["updateCustomer({ first_name, last_name })", '[{"first_name":"ก","last_name":"ข"}]'],
  ]) {
    test(`นับ ${name}`, () => {
      expect(isUpdateCustomerBody(body)).toBe(true)
    })
  }

  for (const [name, body] of [
    ["retrieveCart(undefined, undefined, { fresh: true }) ของ nav", '["$undefined","$undefined",{"fresh":true}]'],
    ["addToCart({ variantId, quantity })", '[{"variantId":"variant_A","quantity":1,"countryCode":"th"}]'],
    ["getPromptPayState(cartId)", '["cart_1"]'],
    ["body แบบ form-data", '------x\r\nContent-Disposition: form-data; name="email"\r\n'],
    ["body ว่าง", ""],
  ]) {
    test(`ไม่นับ ${name}`, () => {
      expect(isUpdateCustomerBody(body)).toBe(false)
    })
  }
})

// hotfix CORE-4h (AC-105): หน้า login อยู่ใน (main) มี nav → retrieveCart ของ nav ยิงหลัง hydrate ปนกับ action ของฟอร์ม login
// body จริงของ `<form action={formAction}>` (useActionState) เป็น multipart ที่ชื่อ field มี prefix `_<n>_`
test.describe("isLoginFormBody", () => {
  const EMAIL = "e2e-core6-1@example.com"
  const field = (name: string, value: string) =>
    `------x\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
  const LOGIN_FORM =
    field("_1_$ACTION_REF_1", "") + field("_1_email", EMAIL) + field("_1_password", "pw-wrong") + field("0", '[null,"$K1"]')

  test("นับ submit ของฟอร์ม login ด้วยอีเมลนั้น", () => {
    expect(isLoginFormBody(LOGIN_FORM, EMAIL)).toBe(true)
  })

  for (const [name, body] of [
    ["retrieveCart(undefined, undefined, { fresh: true }) ของ nav", '["$undefined","$undefined",{"fresh":true}]'],
    ["ฟอร์มของอีเมลอื่น", LOGIN_FORM.replace(EMAIL, "other@example.com")],
    ["อีเมลที่เป็น prefix ของอีกอีเมล", LOGIN_FORM.replace(EMAIL, `${EMAIL}.th`)],
    ["ไม่มี field password", field("_1_email", EMAIL)],
    ["body ว่าง", ""],
  ]) {
    test(`ไม่นับ ${name}`, () => {
      expect(isLoginFormBody(body, EMAIL)).toBe(false)
    })
  }
})

// CORE-91 (spec 01 กฎข้อ 147c): e2e ที่นับ action ของหน้า ไม่นับ `retrieveCart` ที่ nav ยิงเองหลัง hydrate
test("isNavCartReadBody: รับเฉพาะ retrieveCart(undefined, undefined, { fresh: true }) ของ CartDropdown", () => {
  expect(isNavCartReadBody('["$undefined","$undefined",{"fresh":true}]')).toBe(true)
  expect(isNavCartReadBody('[{"variantId":"variant_A","quantity":1,"countryCode":"th"}]')).toBe(false)
  expect(isNavCartReadBody('["cart_1","$undefined"]')).toBe(false)
  expect(isNavCartReadBody('["cart_1","$undefined",{"fresh":true}]')).toBe(false)
  expect(isNavCartReadBody('["$undefined","$undefined",{"fresh":false}]')).toBe(false)
  expect(isNavCartReadBody('[{"provider_id":"pp_promptpay"}]')).toBe(false)
  expect(isNavCartReadBody("------x\r\nContent-Disposition: form-data")).toBe(false)
  expect(isNavCartReadBody("")).toBe(false)
})

// PAY-38b1 (spec 06 กฎข้อ 38h, AC-316 (5)): holdStockCheck ค้างเฉพาะ checkCartInventory ที่ผล available — action อื่นผ่านตามปกติ
test.describe("holdStockCheck", () => {
  const CHECK_BODY = '["cart_1"]'
  const AVAILABLE = '0:{"a":"$@1","f":"","b":"x"}\n1:{"kind":"available"}\n'
  const BLOCKED = '0:{"a":"$@1","f":"","b":"x"}\n1:{"kind":"blocked","code":"INSUFFICIENT_INVENTORY"}\n'
  const POLL_PENDING = '0:{"a":"$@1","f":"","b":"x"}\n1:"pending"\n'

  type Log = string[]
  const fakeRoute = (log: Log, name: string, body: string | null, responseText = "", method = "POST") =>
    ({
      request: () => ({ method: () => method, headers: () => ({ "next-action": "abc" }), postData: () => body }),
      fetch: async () => {
        log.push(`${name}:fetch`)
        return { text: async () => responseText, headers: () => ({ "content-length": "9" }), status: () => 200 }
      },
      fulfill: async (options: { body?: string; headers?: Record<string, string> }) => {
        log.push(`${name}:fulfill`)
        expect(options.body).toBe(responseText)
        expect(options.headers?.["content-length"]).toBeUndefined()
      },
      fallback: async () => {
        log.push(`${name}:fallback`)
      },
    }) as unknown as Route

  const fakePageWithRoute = (log: Log) => {
    const state: { handler?: (route: Route) => Promise<void> } = {}
    const page = {
      route: async (_url: unknown, handler: (route: Route) => Promise<void>) => {
        state.handler = handler
      },
      unroute: async () => {
        log.push("unroute")
        state.handler = undefined
      },
    }
    return { page: page as unknown as Page, state }
  }

  test("predicate: นับเฉพาะ [cart id] ตัวเดียว; placeOrder/addToCart/syncCartAffiliate ไม่นับ", () => {
    expect(isCartIdOnlyBody(CHECK_BODY)).toBe(true)
    for (const body of [
      '["cart_1","$undefined","th"]',
      '[{"variantId":"variant_A","quantity":1,"countryCode":"th"}]',
      '["cart_1",null]',
      '["$undefined","$undefined",{"fresh":true}]',
      '["reg_1"]',
      "",
    ]) {
      expect(isCartIdOnlyBody(body), body).toBe(false)
    }
    expect(isStockCheckAvailable(AVAILABLE)).toBe(true)
    expect(isStockCheckAvailable(BLOCKED)).toBe(false)
    expect(isStockCheckAvailable(POLL_PENDING)).toBe(false)
  })

  test("isPlaceOrderBody: เฉพาะ placeOrder(cartId, undefined, cc) ไม่ใช่ checkCartInventory/poll หรือ manual ที่ส่ง metadata", () => {
    expect(isPlaceOrderBody('["cart_1","$undefined","th"]', "cart_1")).toBe(true)
    expect(isPlaceOrderBody(CHECK_BODY, "cart_1")).toBe(false)
    expect(isPlaceOrderBody('["cart_1",null,"th"]', "cart_1")).toBe(false)
    expect(isPlaceOrderBody('["cart_2","$undefined","th"]', "cart_1")).toBe(false)
  })

  test("action อื่น (placeOrder, addToCart, GET) → fallback ไม่ fetch ไม่เรียก during", async () => {
    const log: Log = []
    const { page, state } = fakePageWithRoute(log)
    let during = 0
    await holdStockCheck(page, async () => {
      during++
    })
    await state.handler!(fakeRoute(log, "placeOrder", '["cart_1","$undefined","th"]'))
    await state.handler!(fakeRoute(log, "addToCart", '[{"variantId":"variant_A","quantity":1,"countryCode":"th"}]'))
    await state.handler!(fakeRoute(log, "get", null, "", "GET"))
    expect(log).toEqual(["placeOrder:fallback", "addToCart:fallback", "get:fallback"])
    expect(during).toBe(0)
  })

  test("poll (body เดียวกัน ผล pending) และผลตรวจที่ไม่ใช่ available → ส่งต่อทันที ไม่ค้าง", async () => {
    const log: Log = []
    const { page, state } = fakePageWithRoute(log)
    let during = 0
    await holdStockCheck(page, async () => {
      during++
    })
    await state.handler!(fakeRoute(log, "poll", CHECK_BODY, POLL_PENDING))
    await state.handler!(fakeRoute(log, "blocked", CHECK_BODY, BLOCKED))
    expect(log).toEqual(["poll:fetch", "poll:fulfill", "blocked:fetch", "blocked:fulfill"])
    expect(during).toBe(0)
  })

  test("checkCartInventory ที่ available → ค้างระหว่าง during แล้วส่งผลเดิม ถอด route และ released จบ", async () => {
    const log: Log = []
    const { page, state } = fakePageWithRoute(log)
    const { released } = await holdStockCheck(page, async () => {
      log.push("during")
    })
    await state.handler!(fakeRoute(log, "check", CHECK_BODY, AVAILABLE))
    await released
    expect(log).toEqual(["check:fetch", "during", "check:fulfill", "unroute"])
  })

  // PAY-38c (spec 06 กฎข้อ 38i(9), AC-320 (ข)): ค้างผลตรวจซ้ำที่ไม่ใช่ available ได้ — poll ที่ body เดียวกันยังผ่าน
  test("isStockCheckResult: ทุกผลของ checkCartInventory แต่ไม่ใช่ poll", () => {
    expect(isStockCheckResult(AVAILABLE)).toBe(true)
    expect(isStockCheckResult(BLOCKED)).toBe(true)
    expect(isStockCheckResult('0:{"a":"$@1","f":"","b":"x"}\n1:{"kind":"failed"}\n')).toBe(true)
    expect(isStockCheckResult('0:{"a":"$@1","f":"","b":"x"}\n1:{"kind":"unauthorized"}\n')).toBe(true)
    for (const state of ["pending", "paid", "refunded", "failed", "unauthorized"]) {
      expect(isStockCheckResult(`0:{"a":"$@1","f":"","b":"x"}\n1:"${state}"\n`), state).toBe(false)
    }
  })

  test("hold: isStockCheckResult → poll ผ่านทันที, ผล blocked ค้างระหว่าง during แล้วส่งผลเดิม", async () => {
    const log: Log = []
    const { page, state } = fakePageWithRoute(log)
    const { released } = await holdStockCheck(
      page,
      async () => {
        log.push("during")
      },
      { hold: isStockCheckResult }
    )
    await state.handler!(fakeRoute(log, "poll", CHECK_BODY, POLL_PENDING))
    await state.handler!(fakeRoute(log, "blocked", CHECK_BODY, BLOCKED))
    await released
    expect(log).toEqual(["poll:fetch", "poll:fulfill", "blocked:fetch", "during", "blocked:fulfill", "unroute"])
  })

  test("during ล้ม → ยังส่งผลให้หน้า แล้ว released reject ด้วย error นั้น", async () => {
    const log: Log = []
    const { page, state } = fakePageWithRoute(log)
    const { released } = await holdStockCheck(page, async () => {
      throw new Error("ลูกค้าอื่นซื้อไม่สำเร็จ")
    })
    await state.handler!(fakeRoute(log, "check", CHECK_BODY, AVAILABLE))
    await expect(released).rejects.toThrow("ลูกค้าอื่นซื้อไม่สำเร็จ")
    expect(log).toEqual(["check:fetch", "check:fulfill", "unroute"])
  })
})
