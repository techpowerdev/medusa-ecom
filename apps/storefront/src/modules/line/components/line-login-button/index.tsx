import { affiliateLineLoginHref, isLineLoginEnabled, type LineActor, lineLoginHref } from "@lib/util/line-login"
import LineButton from "@modules/line/components/line-button"

// LINE-6a (spec 11 กฎ 17, Q-R60-10): ปุ่ม "เข้าสู่ระบบด้วย LINE" เต็มความกว้าง — หน้าตาตาม guideline อยู่ที่ `LineButton` (LINE-8b)
// แสดงเมื่อ build ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true
// LINE-8a: `actor="affiliate"` = ปุ่มของ portal (`affiliate-line-login-button`) ไปหน้า LINE ของ portal
type Props = { countryCode: string; returnTo?: string | null; actor?: LineActor }

const LineLoginButton = ({ countryCode, returnTo, actor = "customer" }: Props) => {
  if (!isLineLoginEnabled()) return null

  return (
    <LineButton
      fullWidth
      href={actor === "affiliate" ? affiliateLineLoginHref(countryCode) : lineLoginHref(countryCode, returnTo)}
      testId={actor === "affiliate" ? "affiliate-line-login-button" : "line-login-button"}
      iconTestId="line-login-button-icon"
      label="เข้าสู่ระบบด้วย LINE"
    />
  )
}

export default LineLoginButton
