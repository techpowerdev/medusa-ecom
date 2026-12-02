// SFUI-26a (spec 09 กฎ 30, 104a; ADR-043 D2 ก): ป้าย * ของช่องบังคับใน FieldLabel — shadcn ไม่มี; aria-hidden จึงไม่อยู่ในชื่อที่เข้าถึงได้ของช่อง
export default function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-destructive">
      *
    </span>
  )
}
