import Image from "next/image"

import { Button } from "@/components/ui/button"
import { affiliateLineLoginHref, isLineLoginEnabled, type LineActor, lineLoginHref } from "@lib/util/line-login"

// LINE-6a (spec 11 กฎ 17, Q-R60-10): ปุ่มตาม LINE Login button guideline — พื้น #06C755 (token `--color-line` ใน globals.css), hover ทับดำ 10%, กด ทับดำ 30%,
// (ชั้นทับสีอยู่ใต้ icon/ข้อความตามลำดับชั้นของ guideline) icon ทางการ (`public/images/line/line-icon.png` = `line_64.png` จาก LINE_Login_Button_Image.zip; อยู่ใต้ `images/` ที่ middleware ข้าม —
// `/line/*` ถูก middleware พาไป `/<cc>/line/*` ซึ่งเป็นหน้า LINE) สีขาว, เส้นคั่นดำ 8%, ข้อความขาวไม่ตัดบรรทัด
// `Button` ของ shadcn แบบ `asChild` + `<a>` ไปหน้า LINE (โหลดหน้าใหม่ทั้งหน้า — LIFF ต้อง init ในหน้าของตัวเอง);
// ขนาด/padding ของปุ่มคงค่า default ของ shadcn (spec 09 กฎ 59) — icon ชิดซ้ายด้วย margin ของ icon เอง; ระยะข้อความ ≥ ความกว้าง icon ตาม guideline
// แสดงเมื่อ build ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true
// LINE-8a: `actor="affiliate"` = ปุ่มของ portal (`affiliate-line-login-button`) ไปหน้า LINE ของ portal
type Props = { countryCode: string; returnTo?: string | null; actor?: LineActor }

const LineLoginButton = ({ countryCode, returnTo, actor = "customer" }: Props) => {
  if (!isLineLoginEnabled()) return null

  return (
    <Button
      asChild
      className="relative w-full gap-0 overflow-hidden bg-line text-white before:pointer-events-none before:absolute before:inset-0 before:bg-black before:opacity-0 hover:bg-line hover:before:opacity-10 active:before:opacity-30"
    >
      <a
        href={actor === "affiliate" ? affiliateLineLoginHref(countryCode) : lineLoginHref(countryCode, returnTo)}
        data-testid={actor === "affiliate" ? "affiliate-line-login-button" : "line-login-button"}
      >
        <Image
          src="/images/line/line-icon.png"
          alt=""
          width={36}
          height={36}
          className="relative -ml-4 size-9 shrink-0"
          unoptimized
          data-testid="line-login-button-icon"
        />
        <span aria-hidden="true" className="relative -my-2 w-px shrink-0 self-stretch bg-black/8" />
        <span className="relative flex-1 pl-9 pr-5 text-center">เข้าสู่ระบบด้วย LINE</span>
      </a>
    </Button>
  )
}

export default LineLoginButton
