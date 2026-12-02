import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

// CORE-4h (spec 01 กฎข้อ 69c): กันกดซ้ำของ login/register — SFUI-26k (spec 09 AC-271 (a)): hook useSubmitOnce ถูกลบ
// (กันกดซ้ำอยู่ใน useActionForm — dblclick = 1 action, unit ใน use-action-form.test.tsx)
// ถอด hook ออกจากฟอร์ม login/register แล้ว test นี้ต้องล้ม (static — renderToStaticMarkup ไม่แสดง onSubmit)
// SFUI-26b (spec 09 กฎ 100d): login/register ย้ายไป useActionForm — กันกดซ้ำอยู่ใน hook (dblclick = 1 action, unit ใน use-action-form.test.tsx)
// แทน useSubmitOnce; `progressive: true` คง action บน <form> (ส่งได้แบบไม่มี JS — กฎ 101)
describe("ฟอร์ม login/register กันกดซ้ำผ่าน useActionForm", () => {
  it.each(["login", "register"])("%s ผูก formProps ของ useActionForm (progressive) กับ <form>", (name) => {
    const source = readFileSync(
      path.resolve(__dirname, `modules/account/components/${name}/index.tsx`),
      "utf8"
    )
    expect(source).toMatch(/= useActionForm\(\{/)
    expect(source).toContain("progressive: true")
    expect(source).toMatch(/<form[^>]*\{\.\.\.formProps\}>/)
    expect(source).not.toContain("useSubmitOnce")
  })
})
