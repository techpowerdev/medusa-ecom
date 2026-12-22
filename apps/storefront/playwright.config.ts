import { defineConfig, devices } from "@playwright/test"

// CORE-5: HTML report + screenshot ทุก step ทุก test (fixture `step` ใน e2e/support/fixtures.ts); ADR-037: trace เฉพาะ test ที่ล้ม
// (`retain-on-failure`) ใน playwright-report/ และ test-results/ ซึ่ง CI อัปโหลดเป็น artifact `e2e-evidence-<i>` ต่อ shard 14 วัน (ไม่เก็บใน git)
// OPS-43: CI retry test ที่ล้ม 1 ครั้ง (ในเครื่อง 0) + JSON report → tools/ci/e2e-flaky-summary.mjs สรุป flaky ใน job storefront-e2e
// screenshot สำคัญ (≤5 รูป, PNG ≤300KB) ลง docs/evidence/ เฉพาะเมื่อรันด้วย E2E_SAVE_EVIDENCE=1
const isCI = !!process.env.CI

// XP-N36 (spec 12 AC-477): spec ที่เขียนค่าตั้ง global `affiliate_setting` (singleton) ห้ามขนานกันเอง — รันใน project แยกที่ workers 1
// รายชื่อตรวจกับผล grep โดย e2e/affiliate-settings-project.unit.spec.ts (spec ใหม่ที่เขียน setting ต้องเพิ่มที่นี่)
const AFFILIATE_SETTINGS_SPECS = [
  "admin-row-menu-return-focus",
  "affiliate-admin-forms",
  "affiliate-admin-names",
  "affiliate-admin-payout-create",
  "affiliate-admin-payouts",
  "affiliate-admin-row-actions",
  "affiliate-portal-pages",
  "kyc-6c-payee-profile",
  "xp-8a-payout-settings",
  "xp-9-portal-withdraw",
]
const affiliateSettingsSpecs = new RegExp(`[/\\\\]e2e[/\\\\](${AFFILIATE_SETTINGS_SPECS.join("|")})\\.spec\\.ts$`)
const unitSpecs = /.*\.unit\.spec\.ts/
const chromiumUse = {
  ...devices["Desktop Chrome"],
  viewport: { width: 1280, height: 720 },
}

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  fullyParallel: false,
  forbidOnly: isCI,
  // spec ที่ retry แล้วเกิด side effect นอก DB ซ้ำตั้ง test.describe.configure({ retries: 0 }) เอง (spec 07 กฎข้อ 24a)
  retries: isCI ? 1 : 0,
  workers: isCI ? 1 : undefined,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    // นอก test-results/ และ playwright-report/ (CI อัปโหลดเป็น artifact e2e-results-<i>)
    ...(isCI ? [["json", { outputFile: "e2e-results/results.json" }] as const] : []),
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8000",
    viewport: { width: 1280, height: 720 },
    screenshot: "on",
    trace: "retain-on-failure",
    video: "off",
  },
  projects: [
    {
      // pure logic (กฎ evidence) — ไม่ต้องใช้ browser หรือ server
      name: "unit",
      testMatch: unitSpecs,
    },
    {
      name: "chromium",
      testIgnore: [unitSpecs, affiliateSettingsSpecs],
      use: chromiumUse,
    },
    {
      name: "chromium-affiliate-settings",
      testMatch: affiliateSettingsSpecs,
      workers: 1,
      use: chromiumUse,
    },
  ],
})
