import type { Liff } from "@line/liff"

// LINE-6a (spec 11 กฎ 12h, ADR-048 D5): ที่เดียวที่โหลด `@line/liff` — `import()` แบบ dynamic จึงไม่เข้า bundle ของหน้าอื่น
// เรียกได้เฉพาะจาก client component ของหน้า LINE (และ component รับ `liff.state` บน `/[cc]` — LINE-6c)
// build ที่ตั้ง `NEXT_PUBLIC_LIFF_STUB=true` (CI e2e เท่านั้น — image production ห้ามตั้ง) ใช้ `./liff-stub` แทน

/** ส่วนของ LIFF SDK ที่ storefront ใช้ (stub ทำเท่านี้) */
export type LiffClient = Pick<Liff, "init" | "isInClient" | "isLoggedIn" | "login" | "logout" | "getIDToken">

export async function loadLiff(): Promise<LiffClient> {
  if (process.env.NEXT_PUBLIC_LIFF_STUB === "true") {
    return (await import("./liff-stub")).liffStub
  }
  return (await import("@line/liff")).default
}
