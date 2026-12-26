import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"
import { isServerAction } from "./support/server-action"

// SFUI-N18 (spec 09 กฎ 134, AC-696–697): ปุ่มของ wrapper `@/components/button` ไม่ transition property ของ layout
// (padding/width/height/margin) — เดิม `transition-all` ของ shadcn ทำให้ padding ค่อยๆ กลับ 12px → 16px (150ms) หลังจบ loading
// (`has-[>svg]:px-3` ตอนมี Spinner — root cause CORE-N37 #1122) · hover/focus ยังมี transition สี/ring
// ปุ่มตัวอย่าง: `sign-in-button` (SubmitButton → wrapper, isLoading ระหว่าง action) — ไม่ต้องมีลูกค้า: login อีเมลสุ่มได้ error เสมอ
test.use({ evidenceTarget: { feature: "r77", taskId: "SFUI-N18" } })

const LAYOUT = /^(padding|margin|width|height|min-|max-|inset|top|left|right|bottom|gap)/

type Probe = { runs: string[]; busy: number; endPadding: string[] }

test("AC-696/697: ปุ่มจบ loading แล้ว padding ไม่ animate; hover/focus ยังมี transition สี/ring", async ({ page, step }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/${CC}/account`)
  const button = page.getByTestId("sign-in-button")
  await expect(button).toBeVisible()

  await step("computed transition-property ไม่มี all/layout และมีสี/ring/opacity 150ms", async () => {
    const props = (await button.evaluate((el) => getComputedStyle(el).transitionProperty)).split(/,\s*/)
    expect(props).not.toContain("all")
    expect(props.filter((p) => LAYOUT.test(p))).toEqual([])
    for (const p of ["color", "background-color", "border-color", "box-shadow", "opacity"]) expect(props).toContain(p)
    await expect(button).toHaveCSS("transition-duration", /^0\.15s(, 0\.15s)*$/)
  })

  await step("loading → จบ: ไม่มี transitionrun ของ layout และ padding = ค่าปกติทันทีที่ aria-busy หาย", async () => {
    const final = await button.evaluate((el) => getComputedStyle(el).paddingLeft)
    // ถ่วง server action 600ms — ให้ช่วง loading ยาวพอที่ transition เข้า loading (16→12px) จบก่อน แล้วค่อยวัดตอนออก
    await page.route(`**/${CC}/account**`, async (route) => {
      if (!isServerAction(route.request())) return route.fallback()
      await new Promise((r) => setTimeout(r, 600))
      return route.fallback()
    })
    // SFUI-N21 (spec 09 กฎ 135d, AC-732): ถอด route ใน finally — assertion ล้มกลาง step แล้ว route ถ่วงไม่ค้างไปถึง step ถัดไป
    try {
      await button.evaluate((el) => {
        const probe: Probe = { runs: [], busy: 0, endPadding: [] }
        ;(window as unknown as { __n18: Probe }).__n18 = probe
        el.addEventListener("transitionrun", (e) => probe.runs.push((e as TransitionEvent).propertyName))
        // microtask หลัง React commit (ก่อน paint) — getComputedStyle flush style: ถ้ามี transition ของ padding จะได้ค่าเริ่ม (12px) ไม่ใช่ค่าปลายทาง
        new MutationObserver(() => {
          if (el.getAttribute("aria-busy") === "true") probe.busy++
          else probe.endPadding.push(getComputedStyle(el).paddingLeft)
        }).observe(el, { attributes: true, attributeFilter: ["aria-busy"] })
      })
      await page.getByTestId("email-input").fill(`sfui-n18-${Date.now()}@example.com`)
      await page.getByTestId("password-input").fill("wrong-password-n18")
      await button.click()
      await expect(page.getByTestId("login-error-message")).toBeVisible()
      await expect(button).not.toHaveAttribute("aria-busy")
      await button.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => undefined))))
      const probe = await page.evaluate(() => (window as unknown as { __n18: Probe }).__n18)
      expect(probe.busy, "ปุ่มเข้า loading จริง").toBeGreaterThan(0)
      expect(probe.runs.filter((p) => LAYOUT.test(p)), "transitionrun ของ layout").toEqual([])
      expect(probe.endPadding.length, "เห็นจังหวะจบ loading").toBeGreaterThan(0)
      for (const p of probe.endPadding) expect(p, "padding-left ทันทีที่จบ loading").toBe(final)
    } finally {
      await page.unrouteAll({ behavior: "ignoreErrors" })
    }
  })

  await step("hover → transition background-color; keyboard focus → transition box-shadow (ring)", async () => {
    await page.evaluate(() => {
      ;(window as unknown as { __n18: Probe }).__n18.runs = []
    })
    await page.mouse.move(0, 0)
    await button.hover()
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __n18: Probe }).__n18.runs))
      .toContain("background-color")
    await page.mouse.move(0, 0)
    await page.getByTestId("password-input").focus()
    for (let i = 0; i < 5; i++) {
      if (await button.evaluate((el) => document.activeElement === el)) break
      await page.keyboard.press("Tab")
    }
    await expect(button).toBeFocused()
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __n18: Probe }).__n18.runs))
      .toContain("box-shadow")
    const runs = await page.evaluate(() => (window as unknown as { __n18: Probe }).__n18.runs)
    expect(runs.filter((p) => LAYOUT.test(p))).toEqual([])
  })
})
