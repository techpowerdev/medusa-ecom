import Medusa from "@medusajs/js-sdk"

// KYC-7a: ลิงก์ที่ browser เปิดเอง (เช่น stream เอกสารในแท็บใหม่) ใช้ base เดียวกับ sdk
export const backendUrl: string = import.meta.env.VITE_BACKEND_URL || "/"

export const sdk = new Medusa({
  baseUrl: backendUrl,
  debug: import.meta.env.DEV,
  auth: {
    type: "session",
  },
})
