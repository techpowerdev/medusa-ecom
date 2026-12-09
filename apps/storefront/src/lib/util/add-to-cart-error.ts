// PAY-36 (spec 06 กฎข้อ 36b): ข้อความ/code ของการเพิ่มลงตะกร้าที่ล้ม — แยกจาก `lib/data/cart.ts` ("use server" export ได้เฉพาะ async function)

/** code ของ `ActionResult` เมื่อ backend ปฏิเสธการเพิ่ม (4xx ที่ไม่ใช่ 401/403 เช่นเกินสต็อก/variant ใช้ไม่ได้) */
export const ADD_TO_CART_REJECTED = "ADD_TO_CART_REJECTED"

/** backend ปฏิเสธการเพิ่ม (`ADD_TO_CART_REJECTED`) */
export const ADD_TO_CART_FAILED =
  "เพิ่มสินค้าลงตะกร้าไม่สำเร็จ จำนวนที่เลือกอาจเกินสินค้าคงเหลือหรือสินค้าหมดแล้ว"

/** ระบบล้ม (5xx/network/อ่านหรือสร้าง cart ไม่ได้) — ไม่ใช่ความผิดของสินค้า ให้ลองใหม่ */
export const ADD_TO_CART_RETRY = "เพิ่มสินค้าลงตะกร้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
