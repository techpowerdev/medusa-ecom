/**
 * AC-434 (ข้อ unit — KYC-4a; spec 13 กฎ 17, ADR-052 D1): provider `r2-file` เลือก bucket ตาม access/prefix ของ key
 * mock `S3Client.prototype.send` — ไม่เรียก R2 จริง และ credential เป็นค่าปลอม
 */
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { Readable } from "stream"
import R2FileProviderService from "../service"
import r2FileModule from "../index"

const FILE_URL = "https://cdn.example.test"
const PUBLIC_BUCKET = "pub-bucket-test"
const PRIVATE_BUCKET = "kyc-bucket-test"

const options = {
  file_url: FILE_URL,
  endpoint: "https://account-test.r2.cloudflarestorage.com",
  region: "auto",
  bucket: PUBLIC_BUCKET,
  access_key_id: "PUBLICKEYID",
  secret_access_key: "public-secret-test",
  private_bucket: PRIVATE_BUCKET,
  private_access_key_id: "PRIVATEKEYID",
  private_secret_access_key: "private-secret-test",
}

const logger = { error: jest.fn(), warn: jest.fn(), info: jest.fn() }

type SentCommand = { constructor: { name: string }; input: Record<string, any> }

let sent: SentCommand[]
let sendImpl: (cmd: SentCommand) => Promise<unknown>

beforeEach(() => {
  sent = []
  sendImpl = async (cmd) => {
    if (cmd instanceof GetObjectCommand) {
      return {
        Body: Object.assign(Readable.from([Buffer.from("hello")]), {
          transformToByteArray: async () => new Uint8Array(Buffer.from("hello")),
        }),
      }
    }
    return {}
  }
  jest.spyOn(S3Client.prototype, "send").mockImplementation(((cmd: SentCommand) => {
    sent.push(cmd)
    return sendImpl(cmd)
  }) as any)
})

afterEach(() => {
  jest.restoreAllMocks()
})

const make = (opts: Record<string, unknown> = options) =>
  new R2FileProviderService({ logger } as any, opts as any)

const content = Buffer.from("png-bytes").toString("base64")

describe("R2FileProviderService (AC-434 unit)", () => {
  it("module export ลงทะเบียน provider ของ File Module ด้วย identifier r2-file", () => {
    expect(R2FileProviderService.identifier).toBe("r2-file")
    expect((r2FileModule as any).services).toEqual([R2FileProviderService])
  })

  it("upload access public → PutObject ไป bucket public, url = S3_FILE_URL/<key>, ไม่มี ACL, cache-control public", async () => {
    const res = await make().upload({
      filename: "shirt.png",
      mimeType: "image/png",
      content,
      access: "public",
    })
    expect(sent).toHaveLength(1)
    const cmd = sent[0]
    expect(cmd).toBeInstanceOf(PutObjectCommand)
    expect(cmd.input.Bucket).toBe(PUBLIC_BUCKET)
    expect("ACL" in cmd.input).toBe(false)
    expect(cmd.input.CacheControl).toBe("public, max-age=31536000")
    expect(cmd.input.Key).toBe(res.key)
    expect(res.key.startsWith("private/")).toBe(false)
    expect(res.key).toMatch(/^shirt-[0-9A-Z]{26}\.png$/)
    expect(res.url).toBe(`${FILE_URL}/${res.key}`)
    expect(Buffer.from(cmd.input.Body).toString()).toBe("png-bytes")
  })

  it.each([
    ["private", "private" as const],
    ["ไม่ส่ง access", undefined],
  ])(
    "upload %s → bucket private, key ขึ้นต้น private/, url เป็น presigned (ไม่ใช่ S3_FILE_URL), no-store, ไม่มี ACL",
    async (_label, access) => {
      const res = await make().upload({
        filename: "export.csv",
        mimeType: "text/csv",
        content,
        ...(access ? { access } : {}),
      })
      const cmd = sent[0]
      expect(cmd).toBeInstanceOf(PutObjectCommand)
      expect(cmd.input.Bucket).toBe(PRIVATE_BUCKET)
      expect("ACL" in cmd.input).toBe(false)
      expect(cmd.input.CacheControl).toBe("private, no-store")
      expect(res.key.startsWith("private/")).toBe(true)
      expect(cmd.input.Key).toBe(res.key)
      expect(res.url.startsWith(FILE_URL)).toBe(false)
      expect(res.url).toContain(PRIVATE_BUCKET)
      expect(res.url).toContain("X-Amz-Signature=")
      expect(res.url).toContain("X-Amz-Expires=3600")
      // presigned ด้วย credential ของ bucket private
      expect(res.url).toContain("PRIVATEKEYID")
    }
  )

  it.each(["private/evil.png", "../../private/evil.png", "/private/private/evil.png", "a/../../evil.png"])(
    "public upload ที่ filename %s → key ไม่ขึ้นต้น private/ และไม่มี ..",
    async (filename) => {
      const res = await make().upload({ filename, mimeType: "image/png", content, access: "public" })
      expect(sent[0].input.Bucket).toBe(PUBLIC_BUCKET)
      expect(res.key.startsWith("private/")).toBe(false)
      expect(res.key.startsWith("/")).toBe(false)
      expect(res.key).not.toContain("..")
    }
  )

  it("private upload ที่ filename มี ../ → key ขึ้นต้น private/ ครั้งเดียวและไม่มี ..", async () => {
    const res = await make().upload({ filename: "../../x.pdf", mimeType: "application/pdf", content, access: "private" })
    expect(res.key).toMatch(/^private\/x-[0-9A-Z]{26}\.pdf$/)
  })

  it("upload ไม่มี filename → throw", async () => {
    await expect(make().upload({ filename: "", mimeType: "image/png", content } as any)).rejects.toThrow()
    expect(sent).toHaveLength(0)
  })

  describe("เลือก bucket จาก prefix ของ key", () => {
    it.each([
      ["private/doc-01.pdf", PRIVATE_BUCKET],
      ["shirt-01.png", PUBLIC_BUCKET],
      ["folder/private/x.png", PUBLIC_BUCKET],
    ])("delete %s → %s", async (fileKey, bucket) => {
      await make().delete({ fileKey })
      expect(sent[0]).toBeInstanceOf(DeleteObjectCommand)
      expect(sent[0].input).toEqual({ Bucket: bucket, Key: fileKey })
    })

    it("delete หลาย key → แยก DeleteObjects ตาม bucket", async () => {
      await make().delete([{ fileKey: "private/a.pdf" }, { fileKey: "b.png" }, { fileKey: "private/c.pdf" }])
      expect(sent).toHaveLength(2)
      expect(sent.every((c) => c instanceof DeleteObjectsCommand)).toBe(true)
      const byBucket = Object.fromEntries(
        sent.map((c) => [c.input.Bucket, c.input.Delete.Objects.map((o: { Key: string }) => o.Key)])
      )
      expect(byBucket).toEqual({
        [PRIVATE_BUCKET]: ["private/a.pdf", "private/c.pdf"],
        [PUBLIC_BUCKET]: ["b.png"],
      })
    })

    it.each([
      ["private/doc-01.pdf", PRIVATE_BUCKET],
      ["shirt-01.png", PUBLIC_BUCKET],
    ])("getAsBuffer / getDownloadStream %s → GetObject ที่ %s", async (fileKey, bucket) => {
      const svc = make()
      const buf = await svc.getAsBuffer({ fileKey })
      expect(buf.toString()).toBe("hello")
      const stream = await svc.getDownloadStream({ fileKey })
      expect(stream).toBeInstanceOf(Readable)
      expect(sent).toHaveLength(2)
      for (const c of sent) {
        expect(c).toBeInstanceOf(GetObjectCommand)
        expect(c.input).toEqual({ Bucket: bucket, Key: fileKey })
      }
    })

    it.each([
      ["private/doc-01.pdf", PRIVATE_BUCKET, "PRIVATEKEYID"],
      ["shirt-01.png", PUBLIC_BUCKET, "PUBLICKEYID"],
    ])("getPresignedDownloadUrl %s → presigned GET ของ %s", async (fileKey, bucket, keyId) => {
      const url = await make().getPresignedDownloadUrl({ fileKey })
      expect(url).toContain(bucket)
      expect(url).toContain(keyId)
      expect(url).toContain("X-Amz-Signature=")
      expect(url.startsWith(FILE_URL)).toBe(false)
    })
  })

  describe("getUploadStream / getPresignedUploadUrl ตาม access", () => {
    it.each([
      ["public" as const, PUBLIC_BUCKET, "public, max-age=31536000", false],
      ["private" as const, PRIVATE_BUCKET, "private, no-store", true],
      [undefined, PRIVATE_BUCKET, "private, no-store", true],
    ])("getUploadStream access=%s → %s", async (access, bucket, cacheControl, isPrivate) => {
      const res = await make().getUploadStream({
        filename: "products.csv",
        mimeType: "text/csv",
        ...(access ? { access } : {}),
      })
      expect(res.fileKey.startsWith("private/")).toBe(isPrivate)
      res.writeStream.end(Buffer.from("a,b\n1,2\n"))
      const done = await res.promise
      expect(done.key).toBe(res.fileKey)
      const put = sent.find((c) => c instanceof PutObjectCommand)!
      expect(put.input.Bucket).toBe(bucket)
      expect(put.input.Key).toBe(res.fileKey)
      expect("ACL" in put.input).toBe(false)
      expect(put.input.CacheControl).toBe(cacheControl)
      if (isPrivate) {
        expect(res.url.startsWith(FILE_URL)).toBe(false)
        expect(done.url.startsWith(FILE_URL)).toBe(false)
      } else {
        expect(res.url).toBe(`${FILE_URL}/${res.fileKey}`)
      }
    })

    it.each([
      ["public" as const, PUBLIC_BUCKET, "PUBLICKEYID", false],
      ["private" as const, PRIVATE_BUCKET, "PRIVATEKEYID", true],
      [undefined, PRIVATE_BUCKET, "PRIVATEKEYID", true],
    ])("getPresignedUploadUrl access=%s → presigned PUT ของ %s ไม่มี ACL", async (access, bucket, keyId, isPrivate) => {
      const res = await make().getPresignedUploadUrl({
        filename: "../import.csv",
        mimeType: "text/csv",
        ...(access ? { access } : {}),
      })
      expect(res.key.startsWith("private/")).toBe(isPrivate)
      expect(res.key).not.toContain("..")
      expect(res.url).toContain(bucket)
      expect(res.url).toContain(keyId)
      expect(res.url).toContain("X-Amz-Signature=")
      expect(res.url.toLowerCase()).not.toContain("x-amz-acl")
    })
  })

  describe("delete ที่ R2 ล้มต้อง throw (ไม่กลืนแบบ file-s3)", () => {
    it("DeleteObject reject → throw", async () => {
      sendImpl = async () => {
        throw new Error("r2 down")
      }
      await expect(make().delete({ fileKey: "private/doc.pdf" })).rejects.toThrow("r2 down")
    })

    it("DeleteObjects ตอบ Errors → throw", async () => {
      sendImpl = async () => ({ Errors: [{ Key: "private/doc.pdf", Code: "AccessDenied" }] })
      await expect(make().delete([{ fileKey: "private/doc.pdf" }])).rejects.toThrow()
    })
  })

  it("ไม่ตั้ง credential ของ bucket private → ใช้ credential ของ bucket public", async () => {
    const { private_access_key_id: _a, private_secret_access_key: _b, ...shared } = options
    const url = await make(shared).getPresignedDownloadUrl({ fileKey: "private/doc.pdf" })
    expect(url).toContain(PRIVATE_BUCKET)
    expect(url).toContain("PUBLICKEYID")
  })

  it.each(["file_url", "bucket", "private_bucket", "access_key_id", "secret_access_key", "endpoint"])(
    "validateOptions: ขาด %s → throw",
    (key) => {
      const { [key]: _omit, ...rest } = options as Record<string, unknown>
      expect(() => R2FileProviderService.validateOptions(rest)).toThrow()
    }
  )

  // review nits ของ KYC-4a (#904) — รวมใน KYC-4c
  it("presigned PUT ไม่มีพารามิเตอร์ checksum (CRC32 ของ body ว่างทำให้ R2 ปฏิเสธ import CSV)", async () => {
    const res = await make().getPresignedUploadUrl({ filename: "import.csv", mimeType: "text/csv" })
    const params = [...new URL(res.url).searchParams.keys()].map((k) => k.toLowerCase())
    expect(params).toContain("x-amz-signature")
    expect(params.filter((k) => k.includes("checksum"))).toEqual([])
  })

  it("validateOptions: private_bucket เท่ากับ bucket → throw (เอกสาร KYC ห้ามไป bucket public)", () => {
    expect(() => R2FileProviderService.validateOptions({ ...options, private_bucket: PUBLIC_BUCKET })).toThrow(
      /private_bucket/
    )
  })

  it.each([["private_access_key_id"], ["private_secret_access_key"]])(
    "validateOptions: ตั้ง %s ตัวเดียว (ไม่มีคู่) → throw",
    (key) => {
      const { private_access_key_id: _a, private_secret_access_key: _b, ...shared } = options
      expect(() =>
        R2FileProviderService.validateOptions({ ...shared, [key]: (options as Record<string, unknown>)[key] })
      ).toThrow()
    }
  )

  it("DeleteObjects ตอบ Errors → ข้อความ error ไม่มี key ของไฟล์", async () => {
    sendImpl = async () => ({ Errors: [{ Key: "private/affiliate-kyc-secret.pdf", Code: "AccessDenied" }] })
    const err = await make()
      .delete([{ fileKey: "private/affiliate-kyc-secret.pdf" }])
      .catch((e: Error) => e)
    expect(err).toBeInstanceOf(Error)
    expect((err as Error).message).not.toContain("affiliate-kyc-secret")
  })

  it("delete 2,500 key → DeleteObjects แบ่งชุดละไม่เกิน 1,000 key และครบทุก key", async () => {
    const keys = Array.from({ length: 2500 }, (_, i) => ({ fileKey: `private/doc-${i}.pdf` }))
    await make().delete(keys)
    const batches: SentCommand[] = sent.filter((c) => c instanceof DeleteObjectsCommand)
    expect(batches.map((c) => c.input.Delete.Objects.length)).toEqual([1000, 1000, 500])
    expect(batches.flatMap((c) => c.input.Delete.Objects.map((o: { Key: string }) => o.Key))).toEqual(
      keys.map((k) => k.fileKey)
    )
  })

  it("file_url ลงท้ายด้วย / → url ไม่มี // ซ้อน", async () => {
    const res = await make({ ...options, file_url: `${FILE_URL}/` }).upload({
      filename: "shirt.png",
      mimeType: "image/png",
      content,
      access: "public",
    })
    expect(res.url).toBe(`${FILE_URL}/${res.key}`)
  })

  it("ทุก method ที่ abstract class บังคับถูก implement (ไม่ได้ 'must be overridden')", async () => {
    const svc = make()
    const calls: Array<() => Promise<unknown>> = [
      () => svc.upload({ filename: "a.png", mimeType: "image/png", content, access: "public" }),
      () => svc.delete({ fileKey: "a.png" }),
      () => svc.getPresignedDownloadUrl({ fileKey: "a.png" }),
      () => svc.getDownloadStream({ fileKey: "a.png" }),
      () => svc.getAsBuffer({ fileKey: "a.png" }),
      async () => {
        const r = await svc.getUploadStream({ filename: "a.csv", mimeType: "text/csv" })
        r.writeStream.end("x")
        return r.promise
      },
      () => svc.getPresignedUploadUrl({ filename: "a.csv", mimeType: "text/csv" }),
    ]
    const errors: string[] = []
    for (const call of calls) {
      await call().catch((e: Error) => errors.push(e.message))
    }
    expect(errors).toEqual([])
  })
})
