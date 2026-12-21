import { readFile } from "fs/promises"

import { ADMIN_UI_OPTIONS, adminText, fillDatePicker, loginAdmin } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"

// XP-N21 (spec 12 กฎ 44, AC-441): ปุ่ม "Export WHT" ของตาราง Payouts → FocusModal เลือกช่วง paid_at (DatePicker) → ดาวน์โหลด CSV
// ช่วงปี 2020 ไม่มี payout ที่จ่ายแล้ว → ไฟล์มีแค่ header (ไม่มีข้อมูลผู้รับ/เลขผู้เสียภาษีใน report/screenshot — PII)
// admin ล็อก lng=en; ปุ่มใน `action` ของ DataTable หาด้วย role + ชื่อภายใน wrapper `affiliate-payouts-table` (ADR-018) ที่เหลือหาด้วย testid
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-N21" },
})

const EXPORT_PATH = "/admin/affiliate/payouts/wht-export"
const en = (key: string) => adminText("en", "ecom-affiliate", key)
const HEADER =
  '"payout_id","method","status","paid_at","first_name","last_name","tax_id","address","amount","wht_rate","wht_amount","fee","net_amount"\r\n'

test("AC-441: Export WHT → เลือกช่วงด้วย DatePicker → ดาวน์โหลด affiliate-wht-*.csv; dblclick ได้ request เดียว", async ({
  page,
  step,
  evidence,
}) => {
  // โหลด admin bundle ครั้งแรกหลัง start (cold)
  test.setTimeout(120_000)
  const exports: string[] = []
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === EXPORT_PATH) exports.push(req.url())
  })
  const modal = page.getByRole("dialog")

  await step("เปิดแท็บ Payouts → กด Export WHT → FocusModal ช่วงเริ่มต้นเดือนก่อน", async () => {
    await loginAdmin(page)
    await page.goto(`${BACKEND_URL}/app/affiliate?tab=payouts`)
    const table = page.getByTestId("affiliate-payouts-table")
    await table.getByRole("button", { name: en("whtExport.button"), exact: true }).click({ timeout: 30_000 })
    await expect(modal.getByTestId("affiliate-wht-export-field-paid_from")).toBeVisible()
    await expect(modal.getByTestId("affiliate-wht-export-field-paid_to")).toBeVisible()
  })

  await step("เลือกช่วง ม.ค. 2020 แล้ว dblclick Download → ได้ไฟล์ชื่อ affiliate-wht-*.csv (BOM + header) และ request เดียว", async () => {
    await fillDatePicker(modal.getByTestId("affiliate-wht-export-field-paid_from"), "2020-01-01T00:00")
    await fillDatePicker(modal.getByTestId("affiliate-wht-export-field-paid_to"), "2020-02-01T00:00")
    await evidence("01-wht-export-modal")

    const download = page.waitForEvent("download")
    await modal.getByTestId("affiliate-wht-export-download").dblclick()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^affiliate-wht-\d{8}-\d{8}\.csv$/)
    // timezone ของ test = เวลาไทย (ADMIN_UI_OPTIONS); owner 2026-12-21: วันปลาย = วันสุดท้ายที่รวม (paid_to − 1 ms)
    expect(file.suggestedFilename()).toBe("affiliate-wht-20200101-20200131.csv")
    const content = await readFile(await file.path(), "utf8")
    expect(content).toBe(`\uFEFF${HEADER}`)

    // modal ปิดหลังสำเร็จ และไม่มี request ที่สอง (กันกดซ้ำ)
    await expect(modal).toBeHidden()
    await page.waitForTimeout(500)
    expect(exports).toHaveLength(1)
    expect(new URL(exports[0]).searchParams.get("paid_from")).toBe("2019-12-31T17:00:00.000Z")
  })
})
