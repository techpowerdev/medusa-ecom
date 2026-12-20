// KYC-6a (spec 13 กฎ 4, 15, 23; ADR-053 D2–D4): ที่เดียวใน storefront ที่อ้าง @geothai/core — โหลดด้วย import() เท่านั้น
// (chunk แยก ไม่อยู่ใน bundle แรกของหน้าใด) แบบ promise เดียว; ค้น/จัดอันดับเองใน browser (ไม่ใช้ search() ของ library —
// ไม่มีแถวต่อรหัสไปรษณีย์และไม่ AND หลายคำ); ไม่มี request ไป backend/ภายนอก

/** ส่วนของ @geothai/core ที่ใช้ (รูปเดียวกับ export ของ package — loader ใน test ส่งข้อมูลจำลองรูปนี้ได้) */
type GeoThaiData = {
  provinces: () => { code: string; name_th: string }[]
  districts: (provinceCode: string) => { code: string; name_th: string }[]
  subdistricts: (districtCode: string) => { name_th: string; postal_codes: string[] }[]
}

type Named = { name_th: string }

/** แถวของ dataset (รูป `Address` ของ @geothai/core) — ใช้เฉพาะ name_th */
export type ThaiAddressRow = { subdistrict: Named; district: Named; province: Named }

export type StoredThaiArea = { subdistrict: string; district: string; province: string }

/** หนึ่งรายการต่อ (ตำบล, รหัสไปรษณีย์) — ค่าเป็นรูปที่เก็บ (toStoredArea) */
export type ThaiAddressOption = StoredThaiArea & { postal_code: string }

const BANGKOK = "กรุงเทพมหานคร"
const BANGKOK_DISTRICT_PREFIX = "เขต"

/**
 * ค่าที่เก็บ = name_th ของแถวตรงตัว ยกเว้นอำเภอของกรุงเทพฯ ที่ตัด "เขต" ที่ต้นชื่อ — ไม่ตัดคำนำหน้าแบบกว้าง (ตำบล "จ.ป.ร." คงเดิม);
 * สำเนาเดียวกับ backend (`modules/affiliate/utils/thai-address.ts`) ตรึงด้วย `tools/thai-address/stored-area-cases.json`
 */
export function toStoredArea(row: ThaiAddressRow): StoredThaiArea {
  const district =
    row.province.name_th === BANGKOK && row.district.name_th.startsWith(BANGKOK_DISTRICT_PREFIX)
      ? row.district.name_th.slice(BANGKOK_DISTRICT_PREFIX.length)
      : row.district.name_th
  return { subdistrict: row.subdistrict.name_th, district, province: row.province.name_th }
}

// ยาวก่อนสั้น — "ตำบล" ต้องถูกตัดก่อน "ต."
const QUERY_PREFIXES = ["จังหวัด", "อำเภอ", "ตำบล", "แขวง", "เขต", "ต.", "อ.", "จ."]
const MAX_RESULTS = 20
const THAI_CHAR = /[฀-๿]/g
const DIGIT = /\d/

/** กฎ 15b: normalize เฉพาะข้อความที่ผู้ใช้พิมพ์ — NFC, แยกคำด้วยช่องว่าง, ตัดคำนำหน้าที่ต้นแต่ละคำ, ทิ้งคำว่าง */
export function normalizeAddressQuery(query: string): string[] {
  return query
    .normalize("NFC")
    .split(/\s+/)
    .map((word) => {
      const prefix = QUERY_PREFIXES.find((p) => word.startsWith(p))
      return prefix ? word.slice(prefix.length) : word
    })
    .filter((word) => word !== "")
}

/** กฎ 15a: เริ่มค้นเมื่อมีตัวเลข ≥ 1 หรืออักษรไทย ≥ 2 (หลัง normalize) */
const searchable = (words: string[]) => {
  const joined = words.join("")
  return DIGIT.test(joined) || (joined.match(THAI_CHAR)?.length ?? 0) >= 2
}

type Entry = ThaiAddressOption & { keys: [string, string, string, string] }

function buildIndex(data: GeoThaiData): Entry[] {
  const entries: Entry[] = []
  for (const province of data.provinces()) {
    for (const district of data.districts(province.code)) {
      for (const subdistrict of data.subdistricts(district.code)) {
        const area = toStoredArea({ subdistrict, district, province })
        const keys = [area.subdistrict, area.district, area.province].map((v) => v.normalize("NFC"))
        // กฎ 15d: ตำบลหลายรหัส = หนึ่งรายการต่อรหัส (ไม่เดารหัสให้)
        for (const postal_code of subdistrict.postal_codes) {
          entries.push({ ...area, postal_code, keys: [keys[0], keys[1], keys[2], postal_code] })
        }
      }
    }
  }
  return entries
}

/** กฎ 15c: อันดับตามคำแรก — รหัสตรงทั้งหมด > ตำบลขึ้นต้น > อำเภอขึ้นต้น > จังหวัดขึ้นต้น > มีคำอยู่ข้างใน */
function rank(entry: Entry, first: string): number {
  const [subdistrict, district, province, postal] = entry.keys
  if (postal === first) return 0
  if (subdistrict.startsWith(first)) return 1
  if (district.startsWith(first)) return 2
  if (province.startsWith(first)) return 3
  return 4
}

function search(entries: Entry[], query: string): ThaiAddressOption[] {
  const words = normalizeAddressQuery(query)
  if (!searchable(words)) return []
  // กฎ 15b: ทุกคำต้องตรง (AND) โดยแต่ละคำตรงช่องใดก็ได้แบบ "มีคำอยู่ข้างใน"
  const matched = entries.filter((e) => words.every((w) => e.keys.some((k) => k.includes(w))))
  return matched
    .map((entry) => ({ entry, rank: rank(entry, words[0]) }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.entry.subdistrict.localeCompare(b.entry.subdistrict, "th") ||
        a.entry.district.localeCompare(b.entry.district, "th") ||
        a.entry.postal_code.localeCompare(b.entry.postal_code)
    )
    .slice(0, MAX_RESULTS)
    .map(({ entry: { subdistrict, district, province, postal_code } }) => ({ subdistrict, district, province, postal_code }))
}

export function createThaiAddressSearch(load: () => Promise<GeoThaiData>) {
  let cached: Promise<Entry[]> | null = null
  let loaded = false

  const loadIndex = (): Promise<Entry[]> => {
    if (!cached) {
      cached = load().then(
        (data) => {
          const entries = buildIndex(data)
          loaded = true
          return entries
        },
        (err) => {
          cached = null // โหลดล้มไม่ cache — ครั้งถัดไป (ปุ่มลองใหม่) import ใหม่
          throw err
        }
      )
    }
    return cached
  }

  return {
    /** กฎ 15 การโหลด (1)(2): prefetch ตอน idle / focus ระหว่างโหลดรอ promise เดียวกัน — reject เมื่อโหลดล้ม */
    preloadThaiAddress: async (): Promise<void> => {
      await loadIndex()
    },
    searchThaiAddress: async (query: string): Promise<ThaiAddressOption[]> => search(await loadIndex(), query),
    isThaiAddressLoaded: (): boolean => loaded,
  }
}

const defaultSearch = createThaiAddressSearch(() => import("@geothai/core"))

export const preloadThaiAddress = defaultSearch.preloadThaiAddress
export const searchThaiAddress = defaultSearch.searchThaiAddress
export const isThaiAddressLoaded = defaultSearch.isThaiAddressLoaded
