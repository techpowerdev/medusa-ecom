// KYC-6a (spec 13 UI): ชุดช่องข้อมูลผู้รับเงินที่หน้าสมัคร / สมัครด้วย LINE / โปรไฟล์ใช้ร่วมกัน (หน้าสมัครใช้ตั้งแต่ KYC-6b)
export { PayeeAddressFields, usePreloadThaiAddressOnIdle } from "./payee-address-fields"
export { PayeeDocumentFields } from "./payee-document-fields"
export { PayeeBankFields, type PayeeBankInput, type PayeeBankOption } from "./payee-bank-fields"
// KYC-6b1: ส่วนผู้รับเงินทั้งชุดของฟอร์มสมัคร (หน้าสมัคร + สมัครด้วย LINE)
export { PayeeRegisterSections } from "./payee-register-sections"
