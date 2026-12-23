import { expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { addToCartFromPdp } from "./support/server-action"

// SFUI (spec 09 กฎ 17, AC-17): ที่ 390×844 หน้าหลักของร้านไม่ล้นแนวนอน (scrollWidth <= innerWidth)
// สร้างใน SFUI-1a และทุก task ของ SFUI รันซ้ำ — ลูกค้าที่ login แล้ว + cart มีสินค้า 1 ชิ้น
test.use({
  viewport: { width: 390, height: 844 },
  evidenceTarget: { feature: "storefront-ui", taskId: "SFUI-1a" },
})

const PRODUCT = "t-shirt"

test("AC-17: หน้าแรก, store, PDP, cart, checkout, account, orders ที่ 390px ไม่ล้นแนวนอน", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)

  await step("ใส่สินค้า 1 ชิ้นลงตะกร้าจาก PDP", async () => {
    await page.goto(`/${CC}/products/${PRODUCT}`)
    await addToCartFromPdp(page, { request, pk, customer })
  })

  // SFUI-N5 (spec 09 กฎ 119, AC-501 (1)): ไม่รอ `networkidle` — หน้า checkout โหลด Stripe.js (`loadStripe` ของ PaymentWrapper
  // เมื่อมี NEXT_PUBLIC_STRIPE_KEY แบบ CI) ซึ่งยิง request ไป Stripe เองจน networkidle อาจไม่มา (แบบ CORE-N8 #1003)
  // → รอ element ของแต่ละหน้า (`ready` = data-testid) แล้ว `document.fonts.ready` ก่อนวัด
  const pages: { name: string; path: string; ready: string; evidenceName?: string }[] = [
    { name: "home", path: `/${CC}`, ready: "hero-title" },
    { name: "store", path: `/${CC}/store`, ready: "products-list" },
    { name: "pdp", path: `/${CC}/products/${PRODUCT}`, ready: "add-product-button", evidenceName: "01-pdp-390" },
    { name: "cart", path: `/${CC}/cart`, ready: "cart-container" },
    {
      name: "checkout",
      path: `/${CC}/checkout?step=address`,
      ready: "submit-address-button",
      evidenceName: "02-checkout-390",
    },
    // /account ที่ 390: เนื้อหา overview ซ่อน (`hidden small:block`) เหลือเมนูบัญชีแบบมือถือ
    { name: "account", path: `/${CC}/account`, ready: "mobile-account-nav" },
    { name: "orders", path: `/${CC}/account/orders`, ready: "orders-page-wrapper" },
  ]

  for (const { name, path, ready, evidenceName } of pages) {
    await step(`${name}: ${path} ไม่ล้นแนวนอน`, async () => {
      await page.goto(path, { waitUntil: "domcontentloaded" })
      // 15 วิ: รายการสินค้าของ /store มาจาก search ฝั่ง client (InstantSearch) หลัง hydrate — ช้ากว่า RSC เมื่อเครื่องมีโหลด (แบบ core-70)
      await expect(page.getByTestId(ready).first()).toBeVisible({ timeout: 15_000 })
      const { scrollWidth, innerWidth } = await page.evaluate(async () => {
        await document.fonts.ready
        return { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }
      })
      expect.soft(scrollWidth, `${path}: scrollWidth`).toBeLessThanOrEqual(innerWidth)
      if (evidenceName) await evidence(evidenceName)
    })
  }
})
