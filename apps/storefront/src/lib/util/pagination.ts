// CORE-78 (spec 01 กฎข้อ 136d): แบ่งหน้าจาก `?page=` (1-based) ร่วมกันของ /account/orders (CORE-68) และ /account/vouchers (EV-7e)

/** CORE-N1 (spec 01 กฎข้อ 182): หน้าสูงสุดที่ส่งไป backend — เกินนี้ offset ใหญ่จน listOrders/listCustomerEvouchers ล้ม */
export const MAX_PAGE = 10000

/** ?page= (1-based) → page + offset; ค่าที่ไม่ใช่จำนวนเต็มบวก → หน้า 1; เกิน MAX_PAGE → MAX_PAGE (หน้าแล้ว redirect หน้าสุดท้ายเอง) */
export const pageFromSearchParam = (page: string | string[] | undefined, pageSize: number) => {
  const n = typeof page === "string" && /^[1-9]\d*$/.test(page) ? Math.min(Number(page), MAX_PAGE) : 1
  return { page: n, offset: (n - 1) * pageSize }
}

/** จำนวนหน้าจาก count (อย่างน้อย 1 หน้า) */
export const totalPages = (count: number, pageSize: number) => Math.max(1, Math.ceil(count / pageSize))
