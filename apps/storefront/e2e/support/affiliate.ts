import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"
import { Client } from "pg"

import { uploadPayeeDocuments } from "./affiliate-payee"
import { randomTaxId } from "./affiliate-register-form"
import { BACKEND_URL, expect } from "./fixtures"
import { Headers, adminHeaders, publishableKey } from "./medusa"

/**
 * KYC-6c2 (follow-up review #927): ส่วนของชื่อ affiliate ที่ไม่ซ้ำต่อ run และ**ไม่มีตัวเลข** (กฎ 2 ของ spec 13 — ชื่อ/นามสกุลห้ามมีตัวเลข)
 * = `prefix` + เวลาและเลขสุ่มที่แปลงตัวเลขเป็น a–j (ตัวเลขใน `prefix` ก็แปลง) ยาว ≤ 30 ตัว — ใช้เป็น `firstName` เพื่อหาแถวของ run นั้น
 */
export const letterTag = (prefix: string) =>
  `${prefix}${Date.now()}${crypto.randomInt(1e6)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)])

let termsVersion: Promise<string> | undefined

/** version ปัจจุบันของข้อตกลง affiliate (`GET /store/affiliate/terms-version` — spec 13 กฎ 16) อ่านครั้งเดียวต่อ worker */
export function affiliateTermsVersion(request: APIRequestContext): Promise<string> {
  termsVersion ??= (async () => {
    const pk = await publishableKey(request, await adminHeaders(request))
    const res = await request.get(`${BACKEND_URL}/store/affiliate/terms-version`, { headers: { "x-publishable-api-key": pk } })
    expect(res.status(), "GET terms-version").toBe(200)
    return ((await res.json()) as { terms_version: string }).terms_version
  })()
  return termsVersion
}

/**
 * KYC-6b2 (spec 13 กฎ 18c, AC-430): body ของ `POST /affiliate/register` ครบทุกช่อง — body เดิม `{ name, code }` ถูกปิดแล้ว
 * ข้อมูลปลอมทั้งหมด (กฎ 13): เลขผู้เสียภาษีสุ่มที่ผ่าน check digit, เลขบัญชีสุ่ม, อีเมลติดต่อสังเคราะห์;
 * `affiliate.name` = `<firstName> <lastName>` (ห้ามมีตัวเลข — กฎ 2)
 */
export async function affiliateRegisterBody(
  request: APIRequestContext,
  code: string,
  { firstName = "ทดสอบ", lastName = "อีทูอี" }: { firstName?: string; lastName?: string } = {}
) {
  return {
    code,
    first_name: firstName,
    last_name: lastName,
    tax_id: randomTaxId(),
    phone: "0812345678",
    contact_email: `contact-${code}@example.com`,
    address: {
      address_line: "99/1 ซอยทดสอบ",
      subdistrict: "พระบรมมหาราชวัง",
      district: "พระนคร",
      province: "กรุงเทพมหานคร",
      postal_code: "10200",
    },
    bank: { bank_code: "TH_KKB", account_number: `9${crypto.randomInt(1e8, 1e9)}`, account_name: `${firstName} ${lastName}` },
    accept_terms_version: await affiliateTermsVersion(request),
  }
}

/**
 * สมัคร affiliate (actor `affiliate`) แล้วให้ admin อนุมัติเป็น active (spec 05 กฎ 7) — คืน id, code และ email/password (login portal)
 * `email` ไม่ระบุ = `<code>@example.com` (AF-18 ระบุเองเพื่อได้อีเมลยาวคงที่); `code` ไม่ระบุ = `<prefix>-<suffix สุ่ม>` (AF-20 ระบุเองเพื่อได้รหัสยาว 32 ตัวคงที่)
 * `firstName`/`lastName` ไม่ระบุ = "ทดสอบ"/"อีทูอี" — `affiliate.name` = `<firstName> <lastName>` ตามกฎ 2 ของ spec 13 (ห้ามมีตัวเลข, ช่องละ ≤ 50 code point)
 * ส่งใน body สมัครจริง (KYC-6c2 / follow-up review #927: เลิกเขียน `affiliate.name` ใน DB ตรง)
 * KYC-6c2 (spec 13 กฎ 18d, 19): หลังสมัคร login แล้วอัปเอกสารสังเคราะห์ครบสองใบ → profile ครบ (`payee_complete = true`) เข้า portal ได้
 * (ยัง `pending_review` — การตรวจไม่ใช่เงื่อนไขเข้า portal; ต้องการ verified ใช้ `createVerifiedPayee`)
 * KYC-6c1: `withoutPayeeProfile: true` = จำลอง affiliate เดิมที่สมัครก่อน spec 13 (ไม่มีแถว profile — กฎ 2/18a) โดยลบแถว
 * `affiliate_payee_profile` ใน DB หลังสมัคร (body เดิม `{ name, code }` ถูกปิดใน KYC-6b2 และไม่มี API ลบ profile — แอดมินเขียน profile ไม่ได้: คำตัดสินข้อ 11)
 * → portal พาไปหน้าโปรไฟล์ (guard กฎ 19)
 */
export async function createActiveAffiliate(
  request: APIRequestContext,
  admin: Headers,
  options: {
    prefix?: string
    email?: string
    firstName?: string
    lastName?: string
    code?: string
    withoutPayeeProfile?: boolean
  } = {}
): Promise<{ id: string; code: string; email: string; password: string; name: string }> {
  const {
    prefix = "e2e-af2",
    firstName = "ทดสอบ",
    lastName = "อีทูอี",
    code = `${prefix}-${Date.now().toString(36)}${crypto.randomInt(1e6)}`,
    email = `${code}@example.com`,
  } = options
  const password = crypto.randomBytes(12).toString("hex")
  const reg = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass/register`, {
    data: { email, password },
  })
  expect(reg.status(), "affiliate auth register").toBe(200)
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await reg.json()).token}` },
    data: await affiliateRegisterBody(request, code, { firstName, lastName }),
  })
  expect(created.status(), "affiliate register").toBe(200)
  const { affiliate } = await created.json()
  if (options.withoutPayeeProfile) {
    await deletePayeeProfile(affiliate.id)
  } else {
    const login = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, { data: { email, password } })
    expect(login.status(), "affiliate login (อัปเอกสาร)").toBe(200)
    await uploadPayeeDocuments(request, (await login.json()).token)
  }
  const approved = await request.post(`${BACKEND_URL}/admin/affiliate/affiliates/${affiliate.id}`, {
    headers: admin,
    data: { status: "active" },
  })
  expect(approved.status(), "admin approve affiliate").toBe(200)
  return { id: affiliate.id, code, email, password, name: `${firstName} ${lastName}` }
}

/** KYC-6c1: ลบแถว profile ของ affiliate นี้ (ยังไม่มีเอกสาร — สมัครผ่าน API ไม่อัปไฟล์) → `GET /affiliate/me/payee` คืน `payee: null` */
async function deletePayeeProfile(affiliateId: string) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const { rowCount } = await db.query(`delete from affiliate_payee_profile where affiliate_id = $1`, [affiliateId])
    expect(rowCount, "ลบแถว payee profile (affiliate เดิม)").toBe(1)
  } finally {
    await db.end()
  }
}

/**
 * entry `approved` ของ affiliate ใส่ตรงใน DB (CI ตั้ง DATABASE_URL ให้ job e2e): การได้ entry approved ผ่าน flow จริง
 * ต้องรอ maturity job รายวัน (AF-4) ซึ่ง e2e สั่งรันไม่ได้ — payout สร้าง/จ่าย/ยกเลิกผ่าน admin API และ UI จริง
 * คืน id ของ entry (ADM-38 ใช้หาหน้าที่แถวอยู่ด้วย `pageOffsetOf`; ผู้เรียกเดิมไม่ใช้ค่าคืน)
 */
export async function insertApprovedEntry(
  affiliateId: string,
  programId: string,
  orderId: string,
  createdAt: Date,
  amount = "100",
) {
  const id = `affcom_e2e${crypto.randomBytes(6).toString("hex")}`
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query(
      `insert into affiliate_commission_entry
         (id, affiliate_id, program_id, order_id, amount, raw_amount, currency, status, created_at, updated_at)
       values ($1, $2, $3, $4, $6, $7, 'thb', 'approved', $5, $5)`,
      [
        id,
        affiliateId,
        programId,
        orderId,
        createdAt,
        amount,
        JSON.stringify({ value: amount, precision: 20 }),
      ],
    )
  } finally {
    await db.end()
  }
  return id
}

/**
 * ADM-8a (spec 08 AC-11): payout `draft` หลายแถวใส่ตรงใน DB ให้แท็บ Payouts มีมากกว่า 1 หน้า (entry_ids ว่าง — ใช้ดูรายการ/แบ่งหน้าเท่านั้น)
 * created_at ใหม่สุดก่อน (`createdAt` ของแถวแรก) คืน id ตามลำดับที่ตารางแสดง
 * ADM-37 (spec 08 AC-42a2): `reference` ใส่ให้ทุกแถว (ค่าเริ่มต้น null) — payout draft ที่มี reference ยาวยังมีปุ่ม `…` (paid ไม่มี — กฎ 10)
 * ADM-41 (spec 08 AC-46): `periodDays` = ช่วง period ย้อนหลังจาก created_at (ค่าเริ่มต้น 0 = วันเดียว — ช่วงจริงหลายวันทำให้คอลัมน์ Period กว้างขึ้น);
 * id ยาวเท่า id จริงของ Medusa (`affpay_` + ULID 26 ตัว) ให้ความกว้างคอลัมน์ Payout ตรงกับข้อมูลจริง
 */
export async function insertDraftPayouts(
  affiliateId: string,
  count: number,
  createdAt: Date,
  { reference = null, periodDays = 0 }: { reference?: string | null; periodDays?: number } = {},
) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  const ids: string[] = []
  try {
    for (let i = 0; i < count; i++) {
      const id = `affpay_e2e${crypto.randomBytes(12).toString("hex").slice(0, 23)}`
      const at = new Date(createdAt.getTime() - i * 1000)
      const from = new Date(at.getTime() - periodDays * 24 * 60 * 60 * 1000)
      await db.query(
        `insert into affiliate_payout
           (id, affiliate_id, amount, raw_amount, currency, period_from, period_to, status, entry_ids, reference, created_at, updated_at)
         values ($1, $2, 1, '{"value":"1","precision":20}', 'thb', $5, $3, 'draft', '{}', $4, $3, $3)`,
        [id, affiliateId, at, reference, from],
      )
      ids.push(id)
    }
  } finally {
    await db.end()
  }
  return ids
}
