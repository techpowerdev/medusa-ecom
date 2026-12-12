// LINE-6a (spec 11 กฎ 12g): ข้อความไทยของแต่ละทางล้มบนหน้า LINE — ไฟล์ไม่มี import ให้ e2e อ่านค่าจริงได้ (แนว CORE-83 D1)
export type LineLoginFailure = "cancelled" | "failed" | "no_account"

export const LINE_LOGIN_MESSAGES: Record<LineLoginFailure, string> = {
  cancelled: "ยังไม่ได้เข้าสู่ระบบด้วย LINE กดลองใหม่เพื่อเข้าสู่ระบบอีกครั้ง",
  failed: "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  no_account: "ยังไม่มีบัญชีของร้านที่เชื่อมกับ LINE นี้ กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน",
}
