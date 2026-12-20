import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

// AF-22 (spec 05 กฎ 46, AC-54 static): ฟอร์มสมัคร/เข้าสู่ระบบของ portal ไม่ใช้ `<form action=>` ของ React 19
// (reset ฟอร์มหลัง action แม้ล้ม) — เจตนาเดิมคงไว้, กลไกตั้งแต่ SFUI-26i คือ `useActionForm` (spec 09 กฎ 100e, 106:
// submit ถูก preventDefault จึงไม่ reset) แทน `submitWithoutReset`; ปุ่ม disabled จาก isPending ของ action
// KYC-6b (spec 13 UI): ฟอร์มสมัครย้ายไป `register-form` (หน้า `/affiliate/register`) — หน้า login เหลือฟอร์มเดียว
const SOURCES = {
  login: readFileSync(path.resolve(__dirname, "modules/affiliate/components/auth-forms/index.tsx"), "utf8"),
  register: readFileSync(path.resolve(__dirname, "modules/affiliate/components/register-form/index.tsx"), "utf8"),
}

describe("AF-22 ฟอร์ม portal คงค่าหลัง error (กฎ 46 → spec 09 กฎ 100e)", () => {
  it.each(["login", "register"] as const)("%s: ไม่มี action={ บน <form และ import useActionForm (ไม่ใช้ submitWithoutReset แล้ว)", (name) => {
    const source = SOURCES[name]
    expect(source).not.toMatch(/<form[^>]*\saction=\{/)
    expect(source).toContain('import { useActionForm } from "@lib/hooks/use-action-form"')
    expect(source).not.toContain("submitWithoutReset")
  })

  it.each(["login", "register"] as const)("ฟอร์ม %s ผูก formProps ของ useActionForm (login.formProps / register.formProps) และปุ่มใช้ isPending", (name) => {
    const source = SOURCES[name]
    expect(source).toMatch(new RegExp(`const ${name} = useActionForm\\(`))
    expect(source).toMatch(new RegExp(`<form \\{\\.\\.\\.${name}\\.formProps\\}`))
    // KYC-6c1: ฟอร์มสมัครปิด loading ทั่วไประหว่างขั้นอัปเอกสาร (`isPending && !upload.uploading` — ปุ่มแสดง "กำลังอัปโหลดเอกสาร…" แทน)
    expect(source).toMatch(
      new RegExp(`<SubmitButton[^>]*isLoading=\\{${name}\\.isPending(?: && !upload\\.uploading)?\\}[^>]*data-testid="affiliate-${name}-submit"`)
    )
  })
})
