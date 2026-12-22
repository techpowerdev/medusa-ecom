// CORE-78 (spec 01 กฎข้อ 136d): แบ่งหน้าจาก `?page=` (1-based) ร่วมกันของ /account/orders (CORE-68) และ /account/vouchers (EV-7e)

/** CORE-N1 (spec 01 กฎข้อ 182): หน้าสูงสุดที่ส่งไป backend — เกินนี้ offset ใหญ่จน listOrders/listCustomerEvouchers ล้ม */
export const MAX_PAGE = 10000

/**
 * ?page= (1-based) → page + offset; ค่าที่ไม่ใช่จำนวนเต็มบวก → หน้า 1; เกิน MAX_PAGE → MAX_PAGE (หน้าแล้ว redirect หน้าสุดท้ายเอง)
 * CORE-N7 (spec 01 กฎข้อ 188): `canonical` = false เมื่อมี ?page= แต่ผิดรูป → หน้า redirect ไป URL ที่ไม่มี page
 */
export const pageFromSearchParam = (page: string | string[] | undefined, pageSize: number) => {
  const valid = typeof page === "string" && /^[1-9]\d*$/.test(page)
  const n = valid ? Math.min(Number(page), MAX_PAGE) : 1
  return { page: n, offset: (n - 1) * pageSize, canonical: valid || page === undefined }
}

/** CORE-N7 (กฎข้อ 188): query เดิมที่ตัด page ออก ("" เมื่อไม่เหลือ) — ปลายทาง redirect ของ ?page= ผิดรูป */
export const queryWithoutPage = (searchParams: Record<string, string | string[] | undefined>) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page" || value === undefined) continue
    for (const v of Array.isArray(value) ? value : [value]) query.append(key, v)
  }
  const s = query.toString()
  return s ? `?${s}` : ""
}

/** จำนวนหน้าจาก count (อย่างน้อย 1 หน้า) */
export const totalPages = (count: number, pageSize: number) => Math.max(1, Math.ceil(count / pageSize))
