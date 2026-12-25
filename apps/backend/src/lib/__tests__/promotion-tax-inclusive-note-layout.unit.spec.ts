import fs from "node:fs"
import path from "node:path"

import { withWidgetFirst } from "../widget-layout"
import {
  PROMOTION_TAX_NOTE_LAYOUT_ZONES,
  PROMOTION_TAX_NOTE_WIDGET_LAYOUT_KEY,
} from "../promotion-tax-inclusive-note-layout"

// CORE-N28 (spec 01 กฎข้อ 208, AC-588): dashboard 2.23.1 ทิ้ง `.before` → default layout ของ zone promotion ให้ widget VAT ขึ้นบนสุด
describe("promotion tax-inclusive note default layout", () => {
  it("targets the promotion list/details zones and the widget id declared in the widget config", () => {
    expect([...PROMOTION_TAX_NOTE_LAYOUT_ZONES]).toEqual(["promotion.list", "promotion.details"])
    const source = fs.readFileSync(path.join(__dirname, "../../admin/widgets/promotion-tax-inclusive-note.tsx"), "utf8")
    // admin-vite-plugin อ่าน `id` เฉพาะ string literal ใน defineWidgetConfig
    expect(source).toMatch(/defineWidgetConfig\(\{[^}]*id: "promotion-tax-inclusive-note"/)
    expect(PROMOTION_TAX_NOTE_WIDGET_LAYOUT_KEY).toBe("widget:promotion-tax-inclusive-note")
  })
})

describe("withWidgetFirst", () => {
  const KEY = "widget:some-note"

  it("puts the widget first when no layout exists", () => {
    expect(withWidgetFirst(undefined, KEY)).toEqual({ [KEY]: { order: -1 } })
    expect(withWidgetFirst(null, KEY)).toEqual({ [KEY]: { order: -1 } })
  })

  it("keeps the other entries of an existing default layout", () => {
    expect(withWidgetFirst({ "core:PromotionGeneralSection": { order: 2 }, "widget:x": { hidden: true } }, KEY)).toEqual({
      "core:PromotionGeneralSection": { order: 2 },
      "widget:x": { hidden: true },
      [KEY]: { order: -1 },
    })
  })

  it("does not override a placement the admin already chose for the widget", () => {
    expect(withWidgetFirst({ [KEY]: { hidden: true } }, KEY)).toBeNull()
  })
})
