import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { GENERIC_ERROR_MESSAGE } from "../src/lib/util/error-message"
import {
  LINE_LINK_MESSAGES,
  LINE_LINK_SUCCESS_MESSAGE,
  LINE_UNLINK_SUCCESS_MESSAGE,
  type LineLinkFailure,
} from "../src/lib/util/line-link"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  callsNamed,
  createLineCustomer,
  expiredIdToken,
  installLiffStub,
  liffCalls,
  lineIdentityMetadata,
  newLineUser,
} from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import { jwtCookie } from "./support/session"
import { expectThai } from "./support/thai-text"

// LINE-7: spec 11 AC-339 (กฎ 10, 11, 12c, 15, 18, 20) — ส่วน LINE ในโปรไฟล์ customer: เชื่อม (หน้า LINE `intent=link`) / ยกเลิก / LINE อย่างเดียว
// รันกับ build ที่ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true + NEXT_PUBLIC_LIFF_STUB=true และ backend ที่ชี้ LINE_API_BASE_URL ไป verify จำลอง (ci.yml)
// หา element ด้วย data-testid; ข้อความ expect/title ของ step ไม่มี id_token/อีเมล (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-7" } })

const pk = async (request: APIRequestContext) => publishableKey(request, await adminHeaders(request))

const PROFILE = `/${CC}/account/profile`

/** `GET /store/customers/me/line` ด้วย token ของ customer */
async function linkStatus(request: APIRequestContext, key: string, token: string) {
  const res = await request.get(`${BACKEND_URL}/store/customers/me/line`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": key },
  })
  expect(res.status(), "อ่านสถานะ LINE ได้").toBe(200)
  return (await res.json()) as { linked: boolean; password_login: boolean }
}

/** token ใน cookie เป็นของ customer อีเมลนี้ */
async function expectSessionOf(context: BrowserContext, key: string, email: string) {
  const token = await jwtCookie(context)
  expect(token, "มี cookie _medusa_jwt").toBeTruthy()
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": key },
  })
  expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
  expect((await res.json()).customer.email === email, "token เป็นของ customer เดิม").toBe(true)
}

/** แนว CORE-83 D1: ข้อความของ code นั้นตรงตัว ไม่ใช่ fallback และไม่ใช่ของ code อื่น */
async function expectLinkError(page: Page, reason: LineLinkFailure) {
  await expect(page.getByTestId("line-link-error")).toBeVisible({ timeout: 30_000 })
  const text = ((await page.getByTestId("line-link-error").textContent()) ?? "").trim()
  expect(text, `ข้อความของ ${reason}`).toBe(LINE_LINK_MESSAGES[reason])
  expect(text, "ไม่ใช่ข้อความ fallback").not.toBe(GENERIC_ERROR_MESSAGE)
  for (const other of Object.keys(LINE_LINK_MESSAGES) as LineLinkFailure[]) {
    if (other !== reason) expect(text, `ไม่ใช่ข้อความของ ${other}`).not.toBe(LINE_LINK_MESSAGES[other])
  }
}

test.describe("AC-339: customer emailpass เชื่อม/ยกเลิก LINE ที่โปรไฟล์", () => {
  test("เชื่อม (intent=link) → เชื่อมแล้ว + scope note → logout → login LINE ได้บัญชีเดิม → ยกเลิก + ยืนยัน → ยกเลิกแล้ว", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    const key = await pk(request)
    const customer = await createCustomer(request, key)
    const line = newLineUser()
    await signInAs(context, baseURL!, customer)
    await installLiffStub(context, { inClient: false, idToken: line.idToken, login: "success", friendship: { friendFlag: true } })

    await step("โปรไฟล์: ยังไม่เชื่อม + ปุ่ม line-link-button ไปหน้า LINE intent=link + scope note ภาษาไทย", async () => {
      await page.goto(PROFILE)
      await expect(page.getByTestId("line-link-section")).toBeVisible({ timeout: 15_000 })
      await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "false")
      await expectThai(page, ["line-link-status", "line-link-button", "line-link-scope-note"])
      await expect(page.getByTestId("line-unlink-button")).toHaveCount(0)
      // qa #818: line=linked ใน URL ตอนยังไม่เชื่อม → ไม่แสดงข้อความสำเร็จ และ query ถูกลบออก
      await page.goto(`${PROFILE}?line=linked`)
      await expect(page).toHaveURL((u) => u.pathname === PROFILE && u.search === "", { timeout: 15_000 })
      await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "false")
      await expect(page.getByTestId("line-link-success")).toHaveCount(0)
      // สีพื้นตาม LINE Login button guideline (token --color-line) แบบเดียวกับ line-login-button
      await expect(page.getByTestId("line-link-button")).toHaveCSS("background-color", "rgb(6, 199, 85)")
      const url = new URL((await page.getByTestId("line-link-button").getAttribute("href")) ?? "", baseURL)
      expect(url.pathname, "ลิงก์ไปหน้า LINE ของร้าน").toBe(`/${CC}/line`)
      expect(url.searchParams.get("intent")).toBe("link")
      await evidence("01-profile-line-not-linked")
    })

    await step("กด line-link-button → stub login → กลับโปรไฟล์ เชื่อมแล้ว + ข้อความสำเร็จ + scope note", async () => {
      await page.getByTestId("line-link-button").click()
      await expect(page.getByTestId("line-link-success")).toHaveText(LINE_LINK_SUCCESS_MESSAGE, { timeout: 30_000 })
      await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "true")
      // แสดงแล้วลบ line=linked ออกจาก URL — reload ไม่แสดงซ้ำ (qa #818)
      await expect(page).toHaveURL((u) => u.pathname === PROFILE && u.search === "", { timeout: 15_000 })
      await expect(page.getByTestId("line-link-scope-note")).toBeVisible()
      await expect(page.getByTestId("line-unlink-button")).toBeVisible()
      await expect(page.getByTestId("line-link-button")).toHaveCount(0)
      await expectSessionOf(context, key, customer.email)
      expect(await linkStatus(request, key, customer.token)).toEqual({ linked: true, password_login: true })
      await evidence("02-profile-line-linked")
      await page.reload()
      await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "true")
      await expect(page.getByTestId("line-link-success")).toHaveCount(0)
    })

    await step("หน้า LINE: liff.login 1 ครั้ง (redirectUri = หน้า LINE) แล้ว liff.logout; friend_flag ถูกบันทึก (กฎ 15)", async () => {
      const calls = await liffCalls(page)
      const logins = callsNamed(calls, "login")
      expect(logins, "liff.login 1 ครั้ง").toHaveLength(1)
      const redirectUri = String((logins[0].args[0] as { redirectUri?: string } | undefined)?.redirectUri ?? "")
      expect(new URL(redirectUri).pathname, "redirectUri = URL ของหน้า LINE").toBe(`/${CC}/line`)
      expect(new URL(redirectUri).searchParams.get("intent")).toBe("link")
      expect(callsNamed(calls, "getFriendship").length, "เรียก getFriendship").toBeGreaterThanOrEqual(1)
      expect(callsNamed(calls, "logout").length, "liff.logout หลังเชื่อม (browser ภายนอก)").toBeGreaterThanOrEqual(1)
      expect((await lineIdentityMetadata(line.sub))?.line_friend, "line_friend = friend_flag").toBe(true)
    })

    await step("logout แล้วล็อกอินด้วย LINE → ได้บัญชีเดิม", async () => {
      await page.getByTestId("logout-button").filter({ visible: true }).click()
      await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 30_000 })
      expect(await jwtCookie(context), "ออกจากระบบแล้ว").toBeUndefined()
      await page.goto(`/${CC}/line?intent=login`)
      await expect(page).toHaveURL((u) => u.pathname === `/${CC}/account`, { timeout: 30_000 })
      await expect(page.getByTestId("overview-page-wrapper")).toBeVisible({ timeout: 15_000 })
      await expectSessionOf(context, key, customer.email)
    })

    await step("ยกเลิกเชื่อม: line-unlink-button → AlertDialog ภาษาไทย → ยืนยัน → ยังไม่เชื่อม", async () => {
      await page.goto(PROFILE)
      // SFUI-N20 (spec 09 กฎ 133, AC-688): เปิดแล้ว focus อยู่ที่ line-unlink-cancel ใน dialog; Esc → ปิด focus กลับปุ่มเปิด
      await page.getByTestId("line-unlink-button").click()
      await expect(page.getByTestId("line-unlink-cancel")).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(page.getByTestId("line-unlink-dialog")).toHaveCount(0)
      await expect(page.getByTestId("line-unlink-button")).toBeFocused()
      await page.getByTestId("line-unlink-button").click()
      await expect(page.getByTestId("line-unlink-dialog")).toBeVisible()
      await expect(page.getByTestId("line-unlink-cancel")).toBeFocused()
      await expectThai(page, ["line-unlink-dialog", "line-unlink-confirm", "line-unlink-cancel"])
      await evidence("03-profile-line-unlink-confirm")
      await page.getByTestId("line-unlink-confirm").click()
      await expect(page.getByTestId("line-unlink-dialog")).toHaveCount(0)
      await expect(page.getByTestId("line-link-success")).toHaveText(LINE_UNLINK_SUCCESS_MESSAGE)
      await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "false", { timeout: 15_000 })
      await expect(page.getByTestId("line-link-button")).toBeVisible()
      // SFUI-N21 (spec 09 กฎ 135a, AC-730): ปุ่มเปิดหายหลัง refresh → focus อยู่ที่ข้อความสำเร็จ ไม่ตก body
      await expect(page.getByTestId("line-link-success")).toBeFocused()
      expect(await linkStatus(request, key, customer.token)).toEqual({ linked: false, password_login: true })
    })
  })

  for (const { reason, idToken } of [
    { reason: "LINE_ALREADY_LINKED" as const, idToken: "other" },
    { reason: "LINE_ID_TOKEN_INVALID" as const, idToken: "expired" },
  ]) {
    test(`เชื่อมล้มด้วย ${reason} → โปรไฟล์แสดงข้อความไทยของ code และยังไม่เชื่อม`, async ({
      page,
      context,
      request,
      baseURL,
      step,
      evidence,
    }) => {
      const key = await pk(request)
      const customer = await createCustomer(request, key)
      // LINE ที่ผูก customer อื่นอยู่แล้ว / id_token ที่ verify จำลองปฏิเสธ (หมดอายุ)
      const token = idToken === "other" ? (await createLineCustomer(request, key)).idToken : expiredIdToken()
      await signInAs(context, baseURL!, customer)
      await installLiffStub(context, { inClient: false, idToken: token, login: "success" })

      await step(`หน้า LINE intent=link → กลับโปรไฟล์ line_error=${reason}`, async () => {
        await page.goto(PROFILE)
        await page.getByTestId("line-link-button").click()
        await expectLinkError(page, reason)
        await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "false")
        expect((await linkStatus(request, key, customer.token)).linked, "ยังไม่เชื่อม").toBe(false)
        if (reason === "LINE_ALREADY_LINKED") await evidence("04-profile-line-already-linked")
      })
    })
  }
})

test("review/qa #818: เปิดหน้า LINE intent=link โดยไม่มี session → login ก่อน (ไม่เรียก LIFF) แล้วกลับมาเชื่อมได้", async ({
  page,
  context,
  request,
  step,
}) => {
  const key = await pk(request)
  const customer = await createCustomer(request, key)
  const line = newLineUser()
  await installLiffStub(context, { inClient: false, idToken: line.idToken, login: "success" })

  await step("ไม่มี _medusa_jwt → หน้า login พร้อม return_to = หน้า LINE intent=link; ไม่มีการเรียก LIFF", async () => {
    await page.goto(`/${CC}/line?intent=link`)
    await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 30_000 })
    const url = new URL(page.url())
    expect(url.pathname).toBe(`/${CC}/account`)
    expect(url.searchParams.get("return_to")).toBe(`/${CC}/line?intent=link`)
    expect(await liffCalls(page), "ไม่เรียก LIFF ก่อนมี session").toEqual([])
  })

  await step("ล็อกอินด้วยอีเมล → กลับหน้า LINE → เชื่อมแล้วกลับโปรไฟล์", async () => {
    await page.getByTestId("email-input").fill(customer.email)
    await page.getByTestId("password-input").fill(customer.password)
    await page.getByTestId("sign-in-button").click()
    await expect(page.getByTestId("line-link-success")).toHaveText(LINE_LINK_SUCCESS_MESSAGE, { timeout: 30_000 })
    await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "true")
    expect(await linkStatus(request, key, customer.token)).toEqual({ linked: true, password_login: true })
  })
})

test("AC-339: customer ที่ใช้ LINE อย่างเดียว → line-unlink-blocked ไม่มีปุ่มยกเลิกและส่วนเปลี่ยนรหัสผ่าน", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const key = await pk(request)
  const customer = await createLineCustomer(request, key)
  await signInAs(context, baseURL!, { email: customer.email, password: "", token: customer.token })

  await step("โปรไฟล์: เชื่อมแล้ว + line-unlink-blocked ภาษาไทย; ไม่มี line-unlink-button และ account-password-editor", async () => {
    await page.goto(PROFILE)
    await expect(page.getByTestId("line-link-status")).toHaveAttribute("data-linked", "true", { timeout: 15_000 })
    await expectThai(page, ["line-unlink-blocked", "line-link-scope-note"])
    await expect(page.getByTestId("line-unlink-button")).toHaveCount(0)
    await expect(page.getByTestId("line-link-button")).toHaveCount(0)
    await expect(page.getByTestId("account-password-editor")).toHaveCount(0)
    // qa #818: บัญชีจาก LINE ไม่มีนามสกุล — ชื่อในโปรไฟล์ไม่มี "null"
    await expect(page.getByTestId("account-name-editor").getByTestId("current-info")).toHaveText("ลูกค้า LINE")
    expect(await linkStatus(request, key, customer.token)).toEqual({ linked: true, password_login: false })
    await evidence("05-profile-line-only-blocked")
  })
})
