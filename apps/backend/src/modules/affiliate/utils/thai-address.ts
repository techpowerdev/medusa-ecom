// spec 13 กฎ 4, 15g, 23 (ADR-053): ที่เดียวใน backend ที่อ้าง @geothai/core — package เป็น ESM-only แต่ backend
// ตั้ง "module": "Node16" (static import ได้ TS1479) จึงโหลดด้วย `await import()` แบบ cache promise และทุกฟังก์ชันที่ใช้ข้อมูลเป็น async
type GeoThai = typeof import("@geothai/core", { with: { "resolution-mode": "import" } })

type Named = { name_th: string }

/** แถวของ dataset (รูป `Address` ของ @geothai/core) — ใช้เฉพาะ name_th */
export type ThaiAddressRow = { subdistrict: Named; district: Named; province: Named }

export type StoredThaiArea = { subdistrict: string; district: string; province: string }

const BANGKOK = "กรุงเทพมหานคร"
const BANGKOK_DISTRICT_PREFIX = "เขต"

/**
 * ค่าที่เก็บ = name_th ของแถวตรงตัว ยกเว้นอำเภอของกรุงเทพฯ ที่ตัด "เขต" ที่ต้นชื่อ — ไม่ตัดคำนำหน้าแบบกว้าง (ตำบล "จ.ป.ร." คงเดิม);
 * สำเนาเดียวกับ storefront ตรึงด้วย `tools/thai-address/stored-area-cases.json`
 */
export function toStoredArea(row: ThaiAddressRow): StoredThaiArea {
  const district =
    row.province.name_th === BANGKOK && row.district.name_th.startsWith(BANGKOK_DISTRICT_PREFIX)
      ? row.district.name_th.slice(BANGKOK_DISTRICT_PREFIX.length)
      : row.district.name_th
  return { subdistrict: row.subdistrict.name_th, district, province: row.province.name_th }
}

export function createThaiAddressValidator(load: () => Promise<GeoThai>) {
  let cached: Promise<GeoThai> | null = null

  const loadData = (): Promise<GeoThai> => {
    if (!cached) {
      cached = load().catch((err) => {
        cached = null // โหลดล้มไม่ cache — ครั้งถัดไปลองใหม่
        throw err
      })
    }
    return cached
  }

  /** ชุด ตำบล/อำเภอ/จังหวัด (รูปที่เก็บ) + รหัสไปรษณีย์ ต้องตรงแถวใดแถวหนึ่งของ dataset */
  const isValidThaiAddress = async (
    subdistrict: string,
    district: string,
    province: string,
    postalCode: string
  ): Promise<boolean> => {
    const geo = await loadData()
    return geo
      .match({ subdistrict, district, province, postalCode })
      .some((row) => {
        const stored = toStoredArea(row)
        return (
          stored.subdistrict === subdistrict &&
          stored.district === district &&
          stored.province === province &&
          row.subdistrict.postal_codes.includes(postalCode)
        )
      })
  }

  return { isValidThaiAddress, loadThaiAddressData: loadData }
}

const defaultValidator = createThaiAddressValidator(async () => await import("@geothai/core"))

export const isValidThaiAddress = defaultValidator.isValidThaiAddress
export const loadThaiAddressData = defaultValidator.loadThaiAddressData
