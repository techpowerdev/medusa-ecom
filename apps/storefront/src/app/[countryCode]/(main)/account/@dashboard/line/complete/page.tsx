import { redirect } from "next/navigation"

// LINE-6b: มี session customer อยู่แล้ว (layout แสดง slot @dashboard) → ไม่มีอะไรต้องสมัคร กลับหน้าบัญชี
export default async function LineCompleteSignedIn({ params }: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await params
  redirect(`/${countryCode}/account`)
}
