// spec 12 กฎ 22, 43a (XP-N19): ตั้งค่าธรรมเนียมถอน/อัตราหักภาษี ณ ที่จ่ายผ่าน POST /admin/affiliate/settings (ทางเดียวกับแอดมิน)
// ไม่ตั้งอัตรา = ปิดการถอนและการสร้าง payout manual → test ที่สร้าง payout ต้องตั้ง (ค่าที่คาดเดิม = "0")
type AdminApi = { post: (url: string, body: unknown, config: { headers: Record<string, string> }) => Promise<any> }

export type AffiliateSettingsInput = { withdrawal_fee?: string; withdrawal_wht_rate?: string }

/** POST settings แล้วคืนค่าที่บันทึก — ไม่ 200 → throw Error ที่มีแค่ status/body (ไม่ปล่อย error ของ axios — circular) */
export async function setAffiliateSettings(
  api: AdminApi,
  adminHeaders: Record<string, string>,
  settings: AffiliateSettingsInput
): Promise<{ withdrawal_fee: string | null; withdrawal_wht_rate: string | null }> {
  const res = await api
    .post("/admin/affiliate/settings", settings, { headers: adminHeaders })
    .catch((e: any) => {
      if (!e?.response) {
        throw new Error(String(e?.message))
      }
      return e.response
    })
  if (res.status !== 200) {
    throw new Error(`setAffiliateSettings ${res.status} ${JSON.stringify(res.data)}`)
  }
  return res.data
}
