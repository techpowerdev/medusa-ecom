import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"
import zlib from "node:zlib"

import { BACKEND_URL, expect } from "./fixtures"
import { adminHeaders } from "./medusa"

// spec 13 KYC-5c (AC-431, spec 12 กฎ 42): ข้อมูลผู้รับเงินที่พร้อมถอน (profile ครบ + verified) สำหรับ e2e — แทนการตั้งข้อมูลรับเงินเดิมผ่าน admin API
// สร้างผ่าน API ของ portal จริง (`POST /affiliate/me/payee` + อัปเอกสารสังเคราะห์ `POST /affiliate/me/payee/documents/:kind`)
// แล้ว verify ผ่าน admin API `POST /admin/affiliate/affiliates/:id/payee/verify` (KYC-7b1 — แทนการตั้งสถานะใน DB ตรง)
// ข้อมูลปลอมทั้งหมด (spec 13 กฎ 13): เลขผู้เสียภาษีจาก checksum, ที่อยู่ชุดที่อยู่ใน dataset, ภาพเอกสารสร้างในโค้ด (สีพื้นล้วน ไม่มีข้อความ)
// ห้ามใส่เลขบัญชี/เลขผู้เสียภาษีใน title ของ step หรือข้อความ expect (spec 07 กฎ 30d4) — ข้อความ expect ในไฟล์นี้เป็นชื่อขั้นตอนคงที่

/** เลข 13 หลักที่ผ่าน checksum ของเลขประจำตัวประชาชนจาก 12 หลักแรก */
export const withCheckDigit = (first12: string) => {
  let sum = 0
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (13 - i)
  return `${first12}${(11 - (sum % 11)) % 10}`
}

/** ชุดตำบล/อำเภอ/จังหวัด/รหัสที่อยู่ใน dataset (spec 13 กฎ 4) — ค่าเดียวกับ helper integration ของ KYC-5a */
const PAYEE_ADDRESS = {
  address_line: "99/1 หมู่บ้านทดสอบ",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
}

/** CRC-32 (IEEE) ของ chunk PNG */
const crc32 = (bytes: number[]) => {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return (crc ^ 0xffffffff) >>> 0
}

const uint32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]

/** ภาพ PNG ขนาด 8×8 สีพื้นเดียว (RGB) สร้างในโค้ด เป็น base64 — ผ่านการตรวจ magic bytes ของ route อัปโหลด (ADR-052 D2) */
export const syntheticPngBase64 = ([r, g, b]: [number, number, number]) => {
  const size = 8
  const chunk = (type: string, data: number[]) => {
    const body = [...Array.from(type, (c) => c.charCodeAt(0)), ...data]
    return [...uint32(data.length), ...body, ...uint32(crc32(body))]
  }
  // bit depth 8, RGB (color type 2), compression/filter/interlace มาตรฐาน
  const header = [...uint32(size), ...uint32(size), 8, 2, 0, 0, 0]
  const row = [0, ...Array.from({ length: size }, () => [r, g, b]).flat()]
  const pixels = Array.from(zlib.deflateSync(new Uint8Array(Array.from({ length: size }, () => row).flat())))
  const png = [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk("IHDR", header),
    ...chunk("IDAT", pixels),
    ...chunk("IEND", []),
  ]
  return Buffer.from(png).toString("base64")
}

const DOCUMENTS = [
  { kind: "id_card", contentBase64: syntheticPngBase64([200, 220, 240]) },
  { kind: "bank_book", contentBase64: syntheticPngBase64([240, 230, 200]) },
] as const

/**
 * KYC-6c2 (spec 13 กฎ 18d, 19): อัปเอกสารสังเคราะห์ครบสองใบผ่าน API ของ portal (`POST /affiliate/me/payee/documents/:kind`)
 * ด้วย token ของ affiliate (ต้องมี actor_id — token หลัง login ไม่ใช่ token ตอน register identity) → `payee_complete = true` เมื่อ profile ครบ
 */
export async function uploadPayeeDocuments(request: APIRequestContext, token: string): Promise<void> {
  for (const { kind, contentBase64 } of DOCUMENTS) {
    const uploaded = await request.post(`${BACKEND_URL}/affiliate/me/payee/documents/${kind}`, {
      headers: { authorization: `Bearer ${token}` },
      data: { content_base64: contentBase64 },
    })
    expect(uploaded.status(), `อัปเอกสาร ${kind}`).toBe(200)
  }
}

export type PayeeBank = { bank_code?: string; account_number: string; account_name: string }

type PayeeResponse = { missing: string[]; ready_for_withdrawal: boolean; terms_current_version: string }

/**
 * spec 13 กฎ 2, 6, 7, 8: affiliate (pending/active) กรอกข้อมูลผู้รับเงินครบผ่าน portal API + อัปเอกสารทั้งสองชนิด แล้วถูก verify
 * → `missing` ว่าง (`ready_for_withdrawal`) — ทางถอนอ่านบัญชีจาก profile นี้ (spec 12 กฎ 42)
 * `bank.bank_code` ไม่ระบุ = `TH_KKB` (กสิกรไทย); `bank` ไม่ระบุ = เลขบัญชีสุ่ม 10 หลัก (KYC-12b — setup ของ payout manual ที่ไม่ได้ตรวจเลขบัญชี)
 * spec 13 กฎ 25 (KYC-12b): payout manual (สร้าง draft/mark paid) ต้อง verified เช่นกัน — e2e ที่สร้าง/mark paid ผ่าน admin เรียก helper นี้ก่อน
 */
export async function createVerifiedPayee(
  request: APIRequestContext,
  affiliate: { id: string; email: string; password: string },
  bank: PayeeBank = { account_number: `9${crypto.randomInt(1e8, 1e9)}`, account_name: "ทดสอบ อีทูอี" },
): Promise<void> {
  const login = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, {
    data: { email: affiliate.email, password: affiliate.password },
  })
  expect(login.status(), "affiliate login (payee)").toBe(200)
  const { token } = (await login.json()) as { token: string }
  const headers = { authorization: `Bearer ${token}` }

  const current = await request.get(`${BACKEND_URL}/affiliate/me/payee`, { headers })
  expect(current.status(), "อ่าน payee profile").toBe(200)
  const { terms_current_version } = (await current.json()) as PayeeResponse

  const saved = await request.post(`${BACKEND_URL}/affiliate/me/payee`, {
    headers,
    data: {
      account_type: "individual",
      first_name: "ทดสอบ",
      last_name: "อีทูอี",
      tax_id: withCheckDigit("110170023070"),
      phone: "081-234-5678",
      contact_email: "e2e-payee@example.com",
      address: { ...PAYEE_ADDRESS },
      bank: { bank_code: bank.bank_code ?? "TH_KKB", account_number: bank.account_number, account_name: bank.account_name },
      accept_terms_version: terms_current_version,
    },
  })
  expect(saved.status(), "บันทึก payee profile").toBe(200)

  await uploadPayeeDocuments(request, token)

  const beforeVerify = await request.get(`${BACKEND_URL}/affiliate/me/payee`, { headers })
  expect(((await beforeVerify.json()) as PayeeResponse).missing, "profile ครบ เหลือแค่การตรวจ").toEqual(["verification"])

  await verifyPayeeViaAdmin(request, affiliate.id)

  const after = await request.get(`${BACKEND_URL}/affiliate/me/payee`, { headers })
  const ready = (await after.json()) as PayeeResponse
  expect(ready.missing, "profile พร้อมถอนหลัง verify").toEqual([])
  expect(ready.ready_for_withdrawal, "ready_for_withdrawal").toBe(true)
}

/**
 * spec 13 กฎ 20 (KYC-7b1): แอดมินโหลด profile (`updated_at`) แล้ว verify ด้วย `expected_updated_at` เดียวกัน — token admin ผ่าน `adminHeaders` (ADR-040)
 * ไม่ assert body ของ response ในข้อความ expect (มีเลขบัญชีเต็ม — spec 07 กฎ 30d4)
 */
export async function verifyPayeeViaAdmin(request: APIRequestContext, affiliateId: string) {
  const headers = await adminHeaders(request)
  const url = `${BACKEND_URL}/admin/affiliate/affiliates/${affiliateId}/payee`
  const loaded = await request.get(url, { headers })
  expect(loaded.status(), "แอดมินโหลด payee profile").toBe(200)
  const { updated_at } = (await loaded.json()) as { updated_at: string }
  const verified = await request.post(`${url}/verify`, { headers, data: { expected_updated_at: updated_at } })
  expect(verified.status(), "แอดมิน verify payee profile").toBe(200)
}

/**
 * spec 13 กฎ 20, 25 (KYC-12b): แอดมิน reject profile (`expected_updated_at` เดียวกับที่โหลด) → ไม่ verified — payout manual สร้าง/mark paid ไม่ได้
 * จนแอดมิน verify ใหม่ (`verifyPayeeViaAdmin`) — เหตุผลเป็นข้อความคงที่ ไม่มีข้อมูลผู้ใช้
 */
export async function rejectPayeeViaAdmin(request: APIRequestContext, affiliateId: string) {
  const headers = await adminHeaders(request)
  const url = `${BACKEND_URL}/admin/affiliate/affiliates/${affiliateId}/payee`
  const loaded = await request.get(url, { headers })
  expect(loaded.status(), "แอดมินโหลด payee profile").toBe(200)
  const { updated_at } = (await loaded.json()) as { updated_at: string }
  const rejected = await request.post(`${url}/reject`, {
    headers,
    data: { expected_updated_at: updated_at, reason: "E2E: เอกสารไม่ชัด" },
  })
  expect(rejected.status(), "แอดมิน reject payee profile").toBe(200)
}
