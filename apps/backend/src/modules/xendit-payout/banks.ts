// spec 12 กฎ 7 (ADR-050 D4, D6): รายการธนาคารไทยที่โอนผ่าน Xendit ได้ — ค่าคงที่เดียวของทั้งระบบ (validator admin, portal label, request)
// `code` = `channel_code` ของ Xendit (`TH_` prefix) — id ภายใน ไม่ส่งไป Xendit; `swift` = routing_value_1 ของ request v3 (routing_type_1 "SWIFT")
// ยืนยันแล้วกับ `GET /payouts_channels?currency=THB` ของ Xendit test mode 2026-12-20 (กฎ 36, XP-N13 — fixture `__tests__/fixtures/th-payout-channels.json`);
// XP-11 เรียกซ้ำแล้วแทน fixture ถ้าต่าง แล้วแก้ที่ไฟล์นี้ + request.ts เท่านั้น
export type XenditThBank = {
  code: string
  /** ชื่อสั้นภาษาไทย (portal แสดง "<name_th> •••• 1234" โดยช่องว่างหน้า 4 ตัวท้ายเป็น U+00A0 — กฎ 6, 34) */
  name_th: string
  name_en: string
  swift: string
}

export const XENDIT_TH_BANK_CODES: readonly XenditThBank[] = Object.freeze([
  { code: "TH_BBL", name_th: "กรุงเทพ", name_en: "Bangkok Bank", swift: "BKKBTHBK" },
  { code: "TH_KKB", name_th: "กสิกรไทย", name_en: "Kasikornbank", swift: "KASITHBK" },
  { code: "TH_KTB", name_th: "กรุงไทย", name_en: "Krungthai Bank", swift: "KRTHTHBK" },
  { code: "TH_SCB", name_th: "ไทยพาณิชย์", name_en: "Siam Commercial Bank", swift: "SICOTHBK" },
  { code: "TH_BAY", name_th: "กรุงศรีอยุธยา", name_en: "Bank of Ayudhya (Krungsri)", swift: "AYUDTHBK" },
  { code: "TH_TTB", name_th: "ทหารไทยธนชาต", name_en: "TMBThanachart Bank", swift: "TMBKTHBK" },
  { code: "TH_GSB", name_th: "ออมสิน", name_en: "Government Savings Bank", swift: "GSBATHBK" },
  { code: "TH_BAA", name_th: "ธ.ก.ส.", name_en: "Bank for Agriculture and Agricultural Cooperatives", swift: "BAABTHBK" },
  { code: "TH_GHB", name_th: "อาคารสงเคราะห์", name_en: "Government Housing Bank", swift: "GOHUTHB1" },
  { code: "TH_UOB", name_th: "ยูโอบี", name_en: "United Overseas Bank (Thai)", swift: "UOVBTHBK" },
  { code: "TH_CIMB", name_th: "ซีไอเอ็มบี ไทย", name_en: "CIMB Thai Bank", swift: "UBOBTHBK" },
  { code: "TH_KNB", name_th: "เกียรตินาคินภัทร", name_en: "Kiatnakin Phatra Bank", swift: "KKPBTHBK" },
  { code: "TH_TISCO", name_th: "ทิสโก้", name_en: "TISCO Bank", swift: "TFPCTHB1" },
  { code: "TH_LHB", name_th: "แลนด์ แอนด์ เฮ้าส์", name_en: "Land and Houses Bank", swift: "LAHRTHB2" },
  { code: "TH_ICBC", name_th: "ไอซีบีซี (ไทย)", name_en: "ICBC (Thai)", swift: "ICBKTHBK" },
  { code: "TH_IBT", name_th: "อิสลามแห่งประเทศไทย", name_en: "Islamic Bank of Thailand", swift: "TIBTTHBK" },
])

/** ธนาคารของรหัสนี้ หรือ undefined ถ้าไม่อยู่ในรายการ */
export const findXenditThBank = (code: string | null | undefined): XenditThBank | undefined =>
  XENDIT_TH_BANK_CODES.find((bank) => bank.code === code)
