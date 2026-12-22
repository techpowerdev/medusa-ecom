"use client"

import { useCallback, useRef, useState } from "react"

import { Spinner } from "@/components/ui/spinner"

import {
  type AffiliateAuthState,
  finishAffiliateRegistration,
  uploadAffiliatePayeeDocument,
} from "@lib/data/affiliate-portal"
import { PAYEE_DOCUMENT_KINDS, type PayeeDocumentsInput } from "@lib/forms/payee-profile"

// KYC-6c1 (spec 13 กฎ 6 "หน้าสมัคร"; ADR-052 D2): ขั้นอัปเอกสารหลังสมัคร ใช้ร่วมระหว่างหน้าสมัคร (register-form) และสมัครด้วย LINE (line-register-form)
// สมัคร (server action เดิม) → `{ registered: true }` + session → อัปทีละไฟล์ผ่าน server action (body ≤ 11 MB ต่อ request) →
// `finishAffiliateRegistration` redirect: ครบสองใบ = ปลายทางเดิม, ใบใดล้ม (error/throw เช่น 500) = หน้าโปรไฟล์ + notice retry

/** อัปเอกสารสองใบตามลำดับ (id_card → bank_book) หยุดที่ใบแรกที่ล้ม — true = สำเร็จทั้งสอง */
async function uploadDocuments(documents: PayeeDocumentsInput): Promise<boolean> {
  for (const kind of PAYEE_DOCUMENT_KINDS) {
    const file = documents[kind]
    if (!file) return false
    const formData = new FormData()
    formData.set("kind", kind)
    formData.set("file", file)
    try {
      const result = await uploadAffiliatePayeeDocument(null, formData)
      if (!result?.uploaded) return false
    } catch {
      return false
    }
  }
  return true
}

type Register = (state: AffiliateAuthState, formData: FormData) => Promise<AffiliateAuthState>

/**
 * ห่อ server action สมัครให้อัปเอกสารต่อเมื่อสมัครสำเร็จ — `bindDocuments` ผูกตัวอ่านค่าไฟล์จากฟอร์ม (RHF `getValues`) หลังสร้างฟอร์ม
 * `uploading` = อยู่ในขั้นอัปโหลด (ปุ่มส่งแสดง "กำลังอัปโหลดเอกสาร…"; isPending ของ useActionForm ยัง true จนจบ → กันกดซ้ำ)
 */
export function useRegisterDocumentsUpload(
  register: Register,
  options: { countryCode: string; returnTo: string | null }
) {
  const [uploading, setUploading] = useState(false)
  const documents = useRef<() => PayeeDocumentsInput>(() => ({ id_card: null, bank_book: null }))
  const bindDocuments = useCallback((read: () => PayeeDocumentsInput) => {
    documents.current = read
  }, [])

  const action: Register = async (state, formData) => {
    const result = await register(state, formData)
    if (!result?.registered) return result
    setUploading(true)
    const uploaded = await uploadDocuments(documents.current())
    await finishAffiliateRegistration({ countryCode: options.countryCode, returnTo: options.returnTo, uploaded })
    return result
  }

  return { action, uploading, bindDocuments }
}

/** ข้อความปุ่มส่งระหว่างอัปเอกสารหลังสมัคร (Spinner ของ shadcn นำหน้าแบบปุ่ม loading — spec 09 กฎ 105) */
export function UploadingLabel() {
  return (
    <>
      <Spinner data-icon="inline-start" aria-label="กำลังโหลด" aria-hidden="true" className="motion-reduce:animate-none" />
      กำลังอัปโหลดเอกสาร…
    </>
  )
}
