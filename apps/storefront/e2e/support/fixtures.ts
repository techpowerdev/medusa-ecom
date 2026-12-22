import { test as base, expect } from "@playwright/test"

import { EvidenceTarget, evidenceFileName } from "./evidence-rules"
import { saveEvidencePng } from "./evidence-save"
import { REPO_ROOT } from "./paths"

export const BACKEND_URL =
  process.env.E2E_BACKEND_URL ??
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ??
  "http://localhost:9000"

/** OPS-N1 (spec 07 กฎข้อ 32a): ภาพท้าย step ห้ามรอนานกว่านี้ (ไม่มี actionTimeout ใน config → ไม่ตั้งเท่ากับรอจนหมดเวลาของ test) */
const STEP_SCREENSHOT_TIMEOUT_MS = 5_000
const STEP_NO_SHOT_DETAIL_MAX = 200

/** ส่วนของ Playwright `Page` ที่ step ใช้ — แยกไว้ให้ unit test ด้วย page ปลอมได้ (ไม่ต้องมี browser) */
export type StepPage = {
  url(): string
  isClosed(): boolean
  screenshot(options: { timeout: number }): Promise<Buffer>
}

/**
 * รัน body ของ step แล้วแนบภาพท้าย step แบบ best-effort (spec 07 กฎข้อ 32):
 * ถ่ายไม่ได้ → แนบ `<name> (ไม่มีภาพ)` (text/plain: ชื่อ error + ข้อความสั้น) แล้วไปต่อ; body throw → throw error ของ body เสมอ
 */
export const runStepWithScreenshot = async ({
  page,
  attach,
  name,
  body,
}: {
  page: StepPage
  attach: (name: string, options: { body: string | Buffer; contentType: string }) => Promise<void>
  name: string
  body: () => Promise<void>
}) => {
  try {
    await body()
  } finally {
    if (!page.isClosed() && page.url() !== "about:blank") {
      let png: Buffer | undefined
      let failure: string | undefined
      try {
        png = await page.screenshot({ timeout: STEP_SCREENSHOT_TIMEOUT_MS })
      } catch (error) {
        const e = error instanceof Error ? error : new Error(String(error))
        failure = `${e.name}: ${e.message}`.slice(0, STEP_NO_SHOT_DETAIL_MAX)
      }
      try {
        await (png
          ? attach(name, { body: png, contentType: "image/png" })
          : attach(`${name} (ไม่มีภาพ)`, { body: failure ?? "", contentType: "text/plain" }))
      } catch {
        // แนบไม่ได้ไม่ใช่สาเหตุให้ step ล้ม และต้องไม่บัง error ของ body
      }
    }
  }
}

/** ส่วนของ Playwright `Page` ที่ unrouteAfterTest ใช้ — unit ด้วย page ปลอมได้ (แบบ StepPage) */
export type UnroutePage = {
  isClosed(): boolean
  unrouteAll(options: { behavior: "ignoreErrors" }): Promise<void>
}

/**
 * OPS-N3 (spec 07 กฎข้อ 34a): ถอด route ทุกตัวของ page ตอนจบ test แบบ best-effort — route ที่ handler เรียก `route.fetch()`
 * (`promptpay-race`/`search-mock`/`server-action`) ค้างอยู่ตอน page ปิดได้ "Response has been disposed" นอก test;
 * `ignoreErrors` ไม่รอ handler ที่ค้าง, page ปิดแล้ว → ไม่เรียก, throw → กลืน (ไม่ใช่สาเหตุให้ test ล้ม)
 */
export const unrouteAfterTest = async (page: UnroutePage) => {
  if (page.isClosed()) return
  try {
    await page.unrouteAll({ behavior: "ignoreErrors" })
  } catch {
    // best-effort
  }
}

type Fixtures = {
  /** test.step ที่แนบ screenshot ของ page หลังจบ step เสมอ (รวมกรณี fail) ลงใน HTML report เท่านั้น ไม่เขียนลง docs/evidence */
  step: (title: string, body: () => Promise<void>) => Promise<void>
  /**
   * screenshot สำคัญ: แนบใน report เสมอ และเขียนลง docs/evidence/<feature>/<task-id>/<name>.png
   * เมื่อรันด้วย E2E_SAVE_EVIDENCE=1 และ spec ตั้ง evidenceTarget (ตรวจงบ ≤5 รูป, ≤300KB; โฟลเดอร์ครบ 5 รูป → warn ไม่เขียน)
   */
  evidence: (name: string) => Promise<void>
}

type Options = { evidenceTarget: EvidenceTarget | undefined }

export const test = base.extend<Fixtures & Options>({
  evidenceTarget: [undefined, { option: true }],

  // `provide` = use ของ Playwright (ชื่อ `use` ชน lint react-hooks/rules-of-hooks — แบบ fixture อื่นในไฟล์นี้)
  page: async ({ page }, provide) => {
    await provide(page)
    await unrouteAfterTest(page)
  },

  step: async ({ page }, provide, testInfo) => {
    let n = 0
    await provide(async (title, body) => {
      const index = String(++n).padStart(2, "0")
      await base.step(title, () =>
        runStepWithScreenshot({
          page,
          attach: (name, options) => testInfo.attach(name, options),
          name: `step-${index} ${title}`,
          body,
        })
      )
    })
  },

  evidence: async ({ page, evidenceTarget }, provide, testInfo) => {
    await provide(async (name) => {
      const fileName = evidenceFileName(name)
      const png = await page.screenshot()
      await testInfo.attach(`evidence ${fileName}`, {
        body: png,
        contentType: "image/png",
      })
      // CORE-5c: อ่าน env ตอนเรียก และเขียนได้เฉพาะโฟลเดอร์ของ evidenceTarget (ไม่ตั้ง → ไม่เขียน)
      saveEvidencePng({
        save: process.env.E2E_SAVE_EVIDENCE === "1",
        target: evidenceTarget,
        repoRoot: REPO_ROOT,
        name,
        png,
        specFile: testInfo.file,
      })
    })
  },
})

export { expect }
