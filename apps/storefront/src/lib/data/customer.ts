"use server"

import { sdk } from "@lib/config"
import {
  INVALID_CREDENTIALS_MESSAGE,
  friendlyErrorMessage,
} from "@lib/util/error-message"
import { addressSchema } from "@lib/forms/address"
import { type FieldErrorMap, formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import { trimInvisible } from "@lib/util/trim-invisible"
import { normalizeEmail } from "@lib/util/normalize-email"
import { HttpTypes } from "@medusajs/types"
import { FetchError } from "@medusajs/js-sdk"
import { isUncodedMedusaError } from "@lib/util/medusa-api-error"
import { revalidateTag } from "next/cache"
import { redirect, unstable_rethrow } from "next/navigation"
import {
  getAuthHeaders,
  getCacheOptions,
  getCacheTag,
  getCartId,
  getPendingCustomer,
  removeAuthToken,
  removeCartId,
  removePendingCustomer,
  setAuthToken,
  setPendingCustomer,
} from "./cookies"
import { addToCart } from "./cart"
import { getRegion } from "./regions"
import {
  PENDING_ADD_PARAM,
  PENDING_QUANTITY_PARAM,
  clampLineItemQuantity,
  loginPathForAddToCart,
  readPendingAddToCart,
} from "@lib/util/pending-add-to-cart"
import { isBuyReturnPath, readReturnTo } from "@lib/util/login-return"
import { ACCOUNT_CUSTOMER_FIELDS, loginNoticeRedirect, withCartAddedNotice } from "@lib/util/login-notice"
import { buyFromPermalink } from "@lib/util/server-cart"
import { restoreActiveCart } from "./active-cart"
import { medusaFetch } from "./medusa-fetch"
import { loginSchema, signupSchema } from "@lib/forms/auth"
import { profileNameSchema, profilePhoneSchema } from "@lib/forms/profile"

type SignupFields = { first_name: string; last_name: string; phone: string }

// SFUI-26b (spec 09 กฎ 98): ทุกกิ่งมี key `fieldErrors` ได้ (state ของ useActionForm)
export type CustomerAuthState =
  | ((
  // CORE-4f (กฎข้อ 62): `email` = อีเมลที่กรอกไว้ ฟอร์ม login/register ใช้เป็น defaultValue ไม่ให้หายเมื่อล้ม
  // CORE-4h (กฎข้อ 69): `reason` = discriminator ที่ไม่แสดงผล (UI/สมัครตัดสินจากค่านี้ ไม่เทียบข้อความ);
  // `fields` = ชื่อ/นามสกุล/เบอร์ที่กรอกในฟอร์มสมัคร ให้ฟอร์มใช้เป็น defaultValue เมื่อสมัครล้ม
  | {
      state: "error"
      error: string
      email?: string
      // CORE-73 (กฎข้อ 131): `email_exists` = สมัครด้วยอีเมลที่มีบัญชีแล้ว → ฟอร์มสมัครแสดงลิงก์เข้าสู่ระบบ
      reason?: "invalid_credentials" | "email_exists"
      fields?: SignupFields
    }
  // SFUI-26b (spec 09 กฎ 96b): ไม่ผ่าน schema (ไม่เรียก Medusa) → error ใต้ช่อง; `email`/`fields` = ค่าที่กรอก (ค่าเริ่มต้นของช่องเมื่อไม่มี JS — กฎ 101)
  | { state: "invalid"; fieldErrors: FieldErrorMap; email: string; fields?: SignupFields }
  | { state: "verification_required"; email: string }
  | { state: "success" }
  ) & { fieldErrors?: FieldErrorMap })
  | null

// Requests a verification email for the given customer. The request must be
// authenticated with a token tied to the auth identity (the token returned by
// register or by a login that requires verification).
async function requestVerificationEmail(email: string, token: string) {
  await sdk.auth.verification.request(
    {
      entity_id: email,
      entity_type: "email",
    },
    {
      authorization: `Bearer ${token}`,
    }
  )
}

// CORE-4f (กฎข้อ 62): ข้อความ error ของหน้า login/register เป็นไทยเสมอ ไม่ส่งข้อความอังกฤษของ auth provider
const LOGIN_FAILED_MESSAGE = "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const SIGNUP_FAILED_MESSAGE = "สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const EMAIL_TAKEN_MESSAGE = "อีเมลนี้มีบัญชีแล้ว"
const VERIFY_FAILED_MESSAGE = "ลิงก์ยืนยันนี้ไม่ถูกต้องหรือหมดอายุแล้ว เข้าสู่ระบบเพื่อรับอีเมลยืนยันใหม่"

const withEmail = (
  result: CustomerAuthState,
  email: string,
  fields?: SignupFields
): CustomerAuthState =>
  result?.state === "error" ? { ...result, email, ...(fields && { fields }) } : result

export const retrieveCustomer =
  async (): Promise<HttpTypes.StoreCustomer | null> => {
    const authHeaders = await getAuthHeaders()

    if (!("authorization" in authHeaders)) return null

    const headers = {
      ...authHeaders,
    }

    const next = {
      ...(await getCacheOptions("customers")),
    }

    return await sdk.client
      .fetch<{ customer: HttpTypes.StoreCustomer }>(`/store/customers/me`, {
        method: "GET",
        query: {
          fields: "*orders",
        },
        headers,
        next,
        cache: "force-cache",
      })
      .then(({ customer }) => customer)
      .catch(() => null)
  }

/**
 * CORE-102 (spec 01 กฎข้อ 164b): gate ของ layout `/account` — อ่านสด (`no-store`) เพราะ `retrieveCustomer` ใช้ `force-cache` ต่อ token
 * (key ของ fetch cache รวม header authorization) จึงแสดง customer เดิมแม้ token ใช้ไม่ได้แล้ว; อ่านเฉพาะ `ACCOUNT_CUSTOMER_FIELDS`;
 * error ใดๆ (รวม 401) → null = layout แสดง slot login ซึ่งเรียก `redirectIfStaleSession` พร้อม query ของหน้า (layout ไม่ได้รับ searchParams — qa #691 O2)
 */
export const retrieveAccountCustomer = async (): Promise<HttpTypes.StoreCustomer | null> => {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) return null

  return sdk.client
    .fetch<{ customer: HttpTypes.StoreCustomer }>(`/store/customers/me`, {
      method: "GET",
      query: { fields: ACCOUNT_CUSTOMER_FIELDS },
      headers,
      cache: "no-store",
    })
    .then(({ customer }) => customer)
    .catch(() => null)
}

// CORE-23 (spec 01 กฎข้อ 52): server action ที่ throw ข้าม boundary กลายเป็น "Minified React error #441" ใน prod
// (ข้อความจริงถูกตัดทิ้ง) → คืนผลเป็นข้อความไทยแทนการ throw; 401/403 (token หมดอายุ/ถูกลบ) → friendlyErrorMessage ให้เข้าสู่ระบบใหม่
export const updateCustomer = async (
  body: HttpTypes.StoreUpdateCustomer
): Promise<{ success: boolean; error: string | null }> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  try {
    await sdk.store.customer.update(body, {}, headers)
  } catch (error) {
    return {
      success: false,
      error: friendlyErrorMessage(error, "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"),
    }
  }

  const cacheTag = await getCacheTag("customers")
  revalidateTag(cacheTag, { expire: 0 })

  return { success: true, error: null }
}

/** state ของฟอร์มชื่อ/เบอร์ในหน้าโปรไฟล์ — `fieldErrors` key = `name` ของช่อง (spec 09 กฎ 98) */
export type ProfileFormState = { success: boolean; error: string | null; fieldErrors?: FieldErrorMap }

// SFUI-26c (spec 09 กฎ 94, 96b): ตรวจ schema เดียวกับฝั่ง client ก่อนเรียก Medusa — ไม่ผ่าน → fieldErrors ใต้ช่อง ไม่เรียก Store API
export const updateCustomerName = async (
  _currentState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> => {
  const parsed = profileNameSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return { success: false, error: null, fieldErrors: toFieldErrors(parsed.error) }
  }

  const { first_name, last_name } = parsed.data
  return updateCustomer({ first_name, last_name })
}

export const updateCustomerPhone = async (
  _currentState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> => {
  const parsed = profilePhoneSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return { success: false, error: null, fieldErrors: toFieldErrors(parsed.error) }
  }

  // CORE-23 (spec 01 กฎข้อ 49): ช่องว่าง = ลบเบอร์ (validator ของ POST /store/customers/me รับ phone เป็น null ได้) — schema ตัดช่องว่างแล้ว
  return updateCustomer({ phone: parsed.data.phone || null })
}

export async function signup(
  _currentState: unknown,
  formData: FormData
): Promise<CustomerAuthState> {
  const password = formData.get("password") as string
  const customerForm = {
    email: normalizeEmail(formData.get("email")),
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    phone: formData.get("phone") as string,
  }
  const fields = {
    first_name: customerForm.first_name ?? "",
    last_name: customerForm.last_name ?? "",
    phone: customerForm.phone ?? "",
  }
  // SFUI-26b (spec 09 กฎ 96b): ตรวจ schema ก่อนเรียก Medusa
  const parsed = signupSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return {
      state: "invalid",
      fieldErrors: toFieldErrors(parsed.error),
      email: String(formData.get("email") ?? ""),
      fields,
    }
  }

  let identityExists = false
  try {
    // CORE-83 (กฎข้อ 140, ADR-028): medusaFetch เพื่อได้ `type` ของ error; token ของ register ไม่ใช้ (completeLogin ขอใหม่)
    await medusaFetch<{ token: string }>("/auth/customer/emailpass/register", {
      email: customerForm.email,
      password,
    })
  } catch (error) {
    // An existing identity (for example, an admin user with the same email) is
    // expected and handled: the customer can still log in to link a customer
    // record. Any other error is surfaced.
    // Medusa core ไม่มี code ให้ error นี้ → ข้อยกเว้น IDENTITY_EXISTS ของ helper (status + type + ข้อความ)
    if (!isUncodedMedusaError(error, "IDENTITY_EXISTS")) {
      // CORE-4h (กฎข้อ 69a): 401 ของ register ไม่ได้แปลว่าต้องเข้าสู่ระบบใหม่ → ข้อความทั่วไปของการสมัคร
      return withEmail(
        { state: "error", error: SIGNUP_FAILED_MESSAGE },
        customerForm.email,
        fields
      )
    }
    identityExists = true
  }

  // Persist the extra signup fields. The customer record is created during
  // login, which is deferred until after email verification when the backend
  // requires it.
  await setPendingCustomer(customerForm)

  // Continue by logging in. The login response tells us whether the backend
  // requires email verification — we don't need a storefront-side flag.
  // CORE-73 (กฎข้อ 131): identity มีอยู่แล้ว → ห้าม login ให้ถ้ามี customer แล้ว (completeLogin คืน email_exists)
  const result = await completeLogin(customerForm.email, password, {
    rejectExistingCustomer: identityExists,
  })
  // อีเมลมีบัญชีอยู่แล้วและรหัสผ่านไม่ตรง → ข้อความเดียวกับรหัสถูก (ไม่บอกว่ารหัสถูก/ผิด)
  if (
    identityExists &&
    result?.state === "error" &&
    (result.reason === "invalid_credentials" || result.reason === "email_exists")
  ) {
    await removePendingCustomer()
    return withEmail(
      { state: "error", error: EMAIL_TAKEN_MESSAGE, reason: "email_exists" },
      customerForm.email,
      fields
    )
  }

  return withEmail(
    await continueAfterAuth(formData, result),
    customerForm.email,
    fields
  )
}

export async function login(
  _currentState: unknown,
  formData: FormData
): Promise<CustomerAuthState> {
  // SFUI-26b (spec 09 กฎ 96b): ตรวจ schema ก่อนเรียก Medusa
  const parsed = loginSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return { state: "invalid", fieldErrors: toFieldErrors(parsed.error), email: String(formData.get("email") ?? "") }
  }
  const email = normalizeEmail(formData.get("email"))
  const password = formData.get("password") as string

  return withEmail(
    await continueAfterAuth(formData, await completeLogin(email, password)),
    email
  )
}

// CORE-6 (spec 01 AC-6): guest ที่กด "Add to cart" ถูกส่งมาล็อกอินพร้อม variant ที่ค้างไว้
// ล็อกอินสำเร็จ → เพิ่มลง cart แล้วไปหน้า cart
// CORE-14 (AC-41): มาจาก /buy/... → ล็อกอินสำเร็จแล้วสร้าง cart จากลิงก์เดิมแล้วไป checkout
// (ไม่ redirect ไป route handler `/buy` จาก server action เพราะ client router ตาม redirect แบบ RSC ไม่ได้)
// CORE-30 (กฎข้อ 87): มาจากหน้ากลุ่ม/หน้าแรก → กลับหน้าเดิม (ไม่ join/สร้างทีมแทนลูกค้า)
// CORE-103 (กฎข้อ 165d): ลำดับเมื่อ login/สมัครสำเร็จ — (1) `notice=payment_received` → หน้า orders (กฎข้อ 151c)
// (2) `add_variant` ที่ผ่าน readPendingAddToCart → เพิ่มลง cart แล้วกลับหน้าที่กด (`return_to` + `notice=cart_added` — CORE-104)
// หรือ `/cart` เมื่อไม่มี `return_to` ที่ปลอดภัย (CORE-6/14b) (3) `return_to` ที่ผ่าน readReturnTo
// (`/buy/` → checkout, อื่นๆ → กลับหน้าเดิม) (4) อยู่หน้า `/account` (dashboard) — แทนลำดับเดิมของกฎข้อ 97/151 ที่ `return_to` มาก่อน
async function continueAfterAuth(
  formData: FormData,
  result: CustomerAuthState
): Promise<CustomerAuthState> {
  if (result?.state !== "success") {
    return result
  }
  // CORE-95 (กฎข้อ 151c): จ่ายบัตรแล้ว session หมด → หน้า orders (ค่าคงที่จาก notice ที่ผ่าน allow-list ไม่รับ path จากฟอร์ม)
  const noticeTo = loginNoticeRedirect(formData)
  if (noticeTo) {
    redirect(noticeTo)
  }
  const pending = readPendingAddToCart(formData)
  if (pending) {
    return addPendingToCart(pending, readReturnTo(formData))
  }
  const returnTo = readReturnTo(formData)
  if (returnTo && !isBuyReturnPath(returnTo)) {
    redirect(returnTo)
  }
  if (returnTo) {
    const url = new URL(returnTo, "http://storefront.invalid")
    const bought = await buyFromPermalink(
      url.pathname.slice("/buy/".length),
      url.searchParams.get("context/address_country")
    )
    if ("error" in bought || bought.next === "login") {
      return { state: "error", error: "error" in bought ? bought.error : "กรุณาเข้าสู่ระบบอีกครั้ง" }
    }
    redirect(`/${bought.countryCode}/checkout`)
  }
  return result
}

// CORE-14d (กฎ 58, owner 2026-10-27): ลูกค้าที่ล็อกอินอยู่แล้วเปิดลิงก์ `/account?add_variant=…` ไม่ถูกเพิ่มลง cart เอง
// (กด Back หลัง login แล้วเพิ่มซ้ำ / ลิงก์จากเว็บอื่น) — ต้องกดปุ่มยืนยัน (ฟอร์ม POST ใช้ได้แม้ปิด JS) ซึ่งเรียก action นี้
// readPendingAddToCart ตรวจรหัสประเทศ (กัน redirect ออกนอกร้าน) และ clamp quantity 1..100 ให้แล้ว
// CORE-14f (กฎ 65): ฟอร์มที่ถูกแก้ (country_code ผิดรูป/ไม่มี add_variant) → redirect ไป `/account` ของประเทศหลัก
// พร้อม add_error ให้แสดง add-variant-error แทนการ throw (= HTTP 500)
export async function confirmPendingAdd(formData: FormData): Promise<void> {
  const pending = readPendingAddToCart(formData)
  if (!pending) {
    const variantId = formData.get(PENDING_ADD_PARAM)?.toString()
    redirect(
      variantId
        ? loginPathForAddToCart(
            null,
            variantId,
            clampLineItemQuantity(formData.get(PENDING_QUANTITY_PARAM)?.toString()),
            { failed: true }
          )
        : "/account"
    )
  }
  await addPendingToCart(pending)
}

// CORE-14b (กฎ 26) / CORE-14d (กฎ 57): เพิ่ม variant ที่ค้างไว้ลง cart แล้วไปหน้า cart (หลัง login หรือกดปุ่มยืนยัน)
// CORE-104 (กฎข้อ 165d): `returnTo` (ผ่าน readReturnTo แล้ว — เฉพาะหลัง login/สมัคร) → กลับหน้านั้นพร้อม `notice=cart_added` แทน `/cart`;
// `/buy/…` ไม่ใช่หน้าที่กดเพิ่มลงตะกร้า → `/cart` ตามเดิม
// เพิ่มไม่สำเร็จ (variant ไม่มีอยู่/ขายไม่ได้/ถูกลบระหว่างทาง) → หน้าบัญชีพร้อม add_error ให้แสดง `add-variant-error`
// (คืน state error ตรงนี้จะหายไปเมื่อ layout สลับเป็น dashboard); redirect/notFound ส่งต่อด้วย unstable_rethrow
// ไม่ export — ผู้เรียกส่ง pending ที่ผ่าน readPendingAddToCart แล้วเท่านั้น
async function addPendingToCart(
  pending: NonNullable<ReturnType<typeof readPendingAddToCart>>,
  returnTo: string | null = null
): Promise<never> {
  let added = true
  try {
    // PAY-36 (spec 06 กฎข้อ 36d): addToCart คืนผลแทน throw — ผลที่มี `error` = เพิ่มไม่สำเร็จ → ทาง add_error เดิม;
    // resolve ที่ไม่มี `error` = สำเร็จ (เหมือนเดิม)
    const result = await addToCart(pending)
    if (result && "error" in result) {
      console.error("addPendingToCart failed", result.error)
      added = false
    }
  } catch (error) {
    unstable_rethrow(error)
    console.error(error)
    added = false
  }

  if (added) {
    redirect(
      returnTo && !isBuyReturnPath(returnTo)
        ? withCartAddedNotice(returnTo)
        : `/${pending.countryCode}/cart`
    )
  }

  // CORE-14f (กฎ 65): countryCode ที่ไม่ใช่ประเทศของ region ใด (เช่น `zz`) → `/account` ของประเทศหลัก ไม่ใช่ `/zz/…` (404)
  // CORE-23c (กฎข้อ 74e, review #150): log ก่อน fallback ไป `/account` ไม่กลืน error เงียบ
  const region = await getRegion(pending.countryCode).catch((error) => {
    console.error(error)
    return null
  })
  redirect(
    loginPathForAddToCart(region ? pending.countryCode : null, pending.variantId, pending.quantity, {
      failed: true,
    })
  )
}

// Logs the customer in and reconciles the customer record. The behavior is
// driven entirely by the backend's login response, so it works whether or not
// email verification is enabled.
async function completeLogin(
  email: string,
  password: string,
  opts: { rejectExistingCustomer?: boolean } = {}
): Promise<CustomerAuthState> {
  let result: Awaited<ReturnType<typeof sdk.auth.login>>

  try {
    result = await sdk.auth.login("customer", "emailpass", { email, password })
  } catch (error) {
    // CORE-4e: 401 ของ emailpass = "Invalid email or password" (อังกฤษ) → ข้อความไทย
    const status = (error as { status?: unknown } | null)?.status
    // CORE-4h (กฎข้อ 69a): คืน `reason` จาก status ให้ผู้เรียกตัดสิน แทนการเทียบข้อความที่แสดงผล
    return status === 401
      ? { state: "error", error: INVALID_CREDENTIALS_MESSAGE, reason: "invalid_credentials" }
      : { state: "error", error: friendlyErrorMessage(error, LOGIN_FAILED_MESSAGE) }
  }

  // A `location` is returned by third-party auth providers, which this flow
  // doesn't support.
  if (typeof result === "object" && "location" in result) {
    return {
      state: "error",
      error: "ร้านไม่รองรับวิธีเข้าสู่ระบบนี้",
    }
  }

  // The backend requires email verification and the customer hasn't verified
  // yet. Send the verification email and ask them to check their inbox.
  if (
    typeof result === "object" &&
    "verification_required" in result &&
    result.verification_required
  ) {
    try {
      await requestVerificationEmail(email, result.token)
    } catch (error) {
      // The customer can resend from the verification page.
      console.error(error)
    }
    return { state: "verification_required", email }
  }

  if (typeof result !== "string") {
    return {
      state: "error",
      error: "การยืนยันตัวตนต้องใช้ขั้นตอนเพิ่มเติมที่ร้านยังไม่รองรับ",
    }
  }

  let token = result

  // The token may not be tied to a customer record yet — right after
  // registration, or after verifying a brand-new account. Ask the backend:
  // `/store/customers/me` rejects tokens without a registered actor, so a
  // failed retrieve means we still need to create the customer, then log in
  // again to obtain a customer-bound token.
  // CORE-29: field เริ่มต้นของ `/store/customers/me` มี `metadata` → ใช้ `active_cart_id` จากการอ่านนี้ (ไม่ retrieve ซ้ำ)
  const existing = await sdk.store.customer
    .retrieve({}, { authorization: `Bearer ${token}` })
    .then(({ customer }) => customer)
    .catch(() => null)

  // CORE-73 (กฎข้อ 131): มาจากการสมัครด้วยอีเมลที่มี customer แล้ว → ไม่ตั้ง cookie (token ทิ้งไป)
  if (existing && opts.rejectExistingCustomer) {
    return { state: "error", error: EMAIL_TAKEN_MESSAGE, reason: "email_exists" }
  }

  if (!existing) {
    const pending = await getPendingCustomer()

    try {
      await sdk.store.customer.create(
        {
          email,
          first_name: pending?.first_name,
          last_name: pending?.last_name,
          phone: pending?.phone,
        },
        {},
        { authorization: `Bearer ${token}` }
      )

      token = (await sdk.auth.login("customer", "emailpass", {
        email,
        password,
      })) as string
    } catch (error) {
      return { state: "error", error: friendlyErrorMessage(error, LOGIN_FAILED_MESSAGE) }
    }

    await removePendingCustomer()
  }

  await setAuthToken(token)

  const customerCacheTag = await getCacheTag("customers")
  revalidateTag(customerCacheTag, { expire: 0 })

  let hasCartCookie: boolean
  try {
    hasCartCookie = await transferCart()
  } catch (error) {
    return { state: "error", error: friendlyErrorMessage(error, LOGIN_FAILED_MESSAGE) }
  }

  // CORE-29 (กฎข้อ 86b/c): ไม่มี cookie cart (ไม่มีมาแต่แรก หรือถูกทิ้งเพราะ 404) → กู้จาก metadata.active_cart_id;
  // มี cookie อยู่แล้ว → ไม่แตะ; กู้ไม่ได้ไม่ทำให้ login ล้ม
  // customer ที่เพิ่งสร้าง (existing = null) ยังไม่มี hint
  if (!hasCartCookie) {
    await restoreActiveCart(existing?.metadata)
  }

  return { state: "success" }
}

// Confirms a customer's email using the token from the verification link.
//
// The confirm route doesn't require authentication, so this works even when the
// customer opens the link on a different device than the one they signed up on.
export async function confirmEmailVerification(
  token: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await sdk.auth.verification.confirm({ code: token })
    return { success: true }
  } catch (error) {
    // CORE-4h (กฎข้อ 69d): ไม่ส่งข้อความดิบของ auth provider ("Invalid token") ให้หน้า verify-account
    return { success: false, error: friendlyErrorMessage(error, VERIFY_FAILED_MESSAGE) }
  }
}

export async function signout(countryCode: string) {
  await sdk.auth.logout()

  await removeAuthToken()

  const customerCacheTag = await getCacheTag("customers")
  revalidateTag(customerCacheTag, { expire: 0 })

  await removeCartId()

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })

  redirect(`/${countryCode}/account`)
}

/** คืน `true` เมื่อ cookie cart ยังอยู่หลังโอน (CORE-29 ใช้ตัดสินว่าต้องกู้ตะกร้าหรือไม่) */
export async function transferCart(): Promise<boolean> {
  const cartId = await getCartId()

  if (!cartId) {
    return false
  }

  const headers = await getAuthHeaders()

  // CORE-14c (spec 01 กฎข้อ 40): cookie ชี้ cart ของ customer อื่น → ownership ของ CORE-12 (ADR-013) ตอบ 404
  // → ทิ้ง cookie นั้นแทนการให้ login ล้ม; error อื่น (5xx/network) ส่งต่อตามเดิม
  let kept = true
  try {
    await sdk.store.cart.transferCart(cartId, {}, headers)
  } catch (error) {
    if (!(error instanceof FetchError) || error.status !== 404) {
      throw error
    }
    await removeCartId()
    kept = false
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })
  return kept
}

// CORE-63 (กฎข้อ 121b): ตัด white space + zero-width หัว/ท้ายของทุกช่องข้อความ; country_code มาจาก select ไม่แตะ
const text = (formData: FormData, name: string) => trimInvisible(String(formData.get(name) ?? ""))

const addressFields = (formData: FormData) => ({
  first_name: text(formData, "first_name"),
  last_name: text(formData, "last_name"),
  company: text(formData, "company"),
  address_1: text(formData, "address_1"),
  address_2: text(formData, "address_2"),
  city: text(formData, "city"),
  postal_code: text(formData, "postal_code"),
  province: text(formData, "province"),
  country_code: formData.get("country_code") as string,
})

/** state ของฟอร์มที่อยู่ในบัญชี — `fieldErrors` = ช่องบังคับที่ว่าง (SFUI-26d กฎ 98) */
export type AddressActionState = { success: boolean; error: string | null; fieldErrors?: FieldErrorMap }

// SFUI-26d (spec 09 กฎ 96b, 102a): ตรวจ schema ก่อนเรียก Store API — ช่องบังคับว่างหลังตัด (CORE-63) → error ใต้ช่อง ไม่มี error ระดับฟอร์ม
const invalidAddress = (formData: FormData): AddressActionState | null => {
  const parsed = addressSchema.safeParse(formDataToObject(formData))
  return parsed.success ? null : { success: false, error: null, fieldErrors: toFieldErrors(parsed.error) }
}

export const addCustomerAddress = async (
  currentState: Record<string, unknown>,
  formData: FormData
): Promise<AddressActionState> => {
  const invalid = invalidAddress(formData)
  if (invalid) return invalid

  const isDefaultBilling = (currentState.isDefaultBilling as boolean) || false
  const isDefaultShipping = (currentState.isDefaultShipping as boolean) || false

  const address = {
    ...addressFields(formData),
    phone: text(formData, "phone"),
    is_default_billing: isDefaultBilling,
    is_default_shipping: isDefaultShipping,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .createAddress(address, {}, headers)
    .then(async () => {
      const customerCacheTag = await getCacheTag("customers")
      revalidateTag(customerCacheTag, { expire: 0 })
      return { success: true, error: null }
    })
    .catch((err) => {
      console.error(err)
      return { success: false, error: friendlyErrorMessage(err) }
    })
}

export const deleteCustomerAddress = async (
  addressId: string
): Promise<void> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.customer
    .deleteAddress(addressId, headers)
    .then(async () => {
      const customerCacheTag = await getCacheTag("customers")
      revalidateTag(customerCacheTag, { expire: 0 })
      return { success: true, error: null }
    })
    .catch((err) => {
      console.error(err)
      return { success: false, error: friendlyErrorMessage(err) }
    })
}

export const updateCustomerAddress = async (
  currentState: Record<string, unknown>,
  formData: FormData
): Promise<AddressActionState> => {
  const addressId =
    (currentState.addressId as string) || (formData.get("addressId") as string)

  if (!addressId) {
    return { success: false, error: "ไม่พบที่อยู่ที่ต้องการแก้ไข" }
  }

  const invalid = invalidAddress(formData)
  if (invalid) return invalid

  // SFUI-30 (กฎ 114d): schema ผ่านแล้ว phone ไม่ว่างเสมอ → ส่งทุกครั้ง (ลบเบอร์ออกจากที่อยู่ไม่ได้)
  const address: HttpTypes.StoreUpdateCustomerAddress = { ...addressFields(formData), phone: text(formData, "phone") }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .updateAddress(addressId, address, {}, headers)
    .then(async () => {
      const customerCacheTag = await getCacheTag("customers")
      revalidateTag(customerCacheTag, { expire: 0 })
      return { success: true, error: null }
    })
    .catch((err) => {
      console.error(err)
      return { success: false, error: friendlyErrorMessage(err) }
    })
}
