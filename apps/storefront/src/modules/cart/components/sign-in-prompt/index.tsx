import { buttonVariants } from "@/components/ui/button"
import AccountLink from "@modules/common/components/account-link"

const SignInPrompt = () => {
  return (
    <div className="bg-white flex items-center justify-between">
      <div>
        <h2 className="font-semibold text-2xl">มีบัญชีอยู่แล้วใช่ไหม</h2>
        <p className="text-sm leading-[1.4rem] text-muted-foreground mt-2">
          เข้าสู่ระบบเพื่อประสบการณ์ที่ดียิ่งขึ้น
        </p>
      </div>
      <div>
        {/* CORE-103 (spec 01 กฎข้อ 165a): login แล้วกลับ /cart; CORE-99 (กฎข้อ 155e): testid ไม่ซ้ำกับ submit ของ login */}
        <AccountLink className={buttonVariants({ variant: "outline" })} data-testid="cart-sign-in-link">
          เข้าสู่ระบบ
        </AccountLink>
      </div>
    </div>
  )
}

export default SignInPrompt
