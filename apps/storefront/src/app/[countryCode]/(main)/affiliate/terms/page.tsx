import { Metadata } from "next"

import { getAffiliateTermsVersion } from "@lib/data/affiliate-portal"

// KYC-6b (spec 13 UI, กฎ 16; Q-KYC-5 = ก): หน้าข้อตกลงโปรแกรม (สาธารณะ) — version อ่านจาก `GET /store/affiliate/terms-version`
// (ค่าเดียวกับที่หน้าสมัครส่งเป็น `accept_terms_version` — ไม่ซ้ำค่าคงที่); เนื้อหาเป็น placeholder จนกว่าจะได้ข้อความจริง

export const metadata: Metadata = {
  title: "ข้อตกลงโปรแกรม KhumKha Affiliate",
}

export default async function AffiliateTermsPage() {
  const version = await getAffiliateTermsVersion()

  return (
    <div className="content-container py-12" data-testid="affiliate-terms-page">
      <article className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">
          ข้อตกลงโปรแกรม{" "}
          {/* eslint-disable-next-line no-restricted-syntax -- ชื่อโปรแกรม (แบรนด์) ตามต้นแบบ (ADR-014 ข้อ 4) */}
          <span>KhumKha Affiliate</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          ฉบับวันที่ <span data-testid="affiliate-terms-version">{version}</span>
        </p>
        <p>
          เนื้อหาข้อตกลงโปรแกรมฉบับเต็มอยู่ระหว่างจัดทำ การสมัครเป็นแอฟฟิลิเอตถือว่ายอมรับข้อตกลงฉบับที่ระบุข้างต้น
          หากข้อตกลงมีการเปลี่ยนแปลง ระบบจะขอให้คุณยอมรับฉบับใหม่ก่อนใช้งานต่อ
        </p>
      </article>
    </div>
  )
}
