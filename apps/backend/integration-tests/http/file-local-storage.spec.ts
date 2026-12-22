import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { existsSync, readdirSync, rmSync } from "fs"
import path from "path"
import { createAdminUser } from "../helpers/admin"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(60 * 1000)

// AC-434 (ข้อ integration — KYC-4c; spec 13 กฎ 17f, ADR-052 D1): dev/CI ไม่ตั้ง S3_BUCKET → file-local ตัวเดียว
// รูปที่อัปผ่าน /admin/uploads (access public) อยู่ใต้ static และเปิดผ่าน /static ได้
// ไฟล์ที่ไม่ส่ง access (ค่าเริ่มต้น private เช่น export สินค้า) อยู่ใน private_upload_dir นอก static และเปิดผ่าน /static ไม่ได้
const staticDir = path.join(process.cwd(), "static")
const privateDir = path.join(process.cwd(), "private-uploads")

const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
)

const wrap = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn()
  } catch (e: any) {
    // ไม่ปล่อย error ของ axios (circular) ออกจาก test
    throw new Error(`${e?.response?.status} ${JSON.stringify(e?.response?.data)}`)
  }
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const created: string[] = []

    afterEach(() => {
      for (const file of created.splice(0)) {
        rmSync(file, { force: true })
      }
    })

    describe("File Module ใน dev/CI (file-local)", () => {
      it("POST /admin/uploads รูป → url อยู่ใต้ /static และไฟล์อยู่ใน <cwd>/static", async () => {
        const { headers } = await createAdminUser(getContainer())
        const form = new FormData()
        form.append("files", new Blob([PNG_1PX], { type: "image/png" }), "kyc4c-shirt.png")

        const res = await wrap<{ status: number; data: { files: { id: string; url: string }[] } }>(() =>
          api.post("/admin/uploads", form, { headers })
        )
        expect(res.status).toEqual(200)
        const [file] = res.data.files
        const pathname = new URL(file.url).pathname
        expect(pathname.startsWith("/static/")).toBe(true)
        const onDisk = path.join(staticDir, file.id)
        created.push(onDisk)
        expect(existsSync(onDisk)).toBe(true)

        const served = await api.get(pathname, { validateStatus: () => true, responseType: "arraybuffer" })
        expect(served.status).toEqual(200)
      })

      it("ไฟล์ที่ไม่ส่ง access (private — เช่น export สินค้า) → อยู่ใน private_upload_dir นอก static และ GET /static ไม่พบ", async () => {
        const fileModule = getContainer().resolve(Modules.FILE)
        const file = await fileModule.createFiles({
          filename: "kyc4c-products-export.csv",
          mimeType: "text/csv",
          content: "id,title\nprod_1,Shirt\n",
        })

        expect(file.id.startsWith("private-")).toBe(true)
        const onDisk = path.join(privateDir, file.id)
        created.push(onDisk)
        expect(existsSync(onDisk)).toBe(true)
        expect(path.relative(staticDir, onDisk).startsWith("..")).toBe(true)
        expect(existsSync(staticDir) ? readdirSync(staticDir).filter((f) => f.includes("kyc4c-products-export")) : []).toEqual(
          []
        )

        // อ่านกลับผ่าน File Module ได้ (เส้นทางที่ route stream ของแอดมินจะใช้)
        expect((await fileModule.getAsBuffer(file.id)).toString()).toEqual("id,title\nprod_1,Shirt\n")

        const served = await api.get(`/static/${file.id}`, { validateStatus: () => true })
        expect(served.status).toEqual(404)
      })
    })
  },
})
