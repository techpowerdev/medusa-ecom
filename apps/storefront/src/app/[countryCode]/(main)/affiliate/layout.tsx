import { Button } from "@/components/ui/button"
import { affiliateLogout, getAffiliate } from "@lib/data/affiliate-portal"
import PortalError from "@modules/affiliate/components/portal-error"
import PortalNav from "@modules/affiliate/components/portal-nav"

// AF-8b (spec 05 กฎ 33): layout ของ portal — หัว (ชื่อ, รหัสแนะนำ, ออกจากระบบ) + แถบนำทาง เมื่อ login แล้ว
// ยังไม่ login (หน้า login) แสดงเฉพาะเนื้อหา; แต่ละหน้า redirect ไป login เอง
export default async function AffiliatePortalLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await params
  // AF-8c กฎ 36b: backend ไม่ตอบ/5xx ที่ `/affiliate/me` → render affiliate-portal-error จาก server แทนเนื้อหา
  // (401 → getAffiliate คืน null แล้วหน้า redirect ไป login ตามเดิม)
  let affiliate: Awaited<ReturnType<typeof getAffiliate>>
  try {
    affiliate = await getAffiliate()
  } catch (error) {
    console.error("[affiliate-portal] /affiliate/me ล้ม", error)
    return <PortalError />
  }
  if (!affiliate) {
    // LINE-8a: `children` อยู่ตำแหน่งเดียวกับตอน login แล้ว (ลูกตัวที่ 2 ของ Fragment) — server action ของหน้า LINE ของ portal ตั้ง `_affiliate_jwt`
    // แล้ว Next render layout ใหม่; ถ้าโครงสร้างเปลี่ยน หน้า LINE ถูก mount ใหม่แล้วแลก id_token/เรียก LIFF ซ้ำ
    return (
      <>
        {null}
        {children}
      </>
    )
  }

  return (
    <>
      <div className="content-container pt-12 flex flex-col gap-y-4">
        {/* SFUI-25a (spec 09 กฎ 91a): < sm หัวเป็นคอลัมน์ ปุ่มออกจากระบบอยู่ใต้ชื่อ ขอบข้อความตรงกัน (-ml-4 ชดเชย padding ของ ghost — วิธีของกฎ 84) */}
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* AF-19 กฎ 43: ชื่อละตินยาวไม่มีช่องว่างต้องหดและตัดคำได้ ไม่ดันหน้าล้นแนวนอน
              AF-20 กฎ 44: ป้ายไม่ตัดบรรทัด; รหัสเป็น inline-block → พอดีบรรทัดก็ขึ้นบรรทัดใหม่ทั้งก้อน (ไม่ตัดที่ `-`)
              ตัดได้เฉพาะเมื่อยาวเกินบรรทัด (max-w-full + overflow-wrap ที่สืบทอดจาก <p>) */}
          <p className="min-w-0 [overflow-wrap:anywhere]">
            <span data-testid="affiliate-header-name">{affiliate.name}</span> ·{" "}
            <span className="whitespace-nowrap" data-testid="affiliate-code-label">
              รหัสแนะนำ
            </span>{" "}
            <span className="inline-block max-w-full" data-testid="affiliate-code">
              {affiliate.code}
            </span>
          </p>
          <form action={affiliateLogout}>
            <input type="hidden" name="countryCode" value={countryCode} />
            {/* SFUI-19b (spec 09 กฎ 60, inventory 19): ghost default เท่า logout-button ของบัญชีลูกค้า */}
            <Button type="submit" variant="ghost" className="max-sm:-ml-4" data-testid="affiliate-logout">
              ออกจากระบบ
            </Button>
          </form>
        </div>
        <PortalNav countryCode={countryCode} />
      </div>
      {children}
    </>
  )
}
