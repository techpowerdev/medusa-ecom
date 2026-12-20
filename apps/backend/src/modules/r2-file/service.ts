import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { Upload } from "@aws-sdk/lib-storage"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { AbstractFileProviderService, MedusaError, generateEntityId } from "@medusajs/framework/utils"
import type { FileTypes } from "@medusajs/framework/types"
import path from "path"
import { PassThrough, Readable } from "stream"

/**
 * File Module provider ของเรา (spec 13 กฎ 17, ADR-052 D1): สอง bucket บน Cloudflare R2
 * - `access === "public"` → bucket public (รูปสินค้า) url = `file_url/<key>`
 * - `"private"`/ไม่ส่ง (ค่าเริ่มต้นของ Medusa) → bucket private, key ขึ้นต้น `private/`, ไม่มี url สาธารณะ (presigned อายุสั้น)
 * - method ที่ได้แค่ `fileKey` เลือก bucket จาก prefix `private/`
 * R2 ไม่รองรับ object ACL → ไม่ส่ง ACL; `delete` ที่ล้ม throw (ผู้เรียกตัดสินเอง — ต่างจาก file-s3 ที่กลืน error)
 */
export type R2FileProviderOptions = {
  file_url: string
  endpoint: string
  region?: string
  bucket: string
  access_key_id: string
  secret_access_key: string
  private_bucket: string
  /** ไม่ตั้ง = ใช้ credential ของ bucket public (token เดียวสองสิทธิ์) */
  private_access_key_id?: string
  private_secret_access_key?: string
  /** อายุ presigned GET (วินาที) ค่าเริ่มต้น 1 ชม. */
  download_file_duration?: number
}

type Target = { client: S3Client; bucket: string; isPrivate: boolean }

const PRIVATE_PREFIX = "private/"
const PUBLIC_CACHE_CONTROL = "public, max-age=31536000"
const PRIVATE_CACHE_CONTROL = "private, no-store"
const DEFAULT_DURATION_SECONDS = 60 * 60
/** เพดานของ DeleteObjects ต่อ request (S3/R2) */
const DELETE_BATCH_SIZE = 1000

/** decode เนื้อไฟล์แบบ file-s3 2.23.1: base64 → ข้อความ (utf8) → binary */
function decodeFileContent(content: string, mimeType?: string): Buffer {
  const decodedBase64 = Buffer.from(content, "base64")
  if (decodedBase64.toString("base64") === content) {
    return decodedBase64
  }
  const isText =
    mimeType?.startsWith("text/") || mimeType?.includes("csv") || mimeType?.includes("json") || mimeType?.includes("xml")
  return isText ? Buffer.from(content, "utf8") : Buffer.from(content, "binary")
}

/** ตัด `\`, `/` นำหน้า, `.`/`..` และ prefix `private/` ที่ผู้ส่งใส่มาเอง (prefix ใส่ตาม access เท่านั้น) */
function sanitizeFilePath(filePath: string): string {
  const segments = path.posix
    .normalize(filePath.replace(/\\/g, "/").replace(/^\/+/, ""))
    .split("/")
    .filter((segment) => segment !== ".." && segment !== "." && segment !== "")
  while (segments.length > 1 && `${segments[0]}/` === PRIVATE_PREFIX) {
    segments.shift()
  }
  return segments.join("/")
}

const encodeKey = (key: string) => key.split("/").map(encodeURIComponent).join("/")

class R2FileProviderService extends AbstractFileProviderService {
  static identifier = "r2-file"

  protected readonly options_: R2FileProviderOptions
  protected readonly public_: Target
  protected readonly private_: Target
  protected readonly downloadDuration_: number

  static validateOptions(options: Record<string, unknown>): void {
    const required = ["file_url", "endpoint", "bucket", "access_key_id", "secret_access_key", "private_bucket"]
    const missing = required.filter((key) => !options?.[key])
    if (missing.length) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `r2-file: missing options ${missing.join(", ")}`)
    }
    if (!options.private_access_key_id !== !options.private_secret_access_key) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "r2-file: private_access_key_id and private_secret_access_key must be set together"
      )
    }
    // bucket เดียวกัน = เอกสาร KYC ไปอยู่ใน bucket public (custom domain) — ไม่ยอมบูต
    if (options.private_bucket === options.bucket) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "r2-file: private_bucket must differ from bucket")
    }
  }

  constructor(_deps: Record<string, unknown>, options: R2FileProviderOptions) {
    super()
    R2FileProviderService.validateOptions(options)
    this.options_ = options
    this.downloadDuration_ = options.download_file_duration ?? DEFAULT_DURATION_SECONDS

    const client = (accessKeyId: string, secretAccessKey: string) =>
      new S3Client({
        endpoint: options.endpoint,
        region: options.region ?? "auto",
        credentials: { accessKeyId, secretAccessKey },
        // ค่าเริ่มต้นของ @aws-sdk 3.x ใส่ x-amz-checksum-crc32 ของ body ว่างใน presigned PUT → R2 ปฏิเสธไฟล์ที่อัปจริง
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
      })
    const publicClient = client(options.access_key_id, options.secret_access_key)
    this.public_ = { client: publicClient, bucket: options.bucket, isPrivate: false }
    this.private_ = {
      client: options.private_access_key_id
        ? client(options.private_access_key_id, options.private_secret_access_key!)
        : publicClient,
      bucket: options.private_bucket,
      isPrivate: true,
    }
  }

  protected targetForAccess(access?: FileTypes.FileAccessPermission): Target {
    return access === "public" ? this.public_ : this.private_
  }

  protected targetForKey(fileKey: string): Target {
    return fileKey.startsWith(PRIVATE_PREFIX) ? this.private_ : this.public_
  }

  protected buildKey(filename: string, target: Target, unique: boolean): string {
    if (!filename) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "No filename provided")
    }
    const sanitized = sanitizeFilePath(filename)
    if (!sanitized || `${sanitized}/` === PRIVATE_PREFIX) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid filename")
    }
    let key = sanitized
    if (unique) {
      const parsed = path.posix.parse(sanitized)
      key = `${parsed.dir ? `${parsed.dir}/` : ""}${parsed.name}-${generateEntityId()}${parsed.ext}`
    }
    return target.isPrivate ? `${PRIVATE_PREFIX}${key}` : key
  }

  protected putParams(target: Target, key: string, filename: string, mimeType?: string) {
    return {
      Bucket: target.bucket,
      Key: key,
      ContentType: mimeType,
      CacheControl: target.isPrivate ? PRIVATE_CACHE_CONTROL : PUBLIC_CACHE_CONTROL,
      Metadata: { "original-filename": encodeURIComponent(filename) },
    }
  }

  /** public = url ถาวรผ่าน custom domain; private = presigned GET อายุสั้น (ไม่มี url สาธารณะ) */
  protected async urlFor(target: Target, key: string): Promise<string> {
    if (!target.isPrivate) {
      return `${this.options_.file_url.replace(/\/+$/, "")}/${encodeKey(key)}`
    }
    return getSignedUrl(target.client, new GetObjectCommand({ Bucket: target.bucket, Key: key }), {
      expiresIn: this.downloadDuration_,
    })
  }

  async upload(file: FileTypes.ProviderUploadFileDTO): Promise<FileTypes.ProviderFileResultDTO> {
    if (!file) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "No file provided")
    }
    const target = this.targetForAccess(file.access)
    const key = this.buildKey(file.filename, target, true)
    await target.client.send(
      new PutObjectCommand({
        ...this.putParams(target, key, file.filename, file.mimeType),
        Body: decodeFileContent(file.content, file.mimeType),
      })
    )
    return { key, url: await this.urlFor(target, key) }
  }

  async getUploadStream(fileData: FileTypes.ProviderUploadStreamDTO) {
    const target = this.targetForAccess(fileData.access)
    const key = this.buildKey(fileData.filename, target, true)
    const writeStream = new PassThrough()
    const upload = new Upload({
      client: target.client,
      params: { ...this.putParams(target, key, fileData.filename, fileData.mimeType), Body: writeStream },
    })
    const url = await this.urlFor(target, key)
    const promise = upload.done().then(() => ({ key, url }))
    return { writeStream, promise, url, fileKey: key }
  }

  async getPresignedUploadUrl(
    fileData: FileTypes.ProviderGetPresignedUploadUrlDTO
  ): Promise<FileTypes.ProviderFileResultDTO> {
    const target = this.targetForAccess(fileData?.access)
    const key = this.buildKey(fileData?.filename, target, false)
    const url = await getSignedUrl(
      target.client,
      new PutObjectCommand({
        Bucket: target.bucket,
        Key: key,
        ContentType: fileData.mimeType,
        ContentLength: fileData.size,
      }),
      { expiresIn: fileData.expiresIn ?? DEFAULT_DURATION_SECONDS }
    )
    return { key, url }
  }

  async delete(files: FileTypes.ProviderDeleteFileDTO | FileTypes.ProviderDeleteFileDTO[]): Promise<void> {
    if (!Array.isArray(files)) {
      const target = this.targetForKey(files.fileKey)
      await target.client.send(new DeleteObjectCommand({ Bucket: target.bucket, Key: files.fileKey }))
      return
    }
    for (const target of [this.private_, this.public_]) {
      const keys = files.map((f) => f.fileKey).filter((key) => this.targetForKey(key) === target)
      for (let i = 0; i < keys.length; i += DELETE_BATCH_SIZE) {
        const res = await target.client.send(
          new DeleteObjectsCommand({
            Bucket: target.bucket,
            Delete: { Objects: keys.slice(i, i + DELETE_BATCH_SIZE).map((Key) => ({ Key })), Quiet: true },
          })
        )
        if (res?.Errors?.length) {
          // ไม่ใส่ key ใน error — key ของเอกสาร KYC ห้ามลง log (spec 13 กฎ 13)
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            `r2-file: failed to delete ${res.Errors.length} file(s)`
          )
        }
      }
    }
  }

  async getPresignedDownloadUrl(fileData: FileTypes.ProviderGetFileDTO): Promise<string> {
    const target = this.targetForKey(fileData.fileKey)
    return getSignedUrl(target.client, new GetObjectCommand({ Bucket: target.bucket, Key: fileData.fileKey }), {
      expiresIn: this.downloadDuration_,
    })
  }

  protected async getObject(fileData: FileTypes.ProviderGetFileDTO) {
    if (!fileData?.fileKey) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "No fileKey provided")
    }
    const target = this.targetForKey(fileData.fileKey)
    return target.client.send(new GetObjectCommand({ Bucket: target.bucket, Key: fileData.fileKey }))
  }

  async getDownloadStream(fileData: FileTypes.ProviderGetFileDTO): Promise<Readable> {
    return (await this.getObject(fileData)).Body as Readable
  }

  async getAsBuffer(fileData: FileTypes.ProviderGetFileDTO): Promise<Buffer> {
    const res = await this.getObject(fileData)
    return Buffer.from(await res.Body!.transformToByteArray())
  }
}

export default R2FileProviderService
