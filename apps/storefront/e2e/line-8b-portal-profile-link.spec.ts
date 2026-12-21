import crypto from "node:crypto"

import type { APIRequestContext, BrowserContext, Locator, Page } from "@playwright/test"

import { GENERIC_ERROR_MESSAGE } from "../src/lib/util/error-message"
import {
  LINE_LINK_MESSAGES,
  LINE_LINK_SCOPE_NOTES,
  LINE_LINK_SUCCESS_MESSAGE,
  LINE_UNLINK_SUCCESS_MESSAGE,
  type LineLinkFailure,
} from "../src/lib/util/line-link"

import { affiliateRegisterBody, createActiveAffiliate } from "./support/affiliate"
import { uploadPayeeDocuments } from "./support/affiliate-payee"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  callsNamed,
  createLineCustomer,
  expiredIdToken,
  installLiffStub,
  liffCalls,
  lineIdentityMetadata,
  mockIdToken,
  newLineUser,
} from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import { jwtCookie } from "./support/session"
import { expectThai } from "./support/thai-text"

// LINE-8b: spec 11 AC-341 (กฎ 10, 11, 12c, 15, 17, 18, 20) — ส่วน LINE ใน Profile ของ portal: เชื่อม (หน้า LINE ของ portal `intent=link`) / ยกเลิก / LINE อย่างเดียว
// + ปุ่ม LINE ทุกจุดเป็น component เดียว (`LineButton`) — computed style เท่าค่าที่วัดบน develop ก่อนรวม (CLAUDE.md: วัดค่าที่ render จริง)
// รันกับ build ที่ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true + NEXT_PUBLIC_LIFF_STUB=true และ backend ที่ชี้ LINE_API_BASE_URL ไป verify จำลอง (ci.yml)
// หา element ด้วย data-testid; ข้อความ expect/title ของ step ไม่มี id_token/อีเมล/รหัสผ่าน (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-8b" } })

const AFFILIATE_JWT = "_affiliate_jwt"
const PROFILE = `/${CC}/affiliate/profile`

const cookieOf = async (context: BrowserContext, name: string) => (await context.cookies()).find((c) => c.name === name)

/** affiliate emailpass ที่อนุมัติแล้ว + token ของ portal (login ผ่าน API) */
async function createPortalAffiliate(request: APIRequestContext) {
  const affiliate = await createActiveAffiliate(request, await adminHeaders(request), { prefix: "e2e-l8b" })
  const auth = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, {
    data: { email: affiliate.email, password: affiliate.password },
  })
  expect(auth.status(), "login affiliate ผ่าน API").toBe(200)
  return { ...affiliate, token: (await auth.json()).token as string }
}

/** affiliate ที่สมัครด้วย LINE อย่างเดียว (ไม่มี emailpass) — token ของ portal จาก /auth/affiliate/line */
async function createLineOnlyAffiliate(request: APIRequestContext) {
  const sub = `U${crypto.randomBytes(16).toString("hex")}`
  const email = `e2e-line8b-only-${Date.now().toString(36)}${crypto.randomInt(1e6)}@example.com`
  const idToken = mockIdToken({ sub, name: "แอฟฟิลิเอต LINE", email })
  const auth = await request.post(`${BACKEND_URL}/auth/affiliate/line`, { data: { id_token: idToken } })
  expect(auth.status(), "แลก id_token ของ verify จำลองได้").toBe(200)
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await auth.json()).token}` },
    data: await affiliateRegisterBody(request, `e2e-l8b-${Date.now().toString(36)}${crypto.randomInt(1e6)}`, { firstName: "แอฟ", lastName: "ไลน์" }),
  })
  expect(created.status(), "สมัคร affiliate จาก identity LINE").toBe(200)
  const again = await request.post(`${BACKEND_URL}/auth/affiliate/line`, { data: { id_token: idToken } })
  expect(again.status(), "login LINE หลังสมัคร").toBe(200)
  const token = (await again.json()).token as string
  // KYC-6c2 (spec 13 กฎ 18d, 19): เอกสารครบสองใบ → เข้าหน้าอื่นของ portal ได้ (guard)
  await uploadPayeeDocuments(request, token)
  return { sub, idToken, token }
}

/** `GET /affiliate/me/line` ด้วย token ของ portal */
async function affiliateLinkStatus(request: APIRequestContext, token: string) {
  const res = await request.get(`${BACKEND_URL}/affiliate/me/line`, { headers: { authorization: `Bearer ${token}` } })
  expect(res.status(), "อ่านสถานะ LINE ของ affiliate ได้").toBe(200)
  return (await res.json()) as { linked: boolean; password_login: boolean }
}

const signInPortal = (context: BrowserContext, baseURL: string, token: string) =>
  context.addCookies([{ name: AFFILIATE_JWT, value: token, url: baseURL }])

/** แนว CORE-83 D1: ข้อความของ code นั้นตรงตัว ไม่ใช่ fallback และไม่ใช่ของ code อื่น */
async function expectLinkError(page: Page, reason: LineLinkFailure) {
  await expect(page.getByTestId("affiliate-line-link-error")).toBeVisible({ timeout: 30_000 })
  const text = ((await page.getByTestId("affiliate-line-link-error").textContent()) ?? "").trim()
  expect(text, `ข้อความของ ${reason}`).toBe(LINE_LINK_MESSAGES[reason])
  expect(text, "ไม่ใช่ข้อความ fallback").not.toBe(GENERIC_ERROR_MESSAGE)
  for (const other of Object.keys(LINE_LINK_MESSAGES) as LineLinkFailure[]) {
    if (other !== reason) expect(text, `ไม่ใช่ข้อความของ ${other}`).not.toBe(LINE_LINK_MESSAGES[other])
  }
}

test.describe("AC-341: affiliate emailpass เชื่อม/ยกเลิก LINE ที่ Profile ของ portal", () => {
  test("เชื่อม (intent=link) → เชื่อมแล้ว + scope note → ออกจากระบบ → login LINE ของ portal ได้บัญชีเดิม → ยกเลิก + ยืนยัน → ยกเลิกแล้ว", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    const affiliate = await createPortalAffiliate(request)
    const line = newLineUser()
    await signInPortal(context, baseURL!, affiliate.token)
    await installLiffStub(context, { inClient: false, idToken: line.idToken, login: "success", friendship: { friendFlag: true } })

    await step("Profile: ยังไม่เชื่อม + ปุ่มไปหน้า LINE ของ portal intent=link + scope note ของ portal ภาษาไทย", async () => {
      await page.goto(PROFILE)
      await expect(page.getByTestId("affiliate-line-link-section")).toBeVisible({ timeout: 15_000 })
      await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "false")
      await expectThai(page, ["affiliate-line-link-status", "affiliate-line-link-button", "affiliate-line-link-scope-note"])
      await expect(page.getByTestId("affiliate-line-link-scope-note")).toHaveText(LINE_LINK_SCOPE_NOTES.affiliate)
      await expect(page.getByTestId("affiliate-line-unlink-button")).toHaveCount(0)
      await expect(page.getByTestId("line-link-section")).toHaveCount(0)
      // qa #818: line=linked ใน URL ตอนยังไม่เชื่อม → ไม่แสดงข้อความสำเร็จ และ query ถูกลบออก
      await page.goto(`${PROFILE}?line=linked`)
      await expect(page).toHaveURL((u) => u.pathname === PROFILE && u.search === "", { timeout: 15_000 })
      await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "false")
      await expect(page.getByTestId("affiliate-line-link-success")).toHaveCount(0)
      const url = new URL((await page.getByTestId("affiliate-line-link-button").getAttribute("href")) ?? "", baseURL)
      expect(url.pathname, "ลิงก์ไปหน้า LINE ของ portal").toBe(`/${CC}/affiliate/line`)
      expect(url.searchParams.get("intent")).toBe("link")
      await evidence("01-portal-profile-line-not-linked")
    })

    await step("กดเชื่อม → stub login → กลับ Profile เชื่อมแล้ว + ข้อความสำเร็จ; session portal เดิม ไม่มี session ร้าน", async () => {
      await page.getByTestId("affiliate-line-link-button").click()
      await expect(page.getByTestId("affiliate-line-link-success")).toHaveText(LINE_LINK_SUCCESS_MESSAGE, { timeout: 30_000 })
      await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "true")
      await expect(page).toHaveURL((u) => u.pathname === PROFILE && u.search === "", { timeout: 15_000 })
      await expect(page.getByTestId("affiliate-line-link-scope-note")).toBeVisible()
      await expect(page.getByTestId("affiliate-line-unlink-button")).toBeVisible()
      await expect(page.getByTestId("affiliate-line-link-button")).toHaveCount(0)
      expect((await cookieOf(context, AFFILIATE_JWT))?.value, "session portal เดิม (ไม่ออก token ใหม่)").toBe(affiliate.token)
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
      expect(await affiliateLinkStatus(request, affiliate.token)).toEqual({ linked: true, password_login: true })
      await evidence("02-portal-profile-line-linked")
      await page.reload()
      await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "true")
      await expect(page.getByTestId("affiliate-line-link-success")).toHaveCount(0)
    })

    await step("หน้า LINE ของ portal: liff.login 1 ครั้ง (redirectUri = หน้า LINE ของ portal) แล้ว liff.logout; friend_flag ถูกบันทึก (กฎ 15)", async () => {
      const calls = await liffCalls(page)
      const logins = callsNamed(calls, "login")
      expect(logins, "liff.login 1 ครั้ง").toHaveLength(1)
      const redirectUri = String((logins[0].args[0] as { redirectUri?: string } | undefined)?.redirectUri ?? "")
      expect(new URL(redirectUri).pathname, "redirectUri = URL ของหน้า LINE ของ portal").toBe(`/${CC}/affiliate/line`)
      expect(new URL(redirectUri).searchParams.get("intent")).toBe("link")
      expect(callsNamed(calls, "getFriendship").length, "เรียก getFriendship").toBeGreaterThanOrEqual(1)
      expect(callsNamed(calls, "logout").length, "liff.logout หลังเชื่อม (browser ภายนอก)").toBeGreaterThanOrEqual(1)
      expect((await lineIdentityMetadata(line.sub))?.line_friend, "line_friend = friend_flag").toBe(true)
    })

    await step("ออกจากระบบ portal แล้วล็อกอินด้วย LINE ของ portal → ได้ affiliate เดิม", async () => {
      await page.getByTestId("affiliate-logout").click()
      await expect(page.getByTestId("affiliate-login-page")).toBeVisible({ timeout: 30_000 })
      expect(await cookieOf(context, AFFILIATE_JWT), "ออกจากระบบแล้ว").toBeUndefined()
      await page.goto(`/${CC}/affiliate/line?intent=login`)
      await expect(page).toHaveURL((u) => u.pathname === `/${CC}/affiliate`, { timeout: 30_000 })
      const token = (await cookieOf(context, AFFILIATE_JWT))?.value
      const me = await request.get(`${BACKEND_URL}/affiliate/me`, { headers: { authorization: `Bearer ${token}` } })
      expect(me.status(), "token ใน cookie ใช้ได้").toBe(200)
      expect((await me.json()).affiliate.id === affiliate.id, "session เป็นของ affiliate เดิม").toBe(true)
    })

    await step("ยกเลิกเชื่อม: ปุ่มยกเลิก → AlertDialog ภาษาไทย → ยืนยัน → ยังไม่เชื่อม", async () => {
      await page.goto(PROFILE)
      await page.getByTestId("affiliate-line-unlink-button").click()
      await expect(page.getByTestId("affiliate-line-unlink-dialog")).toBeVisible()
      await expectThai(page, ["affiliate-line-unlink-dialog", "affiliate-line-unlink-confirm", "affiliate-line-unlink-cancel"])
      await evidence("03-portal-profile-line-unlink-confirm")
      await page.getByTestId("affiliate-line-unlink-confirm").click()
      await expect(page.getByTestId("affiliate-line-unlink-dialog")).toHaveCount(0)
      await expect(page.getByTestId("affiliate-line-link-success")).toHaveText(LINE_UNLINK_SUCCESS_MESSAGE)
      await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "false", { timeout: 15_000 })
      await expect(page.getByTestId("affiliate-line-link-button")).toBeVisible()
      expect(await affiliateLinkStatus(request, affiliate.token)).toEqual({ linked: false, password_login: true })
    })
  })

  for (const { reason, idToken } of [
    { reason: "LINE_ALREADY_LINKED" as const, idToken: "other" },
    { reason: "LINE_ID_TOKEN_INVALID" as const, idToken: "expired" },
  ]) {
    test(`เชื่อมล้มด้วย ${reason} → Profile ของ portal แสดงข้อความไทยของ code และยังไม่เชื่อม`, async ({
      page,
      context,
      request,
      baseURL,
      step,
      evidence,
    }) => {
      const affiliate = await createPortalAffiliate(request)
      // LINE ที่ผูก affiliate อื่นอยู่แล้ว / id_token ที่ verify จำลองปฏิเสธ (หมดอายุ)
      const token = idToken === "other" ? (await createLineOnlyAffiliate(request)).idToken : expiredIdToken()
      await signInPortal(context, baseURL!, affiliate.token)
      await installLiffStub(context, { inClient: false, idToken: token, login: "success" })

      await step(`หน้า LINE ของ portal intent=link → กลับ Profile line_error=${reason}`, async () => {
        await page.goto(PROFILE)
        await page.getByTestId("affiliate-line-link-button").click()
        await expectLinkError(page, reason)
        await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "false")
        expect((await affiliateLinkStatus(request, affiliate.token)).linked, "ยังไม่เชื่อม").toBe(false)
        if (reason === "LINE_ALREADY_LINKED") await evidence("04-portal-profile-line-already-linked")
      })
    })
  }
})

test("กฎ 20: LINE ที่ผูก customer อยู่แล้วเชื่อมกับ affiliate ได้ (actor คนละชนิดบน identity เดียว) — customer ไม่ถูกแตะ", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  const key = await publishableKey(request, await adminHeaders(request))
  const lineCustomer = await createLineCustomer(request, key)
  const affiliate = await createPortalAffiliate(request)
  await signInPortal(context, baseURL!, affiliate.token)
  await installLiffStub(context, { inClient: false, idToken: lineCustomer.idToken, login: "success" })

  await step("เชื่อมที่ Profile ของ portal สำเร็จ; customer ยังล็อกอินด้วย LINE ได้", async () => {
    await page.goto(PROFILE)
    await page.getByTestId("affiliate-line-link-button").click()
    await expect(page.getByTestId("affiliate-line-link-success")).toHaveText(LINE_LINK_SUCCESS_MESSAGE, { timeout: 30_000 })
    expect(await affiliateLinkStatus(request, affiliate.token)).toEqual({ linked: true, password_login: true })
    const login = await request.post(`${BACKEND_URL}/auth/customer/line`, { data: { id_token: lineCustomer.idToken } })
    expect(login.status(), "LINE ของ customer ยังล็อกอินร้านได้").toBe(200)
    const me = await request.get(`${BACKEND_URL}/store/customers/me`, {
      headers: { authorization: `Bearer ${(await login.json()).token}`, "x-publishable-api-key": key },
    })
    expect((await me.json()).customer.email === lineCustomer.email, "ได้ customer เดิม").toBe(true)
  })
})

test("ไม่มี session portal: หน้า LINE ของ portal intent=link → login portal (ไม่เรียก LIFF) แล้วกลับมาเชื่อมได้", async ({
  page,
  context,
  request,
  step,
}) => {
  const affiliate = await createPortalAffiliate(request)
  const line = newLineUser()
  await installLiffStub(context, { inClient: false, idToken: line.idToken, login: "success" })

  await step("ไม่มี _affiliate_jwt → หน้า login ของ portal พร้อม return_to; ไม่มีการเรียก LIFF", async () => {
    await page.goto(`/${CC}/affiliate/line?intent=link`)
    await expect(page.getByTestId("affiliate-login-page")).toBeVisible({ timeout: 30_000 })
    const url = new URL(page.url())
    expect(url.pathname).toBe(`/${CC}/affiliate/login`)
    expect(url.searchParams.get("return_to")).toBe(`/${CC}/affiliate/line?intent=link`)
    expect(await liffCalls(page), "ไม่เรียก LIFF ก่อนมี session").toEqual([])
  })

  await step("ล็อกอิน portal ด้วยอีเมล → กลับหน้า LINE ของ portal → เชื่อมแล้วกลับ Profile", async () => {
    await page.getByTestId("affiliate-login-email").fill(affiliate.email)
    await page.getByTestId("affiliate-login-password").fill(affiliate.password)
    await page.getByTestId("affiliate-login-submit").click()
    await expect(page.getByTestId("affiliate-line-link-success")).toHaveText(LINE_LINK_SUCCESS_MESSAGE, { timeout: 30_000 })
    await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "true")
    expect(await affiliateLinkStatus(request, affiliate.token)).toEqual({ linked: true, password_login: true })
  })
})

test("AC-341: affiliate ที่ใช้ LINE อย่างเดียว → affiliate-line-unlink-blocked ไม่มีปุ่มยกเลิก", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const affiliate = await createLineOnlyAffiliate(request)
  await signInPortal(context, baseURL!, affiliate.token)

  await step("Profile: เชื่อมแล้ว + affiliate-line-unlink-blocked ภาษาไทย; ไม่มีปุ่มยกเลิก/ปุ่มเชื่อม", async () => {
    await page.goto(PROFILE)
    await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "true", { timeout: 15_000 })
    await expectThai(page, ["affiliate-line-unlink-blocked", "affiliate-line-link-scope-note"])
    await expect(page.getByTestId("affiliate-line-unlink-button")).toHaveCount(0)
    await expect(page.getByTestId("affiliate-line-link-button")).toHaveCount(0)
    expect(await affiliateLinkStatus(request, affiliate.token)).toEqual({ linked: true, password_login: false })
    // กฎ 11 ที่ API: ยกเลิกไม่ได้ด้วย LINE_UNLINK_LAST_METHOD (ข้อความไทยของ code นี้ตรวจใน unit ของ dialog)
    const res = await request.delete(`${BACKEND_URL}/affiliate/me/line`, { headers: { authorization: `Bearer ${affiliate.token}` } })
    expect(res.status()).toBe(400)
    expect((await res.json()).code).toBe("LINE_UNLINK_LAST_METHOD")
    await evidence("05-portal-profile-line-only-blocked")
  })
})

// CLAUDE.md กฎ 3 + review #818: ปุ่ม LINE ทั้ง 4 จุดเป็น `LineButton` ตัวเดียว — ค่าที่ browser render จริงเท่ากับที่วัดบน develop (7fbdbc85) ก่อนรวม
// (สีพื้น token `--color-line`, ความสูง/padding/radius ของ shadcn default, icon 36px ชิดซ้าย -16px, เส้นคั่น 1px ดำ 8%, ช่องว่างข้อความ)
const style = (locator: Locator) =>
  locator.evaluate((el) => {
    const pick = (e: Element) => {
      const s = getComputedStyle(e)
      return {
        height: s.height,
        width: s.width,
        padding: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
        marginLeft: s.marginLeft,
        backgroundColor: s.backgroundColor,
        color: s.color,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        lineHeight: s.lineHeight,
        radius: s.borderTopLeftRadius,
        textAlign: s.textAlign,
        whiteSpace: s.whiteSpace,
        flexGrow: s.flexGrow,
      }
    }
    const parent = el.parentElement!
    const ps = getComputedStyle(parent)
    return {
      root: pick(el),
      parentContentWidth: parent.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight),
      icon: pick(el.children[0]),
      divider: pick(el.children[1]),
      label: pick(el.children[2]),
    }
  })

async function expectLineButton(locator: Locator, variant: "login" | "link") {
  const s = await style(locator)
  expect(s.root, "ปุ่ม: สี/ขนาดตาม guideline + shadcn default").toMatchObject({
    height: "36px",
    padding: "8px 16px 8px 16px",
    backgroundColor: "rgb(6, 199, 85)",
    color: "rgb(255, 255, 255)",
    fontSize: "14px",
    fontWeight: "500",
    lineHeight: "20px",
    radius: "8px",
    whiteSpace: "nowrap",
  })
  expect(s.icon, "icon").toMatchObject({ width: "36px", height: "36px", marginLeft: "-16px" })
  expect(s.divider, "เส้นคั่น").toMatchObject({ width: "1px", height: "36px", backgroundColor: "oklab(0 0 0 / 0.08)" })
  if (variant === "login") {
    expect(parseFloat(s.root.width), "ปุ่มล็อกอินเต็มความกว้าง").toBeCloseTo(s.parentContentWidth, 0)
    expect(s.label, "ข้อความกึ่งกลาง").toMatchObject({ padding: "0px 20px 0px 36px", textAlign: "center", flexGrow: "1" })
  } else {
    expect(s.label, "ข้อความชิดตาม guideline").toMatchObject({ padding: "0px 4px 0px 16px", textAlign: "start", flexGrow: "0" })
  }
  return s
}

test("ปุ่ม LINE ทุกจุด (ร้าน/portal × ล็อกอิน/เชื่อม) หน้าตาเท่าเดิม", async ({ page, context, request, baseURL, step }) => {
  const key = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, key)
  const affiliate = await createPortalAffiliate(request)

  await step("ปุ่มล็อกอินของร้านและ portal", async () => {
    await page.goto(`/${CC}/account`)
    await expectLineButton(page.getByTestId("line-login-button").first(), "login")
    await expect(page.getByTestId("line-login-button-icon").first()).toBeVisible()
    await page.goto(`/${CC}/affiliate/login`)
    await expectLineButton(page.getByTestId("affiliate-line-login-button"), "login")
  })

  await step("ปุ่มเชื่อมของโปรไฟล์ร้านและ Profile ของ portal กว้างเท่ากัน", async () => {
    await signInAs(context, baseURL!, customer)
    await signInPortal(context, baseURL!, affiliate.token)
    await page.goto(`/${CC}/account/profile`)
    const shop = await expectLineButton(page.getByTestId("line-link-button"), "link")
    await page.goto(PROFILE)
    const portal = await expectLineButton(page.getByTestId("affiliate-line-link-button"), "link")
    expect(portal.root.width, "ข้อความเดียวกัน กว้างเท่ากัน").toBe(shop.root.width)
  })
})
