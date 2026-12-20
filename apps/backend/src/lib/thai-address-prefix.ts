// spec 13 กฎ 27 (KYC-N1): ชุดชื่อกรุงเทพฯ + คำนำหน้าเขตปกครองไทย — ที่เดียวใน backend ใช้ทั้งตอนบันทึกที่อยู่กรอกเอง
// (modules/affiliate — กฎ 27a) และตอน map ไป Xendit (modules/xendit-payout — กฎ 27b); อยู่ `src/lib` เพราะ module ห้าม import ข้ามกัน
// pure logic ไม่อ้าง dataset (dataset อยู่ใน wrapper `modules/affiliate/utils/thai-address.ts` เท่านั้น — กฎ 4)

const BANGKOK = "กรุงเทพมหานคร"

const BANGKOK_NAMES = new Set(["กทม", "กทม.", "กรุงเทพ", "กรุงเทพฯ", BANGKOK])

export type ThaiAreaLevel = "subdistrict" | "district" | "province"

/** คำนำหน้าเต็มของแต่ละระดับ (กรุงเทพฯ ใช้ แขวง/เขต ต่างจังหวัดใช้ ตำบล/อำเภอ) */
const FULL_PREFIXES: Record<ThaiAreaLevel, readonly string[]> = {
  subdistrict: ["ตำบล", "แขวง"],
  district: ["อำเภอ", "เขต"],
  province: ["จังหวัด"],
}

/** รูปย่อ — ตัดเฉพาะเมื่อส่วนที่เหลือไม่มี "." (กันชื่อจริงที่เป็นอักษรย่อ เช่น ตำบล "จ.ป.ร.") */
const SHORT_PREFIXES: Record<ThaiAreaLevel, string> = { subdistrict: "ต.", district: "อ.", province: "จ." }

/** ค่า (trim แล้ว) อยู่ในชุดชื่อกรุงเทพฯ (กฎ 27a/b) */
export const isBangkokName = (value: string) => BANGKOK_NAMES.has(value.trim())

/**
 * NFC ไม่รวม นิคหิต + สระอา (U+0E4D U+0E32) เป็นสระอำ (U+0E33) — แป้นพิมพ์/IME บางตัวพิมพ์แบบแยก ("ตําบล" ≠ "ตำบล") (review #920)
 * dataset ไม่มี U+0E4D จึงไม่เปลี่ยนผลของที่อยู่จากรายการ (test invariant ทุกแถวใน client.unit.spec)
 */
const composeSaraAm = (value: string) => value.replace(/\u0E4D\u0E32/g, "\u0E33")

/** ค่าขึ้นต้นด้วยคำนำหน้าเต็มของระดับนั้นแล้ว — ตอน map ไม่เติมซ้อน (กฎ 27b); ตรวจหลังรวมสระอำ แต่ผู้เรียกส่งค่าเดิมต่อ */
export const hasFullAreaPrefix = (level: ThaiAreaLevel, value: string) => {
  const composed = composeSaraAm(value)
  return FULL_PREFIXES[level].some((prefix) => composed.startsWith(prefix))
}

/**
 * กฎ 27a: รวมสระอำ แล้วตัดคำนำหน้าที่ต้นค่าครั้งเดียวแล้ว trim; province ที่อยู่ในชุดชื่อกรุงเทพฯ → "กรุงเทพมหานคร"
 * ผลอาจเป็นค่าว่าง — ผู้เรียกตรวจความยาวเอง
 */
export const stripThaiAreaPrefix = (level: ThaiAreaLevel, raw: string): string => {
  const value = composeSaraAm(raw).trim()
  const full = FULL_PREFIXES[level].find((prefix) => value.startsWith(prefix))
  let out = value
  if (full) {
    out = value.slice(full.length).trim()
  } else if (value.startsWith(SHORT_PREFIXES[level])) {
    const rest = value.slice(SHORT_PREFIXES[level].length).trim()
    out = rest.includes(".") ? value : rest
  }
  return level === "province" && isBangkokName(out) ? BANGKOK : out
}
