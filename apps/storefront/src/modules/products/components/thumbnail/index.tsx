import { cn } from "@/lib/utils"
import Image from "next/image"
import React from "react"

import PlaceholderImage from "@modules/common/icons/placeholder-image"

type ThumbnailProps = {
  thumbnail?: string | null
  images?: { url?: string }[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  alt?: string
  // CORE-N27 (spec 01 กฎข้อ 207d): ไม่ส่ง = ค่าเดิมของ `ImageOrPlaceholder` (ผู้ใช้อื่นไม่เปลี่ยน)
  sizes?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  isFeatured,
  className,
  alt = "",
  sizes,
  "data-testid": dataTestid,
}) => {
  const initialImage = thumbnail || images?.[0]?.url

  return (
    // SFUI-6 (กฎ 19): เดิมเป็น <Container> ของ shim (clsx "bg-white rounded-lg p-4" + class ผู้เรียก) — ใน CSS ของ v3 บน develop .bg-white/.p-4 อยู่หลัง .bg-ui-bg-subtle จึงชนะ → พื้นขาว (bg-card) ไม่ใช่ bg-muted
    <div
      className={cn(
        "relative w-full overflow-hidden p-4 bg-card shadow-sm rounded-lg group-hover:shadow-md transition-shadow ease-in-out duration-150",
        className,
        {
          "aspect-[11/14]": isFeatured,
          "aspect-[9/16]": !isFeatured && size !== "square",
          "aspect-[1/1]": size === "square",
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full",
        }
      )}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder
        image={initialImage}
        size={size}
        alt={alt}
        sizes={sizes}
      />
    </div>
  )
}

const DEFAULT_SIZES =
  "(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"

const ImageOrPlaceholder = ({
  image,
  size,
  alt,
  sizes = DEFAULT_SIZES,
}: Pick<ThumbnailProps, "size" | "alt" | "sizes"> & { image?: string }) => {
  return image ? (
    <Image
      src={image}
      alt={alt ?? ""}
      className="absolute inset-0 object-cover object-center"
      draggable={false}
      quality={50}
      sizes={sizes}
      fill
    />
  ) : (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center">
      <PlaceholderImage size={size === "small" ? 16 : 24} />
    </div>
  )
}

export default Thumbnail
