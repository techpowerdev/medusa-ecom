import type { Liff } from "@line/liff"

// LINE-6a (spec 11 กฎ 12h, ADR-048 D5): ที่เดียวที่โหลด `@line/liff` — `import()` แบบ dynamic จึงไม่เข้า bundle ของหน้าอื่น
// เรียกได้เฉพาะจาก client component ของหน้า LINE และ component รับ `liff.state` บน `/[cc]` (LINE-6c — กฎ 12a)
// build ที่ตั้ง `NEXT_PUBLIC_LIFF_STUB=true` (CI e2e เท่านั้น — image production ห้ามตั้ง) ใช้ `./liff-stub` แทน
// LINE-6c (AC-343): ตั้ง `window.__LIFF_LOADED__` หลังโหลด — e2e ใช้ยืนยันว่าหน้าอื่นไม่โหลด SDK

/** ส่วนของ LIFF SDK ที่ storefront ใช้ (stub ทำเท่านี้) */
export type LiffClient = Pick<
  Liff,
  "init" | "isInClient" | "isLoggedIn" | "login" | "logout" | "getIDToken" | "getFriendship"
>

export async function loadLiff(): Promise<LiffClient> {
  const liff =
    process.env.NEXT_PUBLIC_LIFF_STUB === "true"
      ? (await import("./liff-stub")).liffStub
      : (await import("@line/liff")).default
  ;(window as unknown as { __LIFF_LOADED__?: boolean }).__LIFF_LOADED__ = true
  return liff
}

/** กฎ 15: รอ `liff.getFriendship()` ไม่เกินเท่านี้ — เกินแล้วล็อกอินต่อโดยไม่ส่ง `friend_flag` */
export const FRIENDSHIP_TIMEOUT_MS = 3000

/**
 * กฎ 15 (LINE-6c): สถานะเพื่อน OA ก่อนแลก id_token — ได้ boolean → ค่านั้น; ล้ม/ค้างเกิน 3 วิ/ไม่ใช่ boolean → `undefined`
 * (ไม่ส่ง `friend_flag` และล็อกอินต่อตามปกติ) ค่านี้มาจาก client — backend ใช้เป็นข้อมูลประกอบเท่านั้น
 */
export async function readFriendFlag(liff: LiffClient): Promise<boolean | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), FRIENDSHIP_TIMEOUT_MS)
  })
  try {
    const result = await Promise.race([Promise.resolve().then(() => liff.getFriendship()), timeout])
    const flag = (result as { friendFlag?: unknown } | null | undefined)?.friendFlag
    return typeof flag === "boolean" ? flag : undefined
  } catch {
    return undefined
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}
