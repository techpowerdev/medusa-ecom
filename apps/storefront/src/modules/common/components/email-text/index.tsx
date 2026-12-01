import { Fragment } from "react"

/**
 * CORE-107 (spec 01 กฎข้อ 168c): อีเมลที่มีจุดตัดบรรทัด (`<wbr>`) หลัง "@" และก่อน "." ของโดเมน
 * — โดเมนอยู่ใน inline-block (max-w-full): สั้นกว่าคอลัมน์ → ขึ้นบรรทัดใหม่ทั้งก้อน ไม่ถูกตัดกลางคำ (เดิม "…@example.c / om"
 * และ `<wbr>` อย่างเดียวยังตัด "example / .com" ได้ในบางความยาว); ยาวกว่าคอลัมน์ → ตัดที่ `<wbr>`/overflow-wrap ของผู้เรียก
 * ข้อความ (textContent/การคัดลอก) เท่าเดิม — `<wbr>` ไม่เพิ่มอักขระ
 */
const EmailText = ({ email }: { email: string | null | undefined }) => {
  if (!email) return null
  const at = email.lastIndexOf("@")
  if (at < 0) return <>{email}</>
  const [first, ...rest] = email.slice(at + 1).split(".")
  return (
    <>
      {email.slice(0, at + 1)}
      <wbr />
      <span className="inline-block max-w-full">
        {first}
        {rest.map((part, i) => (
          <Fragment key={i}>
            <wbr />
            {`.${part}`}
          </Fragment>
        ))}
      </span>
    </>
  )
}

export default EmailText
