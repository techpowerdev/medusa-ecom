import Image from "next/image"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// LINE-8b (CLAUDE.md กฎ 3 — ผู้ใช้ 3 ที่: `line-login-button` ของร้าน/portal, `line-link-button` ของโปรไฟล์ร้าน, `affiliate-line-link-button` ของ portal; review #818)
// ปุ่มตาม LINE Login button guideline (spec 11 กฎ 17, Q-R60-10) — พื้น #06C755 (token `--color-line` ใน globals.css), hover ทับดำ 10%, กด ทับดำ 30%
// (ชั้นทับสีอยู่ใต้ icon/ข้อความตามลำดับชั้นของ guideline) icon ทางการ (`public/images/line/line-icon.png` = `line_64.png` จาก LINE_Login_Button_Image.zip; อยู่ใต้ `images/` ที่ middleware ข้าม —
// `/line/*` ถูก middleware พาไป `/<cc>/line/*` ซึ่งเป็นหน้า LINE) สีขาว, เส้นคั่นดำ 8%, ข้อความขาวไม่ตัดบรรทัด
// `Button` ของ shadcn แบบ `asChild` + `<a>` ไปหน้า LINE (โหลดหน้าใหม่ทั้งหน้า — LIFF ต้อง init ในหน้าของตัวเอง);
// ขนาด/padding ของปุ่มคงค่า default ของ shadcn (spec 09 กฎ 59) — icon ชิดซ้ายด้วย margin ของ icon เอง; ระยะข้อความ ≥ ความกว้าง icon ตาม guideline
// `fullWidth`: เต็มความกว้าง ข้อความกึ่งกลาง (ปุ่มล็อกอิน) / ไม่ตั้ง: กว้างตามข้อความ (ปุ่มเชื่อมในโปรไฟล์) — class เดิมของแต่ละที่ตรงตัว
type Props = {
  href: string
  label: string
  testId: string
  iconTestId?: string
  fullWidth?: boolean
}

const LineButton = ({ href, label, testId, iconTestId, fullWidth = false }: Props) => (
  <Button
    asChild
    className={cn(
      "relative gap-0 overflow-hidden bg-line text-white before:pointer-events-none before:absolute before:inset-0 before:bg-black before:opacity-0 hover:bg-line hover:before:opacity-10 active:before:opacity-30",
      fullWidth && "w-full"
    )}
  >
    <a href={href} data-testid={testId}>
      <Image
        src="/images/line/line-icon.png"
        alt=""
        width={36}
        height={36}
        className="relative -ml-4 size-9 shrink-0"
        unoptimized
        data-testid={iconTestId}
      />
      <span aria-hidden="true" className="relative -my-2 w-px shrink-0 self-stretch bg-black/8" />
      <span className={fullWidth ? "relative flex-1 pl-9 pr-5 text-center" : "relative pl-4 pr-1 whitespace-nowrap"}>
        {label}
      </span>
    </a>
  </Button>
)

export default LineButton
