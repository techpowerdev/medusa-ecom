import crypto from "node:crypto"

import type { APIRequestContext, Page } from "@playwright/test"

import { fillAffiliateRegisterForm, pickAddress } from "./support/affiliate-register-form"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, publishableKey } from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { THAI } from "./support/thai-text"

// KYC-6b (spec 13 AC-422, AC-423, AC-435; คำตัดสินข้อ 21): หน้าสมัคร affiliate `/th/affiliate/register` — ฟอร์มต้นแบบทุกช่อง,
// ค้นที่อยู่ใน browser (ไม่มี request ที่มีคำค้น), ข้อมูลที่อยู่โหลดเป็น chunk แยกตอน idle เฉพาะหน้าที่มีฟอร์มที่อยู่
// ข้อมูลปลอมทั้งหมด (กฎ 13); title ของ step/ข้อความ expect ไม่มีค่าที่กรอก (spec 07 กฎ 30d4)
// ข้อ "admin API GET …/payee" ของ AC-423: ตรวจผ่าน `GET /admin/affiliate/affiliates/:id/payee` (route ของ KYC-7a — KYC-7b1 เลิกอ่าน DB ตรง)
test.use({ evidenceTarget: { feature: "affiliate-payee", taskId: "KYC-6b" } })

const LOGIN_PATH = `/${CC}/affiliate/login`
const REGISTER_PATH = `/${CC}/affiliate/register`
const ADDRESS_SAMPLE = "พระบรมมหาราชวัง"

const uniqueCode = (prefix: string) => `${prefix}-${Date.now().toString(36)}${crypto.randomInt(1e6)}`
const secret = () => crypto.randomBytes(12).toString("hex")

async function storeGet<T>(request: APIRequestContext, path: string): Promise<T> {
  const pk = await publishableKey(request, await adminHeaders(request))
  const res = await request.get(`${BACKEND_URL}${path}`, { headers: { "x-publishable-api-key": pk } })
  expect(res.status(), path).toBe(200)
  return (await res.json()) as T
}

type AdminPayee = {
  address: { province: string; district: string; subdistrict: string; postal_code: string; manual: boolean }
  bank: { bank_code: string }
  terms_version: string
  terms_user_agent: string | null
}

/** profile ของ affiliate ที่ code นี้ผ่าน admin API (`q` ค้นอีเมล `<code>@example.com` แล้วเลือก code ตรงตัว) — ไม่มีแถว (body เดิม: กฎ 18a) → null */
async function profileOf(request: APIRequestContext, code: string): Promise<AdminPayee | null> {
  const headers = await adminHeaders(request)
  const list = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates`, { headers, params: { q: code, limit: 200 } })
  expect(list.status(), "admin ค้น affiliate").toBe(200)
  const affiliate = ((await list.json()) as { affiliates: { id: string; code: string }[] }).affiliates.find((a) => a.code === code)
  expect(affiliate, "พบ affiliate ที่สมัคร").toBeTruthy()
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates/${affiliate!.id}/payee`, { headers })
  expect(res.status(), "admin GET payee").toBe(200)
  return ((await res.json()) as { payee: AdminPayee | null }).payee
}

/**
 * นับ request ของ server action สมัคร (POST ที่มี Next-Action ไปหน้าสมัคร) และเก็บ body ผ่าน page.route แบบ continue
 * `hold` = รอ promise นี้ก่อนปล่อย action ไป server (ให้ตรวจสถานะปุ่มระหว่างส่งได้แน่นอน — review #922 nit 3)
 * KYC-6c1: หลังสมัครหน้าเดียวกันยิง action อัปเอกสาร (part `kind`/`file`) และปิดขั้น — นับเฉพาะ action สมัคร (มี part `first_name`)
 */
const isRegisterBody = (body: string) => /name="_\d+_first_name"/.test(body)

async function trackRegisterActions(page: Page, hold?: Promise<void>) {
  const bodies: string[] = []
  await page.route(`**${REGISTER_PATH}`, async (route) => {
    const req = route.request()
    if (isServerAction(req, isRegisterBody)) {
      bodies.push(req.postData() ?? "")
      if (hold) await hold
    }
    await route.continue()
  })
  return bodies
}

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test.describe(`AC-422 ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test("ลิงก์จากหน้า login, ชื่อ/นามสกุลสองช่อง, error ใต้ช่องโดยไม่ส่ง, อีเมลติดต่อว่าง, ตัวเลือกธนาคารจาก backend, ลิงก์ข้อตกลง", async ({
      page,
      request,
      step,
      evidence,
    }) => {
      const actions = await trackRegisterActions(page)

      await step("/th/affiliate/login มี affiliate-register-link → /th/affiliate/register", async () => {
        await page.goto(LOGIN_PATH)
        await page.getByTestId("affiliate-register-link").click()
        await expect.poll(() => new URL(page.url()).pathname).toBe(REGISTER_PATH)
        await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
      })

      await step("ชื่อ/นามสกุลเป็นสองช่องแยก มี label ไทยและเครื่องหมายบังคับ; อีเมลติดต่อว่างตอนเปิดหน้า", async () => {
        for (const id of ["affiliate-payee-first-name", "affiliate-payee-last-name"]) {
          const label = page.getByTestId(`${id}-label`)
          await expect(label, id).toHaveText(THAI)
          await expect(label.locator('[aria-hidden="true"]'), id).toHaveText("*")
          await expect(page.getByTestId(id), id).toHaveAttribute("required", "")
        }
        expect(
          await page.getByTestId("affiliate-payee-first-name").evaluate((a, b) => a !== b, await page.getByTestId("affiliate-payee-last-name").elementHandle())
        ).toBe(true)
        await expect(page.getByTestId("affiliate-payee-email")).toHaveValue("")
      })

      await step("ส่งฟอร์มว่าง → error ไทยใต้ช่องชื่อ/นามสกุล/อีเมลติดต่อ/ข้อตกลง และไม่มี request ของ server action", async () => {
        await page.getByTestId("affiliate-register-submit").click()
        for (const id of [
          "affiliate-payee-first-name-error",
          "affiliate-payee-last-name-error",
          "affiliate-payee-email-error",
          "affiliate-payee-terms-error",
          "affiliate-payee-address-error",
          "affiliate-payee-id-card-file-error",
        ]) {
          await expect(page.getByTestId(id), id).toHaveText(THAI)
        }
        expect(actions.length, "จำนวน request ของ server action สมัคร").toBe(0)
        if (viewport.width === 375) await evidence("01-register-empty-errors-375")
      })

      await step("ตัวเลือกธนาคาร = GET /store/affiliate/banks (จำนวนและชื่อไทยตามลำดับ)", async () => {
        const { banks } = await storeGet<{ banks: { code: string; name_th: string }[] }>(request, "/store/affiliate/banks")
        const trigger = page.getByTestId("affiliate-payee-bank-code")
        await expect(async () => {
          if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click()
          await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 })
        }).toPass()
        const items = page.getByTestId("affiliate-payee-bank-code-option")
        await expect(items).toHaveCount(banks.length)
        expect(await items.evaluateAll((els) => els.map((el) => [el.getAttribute("data-value"), (el.textContent ?? "").trim()]))).toEqual(
          banks.map((b) => [b.code, b.name_th])
        )
        await page.keyboard.press("Escape")
      })

      await step("ลิงก์ข้อตกลงชี้ /th/affiliate/terms (แท็บใหม่) ที่มี version จาก GET /store/affiliate/terms-version", async () => {
        const link = page.getByTestId("affiliate-payee-terms-link")
        await expect(link).toHaveAttribute("target", "_blank")
        const href = await link.getAttribute("href")
        expect(new URL(href ?? "", page.url()).pathname).toBe(`/${CC}/affiliate/terms`)
        const { terms_version } = await storeGet<{ terms_version: string }>(request, "/store/affiliate/terms-version")
        const [terms] = await Promise.all([page.context().waitForEvent("page"), link.click()])
        await expect(terms.getByTestId("affiliate-terms-version")).toHaveText(terms_version)
        await terms.close()
      })

      if (viewport.width === 375) {
        await step("375: หน้าไม่ล้นแนวนอน (scrollWidth ≤ 375)", async () => {
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
        })
      }
    })
  })
}

test("AC-422/AC-423: กรอกครบ (ค้น 10200 → พระบรมมหาราชวัง, กสิกรไทย) คลิกส่งสองครั้ง = action เดียว → portal; admin API เห็นค่าที่เลือก", async ({
  page,
  request,
  step,
  evidence,
}) => {
  const code = uniqueCode("e2e-kyc6b")
  let release = () => {}
  const actions = await trackRegisterActions(page, new Promise<void>((resolve) => (release = resolve)))
  const typed: string[] = []

  await step("เปิดหน้าสมัคร กรอกครบทุกช่อง — ระหว่างพิมพ์ค้นที่อยู่ไม่มี request ที่มีคำค้น", async () => {
    await page.goto(REGISTER_PATH)
    await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
    page.on("request", (req) => {
      if (`${req.url()} ${req.postData() ?? ""}`.includes("10200")) typed.push(req.url())
    })
    await fillAffiliateRegisterForm(page, { email: `${code}@example.com`, password: secret(), code })
    expect(typed, "request ที่มีคำค้นที่อยู่").toEqual([])
    await expect(page.getByTestId("affiliate-payee-postal-code")).toHaveValue("10200")
    await expect(page.getByTestId("affiliate-payee-address-attribution")).toBeVisible()
    await evidence("02-register-filled-1280")
  })

  await step("ดับเบิลคลิกปุ่มสมัคร → ปุ่ม disabled ระหว่างส่ง, server action ถูกส่งครั้งเดียว, เข้า portal", async () => {
    const submit = page.getByTestId("affiliate-register-submit")
    await submit.dblclick()
    // action ถูกพักไว้ที่ page.route จนกว่าจะ release — ปุ่มต้อง disabled ระหว่างนี้ (useActionForm isPending)
    await expect.poll(() => actions.length).toBe(1)
    await expect(submit).toBeDisabled()
    release()
    await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`), { timeout: 30_000 })
    expect(actions.length, "จำนวน request ของ server action สมัคร").toBe(1)
    // FormData ของ action สมัครมีช่องแบบใหม่ ไม่มี `name` และไม่มีไฟล์ (เอกสารอัปทีละไฟล์หลังสมัคร — KYC-6c1)
    // React เข้ารหัส FormData ของ action เป็น multipart ชื่อ part `_<n>_<name>`
    const parts = [...actions[0].matchAll(/name="_\d+_([^"]+)"/g)].map((m) => m[1])
    expect(parts).toEqual(expect.arrayContaining(["first_name", "last_name", "address.subdistrict", "bank.bank_code", "terms"]))
    expect(parts).not.toContain("name")
    expect(actions[0]).not.toContain("filename=")
  })

  await step("admin API GET …/payee: กรุงเทพมหานคร/พระนคร, TH_KKB, manual = false, มี terms_user_agent (body ใหม่ของ server action)", async () => {
    const row = await profileOf(request, code)
    expect(row, "มีแถว profile").not.toBeNull()
    expect(row!.address).toMatchObject({
      province: "กรุงเทพมหานคร",
      district: "พระนคร",
      subdistrict: ADDRESS_SAMPLE,
      postal_code: "10200",
      manual: false,
    })
    expect(row!.bank.bank_code).toBe("TH_KKB")
    expect(row!.terms_user_agent ?? "", "terms_user_agent").not.toBe("")
    expect(row!.terms_user_agent!.length).toBeLessThanOrEqual(512)
  })
})

test("AC-423: สมัครด้วย \"ไม่พบที่อยู่ของฉัน\" กรอกเอง → address_manual = true", async ({ page, request, step }) => {
  const code = uniqueCode("e2e-kyc6bm")

  await step("กรอกครบโดยที่อยู่กรอกเอง แล้วสมัคร → เข้า portal", async () => {
    await page.goto(REGISTER_PATH)
    await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
    await fillAffiliateRegisterForm(page, { email: `${code}@example.com`, password: secret(), code }, { manualAddress: true })
    await expect(page.getByTestId("affiliate-payee-address-manual-note")).toHaveText(THAI)
    await page.getByTestId("affiliate-register-submit").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`), { timeout: 30_000 })
  })

  await step("admin API GET …/payee: address.manual = true", async () => {
    const row = await profileOf(request, code)
    expect(row?.address.manual).toBe(true)
    expect(row?.address.province).toBe("ตาก")
  })
})

/** สตริงตัวอย่างในรูปอักษรตรงและรูป escape \uXXXX (ตัวเล็ก/ใหญ่) — bundler อาจ escape อักษรนอก ASCII */
const SAMPLE_FORMS = (() => {
  const escaped = [...ADDRESS_SAMPLE].map((c) => `\\u${c.codePointAt(0)!.toString(16).padStart(4, "0")}`).join("")
  return [ADDRESS_SAMPLE, escaped, escaped.toUpperCase().replace(/\\U/g, "\\u")]
})()
const hasSample = (body: string) => SAMPLE_FORMS.some((form) => body.includes(form))

test("AC-435: chunk ข้อมูลที่อยู่ไม่อยู่ใน /th และหน้า login; หน้าสมัคร prefetch ตอน idle ก่อน focus ช่องค้นหา (immutable)", async ({
  page,
  step,
}) => {
  const scripts: { url: string; body: string; cacheControl: string }[] = []
  page.on("response", async (res) => {
    if (res.request().resourceType() !== "script") return
    try {
      scripts.push({ url: res.url(), body: await res.text(), cacheControl: res.headers()["cache-control"] ?? "" })
    } catch {
      // body ของ response ที่ถูกยกเลิก/redirect อ่านไม่ได้ — ไม่ใช่ script ที่ตรวจ
    }
  })

  await step("/th และ /th/affiliate/login: ไม่มี script ใดมีสตริงตัวอย่างของข้อมูลที่อยู่", async () => {
    for (const path of [`/${CC}`, LOGIN_PATH]) {
      await page.goto(path)
      await page.waitForLoadState("networkidle")
    }
    expect(scripts.length, "เก็บ script ได้").toBeGreaterThan(0)
    expect(scripts.filter((s) => hasSample(s.body)).map((s) => s.url)).toEqual([])
  })

  await step("/th/affiliate/register รอ idle (ยังไม่ focus ช่องค้นหา) → มี script ใต้ /_next/static/chunks/ ที่มีสตริงนั้น และ cache-control มี immutable", async () => {
    scripts.length = 0
    await page.goto(REGISTER_PATH)
    await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
    await expect.poll(() => scripts.filter((s) => hasSample(s.body)).length, { timeout: 15_000 }).toBeGreaterThan(0)
    const chunk = scripts.find((s) => hasSample(s.body))!
    expect(new URL(chunk.url).pathname.startsWith("/_next/static/chunks/"), "อยู่ใต้ /_next/static/chunks/").toBe(true)
    expect(chunk.cacheControl, "cache-control ของ chunk").toContain("immutable")
    await expect(page.getByTestId("affiliate-payee-address-search")).not.toBeFocused()
  })

  await step("หลัง prefetch: ค้น 10200 ได้รายการทันที", async () => {
    await pickAddress(page, "10200", ADDRESS_SAMPLE)
    await expect(page.getByTestId("affiliate-payee-district")).toHaveValue("พระนคร")
  })
})
