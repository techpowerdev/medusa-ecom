// XP-N28 (spec 12 AC-457): error ของ axios มี circular reference (request ↔ res) → jest worker serialize ไม่ได้แล้ว crash
// แปลงเป็น Error ธรรมดาที่มีแค่ status/body — `.catch((e) => e.response)` เดิมยังได้ `status`/`data` (ไม่มี headers/config)

export type PlainHttpError = Error & { response?: { status: number; data: unknown } }

export function toPlainHttpError(e: any): PlainHttpError {
  if (!e?.response) {
    return new Error(`HTTP request failed: ${String(e?.message ?? e)}`)
  }
  const { status, data } = e.response
  const plain: PlainHttpError = new Error(`${status} ${JSON.stringify(data)}`)
  plain.response = { status, data }
  return plain
}

type ApiWithInterceptors = {
  interceptors: { response: { use: (onFulfilled?: (r: any) => any, onRejected?: (e: any) => any) => unknown } }
}

/**
 * ติดตั้งเป็น response interceptor ของ `api` **ครั้งเดียวต่อ suite** ใน `beforeAll` ภายใน `testSuite`
 * (proxy `api` ของ `medusaIntegrationTestRunner` ยังไม่มี axios จนกว่า beforeAll ของ runner จะรัน; ใน `beforeEach` interceptor จะสะสม)
 */
export function installPlainHttpErrors(api: ApiWithInterceptors): void {
  api.interceptors.response.use(undefined, (e) => Promise.reject(toPlainHttpError(e)))
}
