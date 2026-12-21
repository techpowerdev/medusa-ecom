import type { APIRequestContext, Page, Request } from "@playwright/test"
import crypto from "node:crypto"
import { Client } from "pg"

import { createActiveAffiliate, insertApprovedEntry } from "./support/affiliate"
import { createVerifiedPayee, verifyPayeeViaAdmin } from "./support/affiliate-payee"
import { fillAffiliateRegisterForm, fillPayeeRegisterFields } from "./support/affiliate-register-form"
import { setWithdrawalSettings } from "./support/affiliate-settings"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { THAI } from "./support/thai-text"

// KYC-6c1 (spec 13 AC-428 ยกเว้นข้อ guard; กฎ 6, 11, 20; ADR-052 D2) + KYC-6c2 (ข้อ guard — กฎ 19; เบอร์โทรไม่มี +66 ใน UI — คำตัดสิน owner 2026-12-20):
// หน้าโปรไฟล์ของ portal — ฟอร์มแก้ข้อมูลผู้รับเงิน (component เดียวกับหน้าสมัคร) + เอกสารฟอร์มละไฟล์ (ทำงานได้แม้ไม่มี JS) + สถานะการตรวจ
// + ลิงก์ในการ์ดถอน + ขั้นอัปเอกสารหลังสมัคร (สำเร็จ → portal, ล้ม → หน้าโปรไฟล์ + notice retry)
// ข้อมูลปลอมทั้งหมด (กฎ 13): เลขผู้เสียภาษีสุ่มที่ผ่าน checksum, รูป PNG สังเคราะห์ — title ของ step/ข้อความ expect ไม่มีค่าที่กรอก (spec 07 กฎ 30d4)
test.use({ evidenceTarget: { feature: "affiliate-payee", taskId: "KYC-6c2" } })

const DAY = 24 * 60 * 60 * 1000
const PROFILE_PATH = `/${CC}/affiliate/profile`
const PROGRAMS_PATH = `/${CC}/affiliate/programs`
/** KYC-6c2 (กฎ 19): หน้าที่ guard พามา — หน้าโปรไฟล์ + `?payee=required` */
const PAYEE_REQUIRED_URL = new RegExp(`${PROFILE_PATH}\\?payee=required$`)
const REGISTER_PATH = `/${CC}/affiliate/register`
const MAX_BYTES = 10 * 1024 * 1024
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** ไฟล์ที่ขึ้นต้นด้วย magic bytes ของ PNG ขนาดตามต้องการ (backend ตรวจ magic + ขนาด — ADR-052 D2) */
const pngOf = (bytes: number) => {
  const buffer = Buffer.alloc(bytes)
  buffer.set(PNG_MAGIC)
  return { name: "doc.png", mimeType: "image/png", buffer }
}
const GIF = { name: "doc.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00;", "binary") }

const uniqueCode = (prefix: string) => `${prefix}-${Date.now().toString(36)}${crypto.randomInt(1e6)}`

async function db<T>(fn: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    return await fn(client)
  } finally {
    await client.end()
  }
}

/** login portal — `landing` = URL ที่คาดหลัง login (ค่าเริ่มต้นหน้าแรกของ portal; profile ไม่ครบ → guard พาไปหน้าโปรไฟล์) */
async function login(page: Page, who: { email: string; password: string }, landing = new RegExp(`/${CC}/affiliate(\\?|$)`)) {
  await page.goto(`/${CC}/affiliate/login`)
  await page.getByTestId("affiliate-login-email").fill(who.email)
  await page.getByTestId("affiliate-login-password").fill(who.password)
  await page.getByTestId("affiliate-login-submit").click()
  // CORE-43: server action login ใช้หลายวินาทีตอนเครื่องโหลดสูง/เพิ่ง start — รอผลจริงแทน timeout 5 วิของ assertion
  await expect(page).toHaveURL(landing, { timeout: 30_000 })
}

/** guard (กฎ 19): อยู่หน้าโปรไฟล์พร้อม notice affiliate-payee-required และไม่ใช่หน้า programs */
async function expectPayeeRequired(page: Page) {
  await expect(page).toHaveURL(PAYEE_REQUIRED_URL, { timeout: 30_000 })
  await expect(page.getByTestId("affiliate-payee-required")).toHaveText(THAI)
  await expect(page.getByTestId("affiliate-programs-page")).toHaveCount(0)
}

/** server action อัปเอกสาร (FormData part `kind`) — React เข้ารหัส FormData ของ action เป็น multipart ชื่อ part `_<n>_<name>` */
const isUploadAction = (request: Pick<Request, "method" | "headers" | "postData">) =>
  isServerAction(request, (body) => /name="_\d+_kind"/.test(body))

/** นับ server action อัปเอกสารที่ส่งไป `path` (page.route แบบ continue — header next-action ของ event `request` เป็น provisional) */
async function countUploadActions(page: Page, path: string) {
  const seen: string[] = []
  await page.route(`**${path}`, async (route) => {
    if (isUploadAction(route.request())) seen.push(route.request().url())
    await route.continue()
  })
  return seen
}

/** ค่าธรรมเนียมเป็นค่า global — คืนค่าเดิมหลังจบไฟล์ (แบบ xp-9: ไม่มีแถวเดิม = ลบแถว → ปิดการถอน) */
let feeBefore: { exists: boolean; withdrawal_fee: string | null; raw_withdrawal_fee: unknown } | undefined

test.beforeAll(async () => {
  feeBefore = await db(async (c) => {
    const { rows } = await c.query(
      `select withdrawal_fee::text, raw_withdrawal_fee from affiliate_setting where scope = 'global' and deleted_at is null`
    )
    return rows[0] ? { exists: true, ...rows[0] } : { exists: false, withdrawal_fee: null, raw_withdrawal_fee: null }
  })
})

test.afterAll(async () => {
  if (!feeBefore) return
  const before = feeBefore
  await db(async (c) => {
    if (!before.exists) {
      await c.query(`delete from affiliate_setting where scope = 'global'`)
    } else {
      await c.query(
        `update affiliate_setting set withdrawal_fee = $1::numeric, raw_withdrawal_fee = $2, updated_at = now()
           where scope = 'global' and deleted_at is null`,
        [before.withdrawal_fee, before.raw_withdrawal_fee === null ? null : JSON.stringify(before.raw_withdrawal_fee)]
      )
    }
  })
})

async function createProgram(request: APIRequestContext, admin: Headers) {
  const { program } = await ok(
    await request.post(`${BACKEND_URL}/admin/affiliate/programs`, {
      headers: admin,
      data: {
        name: `E2E KYC-6c1 ${crypto.randomBytes(3).toString("hex")}`,
        starts_at: new Date(Date.now() - 30 * DAY).toISOString(),
        ends_at: new Date(Date.now() + DAY).toISOString(),
        commission_value: 10,
        // variant ที่ไม่มีจริง: ไม่แย่งการ์ดสินค้าของ e2e อื่น
        scope: { variant_ids: [`variant_e2e_kyc6c1_${crypto.randomBytes(3).toString("hex")}`] },
        status: "published",
      },
    }),
    "สร้างโปรแกรม"
  )
  return program.id as string
}

/** ขอถอนผ่าน portal API ด้วยยอดที่ API แสดง (spec 12 กฎ 5) → payout xendit `requested` (ล็อกการแก้ข้อมูล — กฎ 11) */
async function requestWithdrawal(request: APIRequestContext, who: { email: string; password: string }) {
  const { token } = await ok(
    await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, { data: { email: who.email, password: who.password } }),
    "affiliate login"
  )
  const headers = { authorization: `Bearer ${token}` }
  const quote = await ok(await request.get(`${BACKEND_URL}/affiliate/me/withdrawable`, { headers }), "ยอดถอนได้")
  expect(quote.payout_ready, "พร้อมถอน").toBe(true)
  await ok(
    await request.post(`${BACKEND_URL}/affiliate/me/withdrawals`, {
      headers,
      data: { expected_amount: quote.amount, expected_fee: quote.fee, expected_wht_amount: quote.wht_amount },
    }),
    "ขอถอน"
  )
}

test("AC-428: affiliate เดิมกรอกข้อมูลผู้รับเงิน → อัปเอกสาร (GIF/เกิน 10 MB/10 MB พอดี) → รอตรวจ → แก้หลังตรวจกลับเป็นรอตรวจ → การ์ดถอนมีลิงก์ → ล็อกระหว่างมีคำขอถอน", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const who = await createActiveAffiliate(request, admin, { prefix: "e2e-kyc6c1", withoutPayeeProfile: true })
  const uploads = await countUploadActions(page, PROFILE_PATH)
  const verification = page.getByTestId("affiliate-payee-verification")

  await step("KYC-6c2 guard: affiliate เดิม (ไม่มี profile) login → หน้าโปรไฟล์ + affiliate-payee-required; เปิด programs ตรง → ถูกพากลับ", async () => {
    await login(page, who, PAYEE_REQUIRED_URL)
    await expectPayeeRequired(page)
    await page.goto(PROGRAMS_PATH)
    await expectPayeeRequired(page)
    await evidence("05-guard-payee-required")
  })

  await step("affiliate เดิม (ไม่มี profile) เปิดหน้าโปรไฟล์: ฟอร์มข้อมูลผู้รับเงิน + เอกสารยังอัปไม่ได้ + รายการที่ขาด", async () => {
    await page.goto(PROFILE_PATH)
    await expect(page.getByTestId("affiliate-payee-form")).toHaveAttribute("novalidate", "")
    await expect(page.getByTestId("affiliate-payee-missing")).toHaveText(THAI)
    await expect(page.getByTestId("affiliate-payee-documents-locked")).toHaveText(THAI)
    await expect(page.getByTestId("affiliate-payee-id-card-file")).toBeDisabled()
    await expect(verification).toHaveCount(0)
    await expect(page.getByTestId("affiliate-payout-info-status")).toHaveText(THAI)
    // หน้าโปรไฟล์ไม่มีช่องไฟล์ในฟอร์มแก้ข้อมูล (เอกสารอยู่ในฟอร์มละไฟล์)
    await expect(page.getByTestId("affiliate-payee-form").locator('input[type="file"]')).toHaveCount(0)
  })

  await step("กรอกทุกช่อง + ยอมรับข้อตกลง → บันทึก → สถานะรอตรวจ และอัปเอกสารได้", async () => {
    await fillPayeeRegisterFields(page, `contact-${who.email}`, { documents: false })
    await page.getByTestId("affiliate-payee-submit").click()
    await expect(page.getByTestId("affiliate-payee-saved")).toHaveText(THAI, { timeout: 30_000 })
    await expect(verification).toContainText("รอตรวจ")
    await expect(page.getByTestId("affiliate-payee-documents-locked")).toHaveCount(0)
    await expect(page.getByTestId("affiliate-payee-id-card-file")).toBeEnabled()
    // หลังบันทึก เลขผู้เสียภาษี/เลขบัญชีกลับเป็นว่าง (เว้นว่าง = คงเดิม) พร้อมบอก 4 ตัวท้าย
    await expect(page.getByTestId("affiliate-payee-tax-id")).toHaveValue("")
    await expect(page.getByTestId("affiliate-payee-tax-id-saved")).toHaveText(THAI)
    await expect(page.getByTestId("affiliate-payee-terms")).toHaveCount(0)
    await evidence("01-profile-saved-pending")
  })

  await step("KYC-6c2 เบอร์โทร: reload → ช่องแสดง 0XXXXXXXXX ไม่มี +66 ทั้งในค่าและข้อความของช่อง (DB เก็บ +66)", async () => {
    await page.reload()
    const phone = page.getByTestId("affiliate-payee-phone")
    await expect(phone).toHaveValue("0812345678")
    await expect(page.locator('[data-slot="field"]', { has: phone })).not.toContainText("+66")
    const stored = await db(async (c) =>
      (await c.query(`select phone from affiliate_payee_profile where affiliate_id = $1`, [who.id])).rows[0]?.phone
    )
    expect(stored === "+66812345678", "DB เก็บเบอร์แบบ E.164").toBe(true)
  })

  await step("KYC-6c2 guard: กรอกทุกช่อง + ข้อตกลงแล้วแต่ยังไม่มีเอกสาร → เปิด programs ยังถูกพากลับ (ทั้ง goto และกดแถบนำทาง)", async () => {
    await page.goto(PROGRAMS_PATH)
    await expectPayeeRequired(page)
    // เปลี่ยนหน้าแบบ client (layout ไม่ render ใหม่) — guard ต้องอยู่ในหน้า
    await page.getByTestId("affiliate-nav-programs").click()
    await expectPayeeRequired(page)
    await page.goto(PROFILE_PATH)
  })

  await step("GIF → error ไทยใต้ช่องไฟล์ ไม่มี request อัปโหลด", async () => {
    await page.getByTestId("affiliate-payee-id-card-file").setInputFiles(GIF)
    await page.getByTestId("affiliate-payee-id-card-upload").click()
    await expect(page.getByTestId("affiliate-payee-id-card-file-error")).toHaveText(/JPG, PNG หรือ PDF/)
    expect(uploads, "request ของ server action อัปเอกสาร").toEqual([])
  })

  await step("ไฟล์เกิน 10 MB → error ฝั่ง client ไม่มี request", async () => {
    await page.getByTestId("affiliate-payee-id-card-file").setInputFiles(pngOf(MAX_BYTES + 1))
    await page.getByTestId("affiliate-payee-id-card-upload").click()
    await expect(page.getByTestId("affiliate-payee-id-card-file-error")).toContainText("10 MB")
    expect(uploads, "request ของ server action อัปเอกสาร").toEqual([])
  })

  await step("ไฟล์ 10,485,760 ไบต์พอดี (บัตร) ผ่าน server action → สถานะมีวันที่ ไม่มีรูป/ลิงก์ในส่วนเอกสาร", async () => {
    await page.getByTestId("affiliate-payee-id-card-file").setInputFiles(pngOf(MAX_BYTES))
    await page.getByTestId("affiliate-payee-id-card-upload").click()
    await expect(page.getByTestId("affiliate-payee-id-card-status")).toContainText("อัปโหลดแล้ว", { timeout: 60_000 })
    await expect(page.getByTestId("affiliate-payee-id-card-status")).toHaveText(/\d/)
    await expect(page.getByTestId("affiliate-payee-id-card-file-error")).toHaveCount(0)
    expect(uploads.length, "server action อัปเอกสาร 1 ครั้ง").toBe(1)
    await expect(page.getByTestId("affiliate-payee-documents").locator("img, a, iframe, object, embed")).toHaveCount(0)
  })

  await step("อัปรูปสมุดบัญชี → ครบ ไม่มีรายการที่ขาด สรุปว่ารอแอดมินตรวจ", async () => {
    await page.getByTestId("affiliate-payee-bank-book-file").setInputFiles(pngOf(256))
    await page.getByTestId("affiliate-payee-bank-book-upload").click()
    await expect(page.getByTestId("affiliate-payee-bank-book-status")).toContainText("อัปโหลดแล้ว", { timeout: 30_000 })
    await expect(page.getByTestId("affiliate-payee-missing")).toHaveCount(0)
    await expect(page.getByTestId("affiliate-payout-info-status")).toContainText("รอแอดมินตรวจ")
    await evidence("02-documents-uploaded")
  })

  await step("KYC-6c2 guard: เอกสารครบสองใบ (ยังรอตรวจ) → กดแถบนำทาง programs เปิดได้; notice หายแม้ URL มี payee=required", async () => {
    await page.getByTestId("affiliate-nav-programs").click()
    await expect(page).toHaveURL(new RegExp(`${PROGRAMS_PATH}$`), { timeout: 30_000 })
    await expect(page.getByTestId("affiliate-programs-page")).toBeVisible()
    await page.goto(`${PROFILE_PATH}?payee=required`)
    await expect(verification).toContainText("รอตรวจ")
    await expect(page.getByTestId("affiliate-payee-required")).toHaveCount(0)
  })

  await step("การ์ดถอน: profile ยังไม่ verified → notice + ลิงก์ affiliate-withdraw-payee-link ไปหน้าโปรไฟล์", async () => {
    // XP-N23: ค่าธรรมเนียม 15 + อัตราหักภาษี "0" (ไม่ตั้งอัตรา = ถอนไม่ได้ — spec 12 กฎ 43a)
    await setWithdrawalSettings(request, admin, { withdrawal_fee: "15" })
    await page.goto(`/${CC}/affiliate/payouts`)
    const card = page.getByTestId("affiliate-withdraw-card")
    await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "payout_info")
    await expect(card.getByTestId("affiliate-withdraw-notice")).toContainText("รอแอดมินตรวจ")
    await card.getByTestId("affiliate-withdraw-payee-link").click()
    await expect(page).toHaveURL(new RegExp(`${PROFILE_PATH}$`))
  })

  await step("แอดมิน verify (admin API ของ KYC-7b1) แล้ว affiliate แก้เบอร์โทร → บันทึก → กลับเป็นรอตรวจ (กฎ 20)", async () => {
    await verifyPayeeViaAdmin(request, who.id)
    await page.reload()
    await expect(verification).toContainText("ตรวจแล้ว")
    await page.getByTestId("affiliate-payee-phone").fill("0898765432")
    await page.getByTestId("affiliate-payee-submit").click()
    await expect(page.getByTestId("affiliate-payee-saved")).toHaveText(THAI, { timeout: 30_000 })
    await expect(verification).toContainText("รอตรวจ")
  })

  await step("มีคำขอถอน requested → แก้แล้วกดบันทึก → ข้อความล็อกภาษาไทย (กฎ 11)", async () => {
    await verifyPayeeViaAdmin(request, who.id)
    const programId = await createProgram(request, admin)
    await insertApprovedEntry(who.id, programId, `order_e2e_kyc6c1_${crypto.randomBytes(6).toString("hex")}`, new Date(Date.now() - DAY), "600")
    await requestWithdrawal(request, who)
    await page.reload()
    await page.getByTestId("affiliate-payee-phone").fill("0812345679")
    await page.getByTestId("affiliate-payee-submit").click()
    await expect(page.getByTestId("affiliate-payee-error")).toContainText("คำขอถอน", { timeout: 30_000 })
    await expect(verification).toContainText("ตรวจแล้ว")
    await evidence("03-profile-locked")
  })
})

test.describe("ไม่มี JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("AC-428: ปิด JavaScript → อัปรูปบัตรผ่าน affiliate-payee-id-card-upload-form ได้ (progressive) และกลับเป็นรอตรวจ", async ({
    page,
    request,
    step,
  }) => {
    const admin = await adminHeaders(request)
    const who = await createActiveAffiliate(request, admin, { prefix: "e2e-kyc6c1n" })
    await createVerifiedPayee(request, who, { account_number: "1234567890", account_name: "E2E KYC-6c1" })

    await step("login แบบไม่มี JS → หน้าโปรไฟล์แสดงตรวจแล้ว", async () => {
      await login(page, who)
      await page.goto(PROFILE_PATH)
      await expect(page.getByTestId("affiliate-payee-verification")).toContainText("ตรวจแล้ว")
    })

    await step("เลือกไฟล์แล้วกดอัปโหลด (ฟอร์ม POST ปกติ) → สถานะมีวันที่ และสถานะการตรวจกลับเป็นรอตรวจ", async () => {
      const form = page.getByTestId("affiliate-payee-id-card-upload-form")
      await form.getByTestId("affiliate-payee-id-card-file").setInputFiles(pngOf(512))
      await Promise.all([page.waitForLoadState("load"), form.getByTestId("affiliate-payee-id-card-upload").click()])
      await expect(page.getByTestId("affiliate-payee-verification")).toContainText("รอตรวจ", { timeout: 30_000 })
      await expect(page.getByTestId("affiliate-payee-id-card-status")).toHaveText(/\d/)
    })
  })
})

test("AC-428: สมัครหน้าใหม่พร้อมไฟล์สองใบ (มี JS) → เข้า portal ทันที และหน้าโปรไฟล์มีวันที่อัปของเอกสารทั้งสอง", async ({
  page,
  step,
}) => {
  const code = uniqueCode("e2e-kyc6c1r")
  const uploads = await countUploadActions(page, REGISTER_PATH)

  await step("กรอกหน้าสมัครครบพร้อมไฟล์ → สมัคร → อัปเอกสารสองครั้ง → /th/affiliate", async () => {
    await page.goto(REGISTER_PATH)
    await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
    await fillAffiliateRegisterForm(page, { email: `${code}@example.com`, password: crypto.randomBytes(12).toString("hex"), code })
    await page.getByTestId("affiliate-register-submit").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`), { timeout: 60_000 })
    expect(uploads.length, "server action อัปเอกสาร").toBe(2)
  })

  await step("หน้าโปรไฟล์: สถานะเอกสารทั้งสองมีวันที่ ไม่มี notice retry", async () => {
    await page.goto(PROFILE_PATH)
    await expect(page.getByTestId("affiliate-payee-id-card-status")).toContainText("อัปโหลดแล้ว")
    await expect(page.getByTestId("affiliate-payee-bank-book-status")).toContainText("อัปโหลดแล้ว")
    await expect(page.getByTestId("affiliate-payee-document-retry")).toHaveCount(0)
    await expect(page.getByTestId("affiliate-payee-verification")).toContainText("รอตรวจ")
  })
})

test("AC-428: สมัครสำเร็จแต่อัปเอกสารล้ม (server action ตอบ 500) → หน้าโปรไฟล์ + notice affiliate-payee-document-retry", async ({
  page,
  step,
  evidence,
}) => {
  const code = uniqueCode("e2e-kyc6c1f")

  await step("จำลอง server action อัปเอกสารตอบ 500 แล้วสมัคร → ไปหน้าโปรไฟล์พร้อม notice retry", async () => {
    await page.route(`**${REGISTER_PATH}`, async (route) => {
      if (isUploadAction(route.request())) return route.fulfill({ status: 500, body: "" })
      return route.continue()
    })
    await page.goto(REGISTER_PATH)
    await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
    await fillAffiliateRegisterForm(page, { email: `${code}@example.com`, password: crypto.randomBytes(12).toString("hex"), code })
    await page.getByTestId("affiliate-register-submit").click()
    await expect(page).toHaveURL(new RegExp(`${PROFILE_PATH}\\?documents=retry$`), { timeout: 60_000 })
    await expect(page.getByTestId("affiliate-payee-document-retry")).toHaveText(
      "สมัครสำเร็จ แต่อัปโหลดเอกสารไม่สำเร็จ กรุณาอัปโหลดอีกครั้ง"
    )
    await expect(page.getByTestId("affiliate-payee-id-card-status")).toContainText("ยังไม่ได้อัปโหลด")
    await evidence("04-register-upload-retry")
  })

  await step("KYC-6c2 guard: เอกสารยังไม่ครบ → เปิด programs ถูกพากลับหน้าโปรไฟล์", async () => {
    await page.unrouteAll({ behavior: "ignoreErrors" })
    await page.goto(PROGRAMS_PATH)
    await expectPayeeRequired(page)
  })
})
