# ADR-043 ฟอร์ม storefront ใช้ react-hook-form + zod ตามคู่มือฟอร์มของ shadcn และ server action คืน error ราย field (`fieldErrors`)

สถานะ: **accepted** (owner 2026-12-02 — D1–D6 = ก; Q-R57-2 = ก `Controller` + `Field`; Q-R57-3 = คงกล่อง `register-email-exists` + ผูกช่อง; Q-R57-5 = ย้ายชุดช่อง `group-join` ด้วย) · เสนอโดย planner รอบ 57 · **ภาคผนวก ก (D7 ลดขนาด JS) = accepted** (owner 2026-12-02 — Q-R57-6 = ง + รับเกณฑ์ AC-281)
เกี่ยวข้อง: spec 09 หัวข้อ "ส่วนฟอร์ม react-hook-form + error ราย field (รอบ 57)" (กฎ 94–107, AC-260–AC-272 + AC-279, task SFUI-26a..26l),
ADR-030 (dependency ของ storefront pin แบบตรงตัว, Radix ผ่าน `src/components/**`), ADR-032 (D1 ค / D4 ค ที่ไม่ได้เลือกในรอบ 48 — ADR นี้**แทน** D1 และ D4 ของ ADR-032 เฉพาะส่วนที่ระบุในข้อ "ผลต่อ ADR เดิม"),
ADR-033 (Select ของ Radix + `Field`), ADR-014 (ข้อความไทยตรงในโค้ด), spec 09 Q4 รอบ 48, Q-R49-5, Q-R49-6
เลข ADR: ADR-041 ใช้โดย planner รอบ 56 (เลข ADR-042 ไม่ได้ใช้) → ใช้ **ADR-043** (ADR-044 = affiliate `product_ids` แยกฉบับ)

## บริบท
- owner (2026-12-02) สั่งทำ 3 เรื่องคู่กัน: (1) Q4 รอบ 48 — server action ของฟอร์ม storefront คืน `fieldErrors` แล้วแสดงใต้ช่องที่ผิด **แทนข้อความรวม**;
  (2) Q-R49-5 — เลิก component ร่วมของรอบ 48 ที่ประกอบเอง (`common/components/input` + `useFieldError`, `common/components/checkbox`, spinner ของเรา) แล้วประกอบตามตัวอย่าง docs ของ shadcn;
  (3) Q-R49-6 — ใช้ "form ของ shadcn" (react-hook-form + zod — dependency ใหม่ 3 ตัว)
- สภาพโค้ด (develop `97211f94`):
  - ฟอร์ม 15 ตัว (ตาราง inventory ใน spec 09 กฎ 95) ส่งด้วย server action ผ่าน `useActionState`: แบบ `<form action>` (login, register, checkout addresses, returns — ทำงานได้แม้ไม่มี JS)
    หรือ `onSubmit` + `submitWithoutReset` (profile ×3, ที่อยู่ ×3, affiliate ×2 — ต้องมี JS); validation ฝั่ง client = attribute native + `useFieldError` (ดัก `invalid` แปลเป็นไทย)
  - error จาก server เป็นข้อความเดียวต่อฟอร์ม เช่น `MISSING_ADDRESS_MESSAGE` ("กรุณากรอกชื่อ นามสกุล ที่อยู่ … ให้ครบ") เมื่อช่องบังคับมีแต่ช่องว่าง (ผ่าน `required` ของ browser)
  - กลไกกัน React 19 reset ฟอร์มหลัง action: `submitWithoutReset`, `keepFormValues` (`onReset`), คืนค่าที่กรอกใน state (`email`, `fields`, `values`), `Checkbox` ใช้ `onClick` + `defaultChecked` (qa #353)
  - admin ใช้ `react-hook-form` 7.92.0 + `@hookform/resolvers` 6.0.0 + `zod` 4.6.7 อยู่แล้ว (`apps/backend/package.json`) — storefront ยังไม่มี
- shadcn (ตรวจ 2026-12-02):
  - `ui.shadcn.com/docs/forms` มีคู่มือ React Hook Form, TanStack Form, Formisch; **"React useActionState" ยัง Coming Soon**
  - คู่มือ React Hook Form ใช้ `Controller` + `Field`/`FieldLabel`/`FieldDescription`/`FieldError` (`<Field data-invalid>`, control `aria-invalid`, `<FieldError errors={[fieldState.error]} />`)
    + `zodResolver` — **ไม่ใช้ไฟล์ `form.tsx`**; ไม่พูดถึง server action/`setError`
  - registry `new-york-v4/form.json` (component เดิม `Form`/`FormField`/`FormItem`/`FormLabel`/`FormControl`/`FormMessage`) ยังมี — dependency `react-hook-form`, `@hookform/resolvers`, `zod`;
    หน้า `/docs/components/form` ไม่มีแล้ว (ไปหน้า forms) — เป็นของ "legacy"
  - registry `spinner` (`Loader2Icon` + `role="status"` + `aria-label="Loading"` — ไม่มี dependency ใหม่); docs: ปุ่ม loading = `<Button disabled><Spinner data-icon="inline-start" />…</Button>`
- react-hook-form 7.92: `useForm({ errors })` รับ error จาก server แบบ reactive (ต้องเป็น object ที่ reference คงที่); `progressive`/`shouldUseNativeValidation` ใช้กับ `register` + component `<Form>` ของ RHF ที่ส่งไป URL — ไม่ใช่ server action ของ Next
- e2e ที่ยึดพฤติกรรมปิด JS ของฟอร์ม: `core-14d` AC-92 (login), `core-102` AC-207 — progressive enhancement ของฟอร์มที่มี `action` ต้องคงอยู่ (spec 09 กฎ 32f)
- Medusa ไม่มี component/validation ฟอร์มของ storefront (starter ใช้ server action + attribute native) และ medusajs.com/integrations ไม่มี plugin ฟอร์มของ storefront

## ทางเลือกและข้อเสนอ

### D1 — validation/state ของฟอร์มฝั่ง client
- **ก (เสนอ — ตรงคำสั่ง owner)** `react-hook-form` + `zod` + `@hookform/resolvers` (`zodResolver`) — pin เวอร์ชันเดียวกับ admin (7.92.0 / 4.6.7 / 6.0.0) แบบตรงตัว (ADR-030);
  schema zod ต่อฟอร์มอยู่ที่ `src/lib/forms/<ฟอร์ม>.ts` (ไม่ใช่ไฟล์ `"use server"`) และ**ใช้ตัวเดียวกันทั้ง client (resolver) และ server action (`safeParse`)** — server เป็นตัวตัดสินสุดท้าย
- ข TanStack Form — มีคู่มือของ shadcn เช่นกัน แต่ admin ใช้ RHF อยู่แล้ว (สองไลบรารีในโปรเจกต์เดียว)
- ค ไม่เพิ่ม dependency — คง attribute native + `useFieldError` แล้วให้ server action คืน `fieldErrors` อย่างเดียว (ADR-032 D4 ค): เล็กกว่า แต่ไม่ตรง Q-R49-5/6 ที่ owner สั่ง

### D2 — "form ของ shadcn" ตัวไหน
- **ก (เสนอ)** ตามคู่มือ React Hook Form ปัจจุบันของ shadcn: `Controller` ของ RHF + `Field`/`FieldLabel`/`FieldError` (มีใน `ui/` แล้ว) ประกอบ**ตรงที่ผู้เรียก** — ไม่ add `form.tsx`;
  เพิ่มเองเฉพาะสิ่งที่คู่มือไม่มี (สามข้อ — ผู้ใช้ ≥ 2 ที่ทุกตัว): ป้าย `*` (`RequiredMark`), ช่องรหัสผ่าน `InputGroup` + ปุ่มแสดง/ซ่อน (`PasswordInput`), hook ผูก RHF กับ `useActionState` (`useActionForm` — ข้อ D4)
- ข `pnpm dlx shadcn@4.23.1 add form` (component เดิม): `FormControl` ใส่ `id`/`aria-describedby`/`aria-invalid` ให้อัตโนมัติ ผู้เรียกเขียนสั้นกว่า แต่ไม่อยู่ในคู่มือปัจจุบัน,
  ใช้ `Label` + `grid gap-2` ไม่ใช่ `Field` (หน้าตาช่องเปลี่ยนจากรอบ 48: ระยะ, label เป็นสีแดงเมื่อผิด) และมีสองระบบ (`Form*` กับ `Field*`) ใน `ui/`
- ค คง component ร่วม `common/components/input` แต่เปลี่ยนไส้เป็น RHF — ไม่ตรง Q-R49-5 (owner ให้ประกอบตาม docs)

### D3 — รูปแบบ `fieldErrors` และการแสดง
- **ก (เสนอ)**
  1. state ของ server action ทุกตัวในขอบเขต**เพิ่ม** key `fieldErrors?: Record<string, string>` (ไม่เปลี่ยน key เดิม — `state`/`reason`/`success`/`contactStore` คงไว้);
     key = ค่า `name` ของ control ตามที่อยู่ใน `FormData` (เช่น `first_name`, `shipping_address.first_name`, `quantity:<item_id>`); ค่า = ข้อความไทย**หนึ่งข้อความ**ต่อช่อง (issue แรกของ zod ตามลำดับ schema)
     — `setAddresses` ที่คืน `string` เปลี่ยนเป็น `{ error: string | null; fieldErrors? }`
  2. ข้อความ = ข้อความเดียวกับ validation ฝั่ง client (สร้างจาก helper ใน `src/lib/util/field-validation.ts` ชุดเดียวกับกฎ 32b เดิม: `กรุณากรอก<label>`, `กรุณาเลือก<label>`, `title` ของช่องสำหรับรูปแบบผิด)
  3. error ที่ระบุช่องได้ → แสดงใต้ช่อง (`FieldError` + `aria-invalid` + `aria-describedby`) **เท่านั้น** — ไม่แสดงข้อความรวมระดับฟอร์มซ้ำ;
     error ที่ไม่ผูกช่อง (เครือข่าย, 401, cart เปลี่ยน, รหัสผ่านผิด — ไม่บอกว่าช่องไหนผิดเพื่อความปลอดภัย) → ระดับฟอร์มที่เดิม testid เดิม;
     error ของช่องที่มีปุ่ม/ลิงก์ให้ทำต่อ (สมัครด้วยอีเมลที่มีบัญชี — ปุ่ม "เข้าสู่ระบบ" CORE-73) → คง `Alert` ระดับฟอร์มเดิม และช่องนั้น `aria-invalid` + `aria-describedby` ชี้ id ของ `Alert`
  4. โค้ดส่วนลดไม่ถูกต้อง = error ของช่อง `discount-input` → `FieldError` ใต้ช่องที่ถือ testid `promotion-error` เดิม (e2e หาเจอที่เดิมด้วย testid)
- ข คืน `errors: { field, message }[]` — ต้องแปลงอีกชั้นก่อนเข้า RHF
- ค ก ข้อ 1–2 แต่คงข้อความรวมระดับฟอร์มคู่กัน (สรุป "กรุณาแก้ไขช่องที่ระบุ") — ขัด "แทนข้อความรวม" ของ owner

### D4 — การส่งฟอร์มและ progressive enhancement
- **ก (เสนอ)** hook `useActionForm` (`src/lib/hooks/use-action-form.ts`) ห่อ `useActionState` + `useForm` (`zodResolver`, `mode: "onSubmit"`, `reValidateMode: "onChange"`):
  1. `onSubmit` = `form.handleSubmit` → ผ่าน validation → `startTransition(() => formAction(new FormData(formElement)))` — FormData อ่านจาก DOM จึงได้ hidden input เดิม
     (`PendingAddToCartFields`, `country_code`, `notice`, `order_id` ฯลฯ); `preventDefault` ทุกครั้ง → React ไม่ reset ฟอร์ม จึง**เลิก** `submitWithoutReset`, `keepFormValues`, การคืนค่าที่กรอกเพื่อ `defaultValue` และ `onClick`/`defaultChecked` ของ `Checkbox`
  2. ฟอร์มที่เดิมมี `action={formAction}` (login, register, checkout addresses, returns) **คง** `action` ไว้ → ไม่มี JS ส่งได้ตามเดิม (bubble native จาก attribute `required`/`type`/`pattern` ที่คงไว้)
     และผล `fieldErrors` จาก server แสดงใต้ช่องตั้งแต่ HTML ที่ server render (ก่อน hydrate); ฟอร์มที่เดิมต้องมี JS คงต้องมี JS (ไม่เพิ่ม/ลดความสามารถ) — **แก้โดยภาคผนวก ข (2026-12-02): login/สมัคร affiliate เป็น progressive** · **ภาคผนวก ค (2026-12-20): ส่วนสมัคร affiliate กลับเป็นต้องมี JS ตั้งแต่ KYC-6b (login คง progressive)**
  3. `noValidate` บน `<form>` เฉพาะหลัง hydrate (HTML จาก server ไม่มี `novalidate` → no-JS ยังได้ validation native)
  4. `fieldErrors` จาก state → `useForm({ errors })` (memo ตาม state); หลัง action คืน `fieldErrors` focus ช่องแรกที่ผิดตามลำดับ DOM; ค่าช่องเปลี่ยนจนผ่าน schema → error ของช่องนั้นหาย
  5. กันกดซ้ำ: ส่งได้ครั้งเดียวจน `isPending` ของ action เป็น false (แทน `useSubmitOnce` — dblclick = 1 action)
- ข ฟอร์มทุกตัวเป็น client ล้วน (เลิก `action` attribute) — ง่ายกว่าแต่ทำ AC-92 (login ปิด JS) ล้ม
- ค `useForm({ progressive: true })` + `<Form>` ของ RHF — ส่งไป URL ไม่ใช่ server action ของ Next 16 (ใช้กับ `useActionState` ไม่ได้)

### D5 — ลำดับย้าย (spec 09 Tasks)
- **ก (เสนอ)** SFUI-26a ฐาน (dependency + lib + hook + `PasswordInput`/`RequiredMark` + unit — ไม่แตะหน้า) → ย้ายทีละกลุ่มฟอร์ม: 26b login/register ∥ 26c profile ∥ 26d ที่อยู่ในบัญชี ∥ 26h คืนสินค้า ∥ 26i affiliate;
  26e ที่อยู่ใบเสร็จในโปรไฟล์ (หลัง 26d — action ร่วม), 26f checkout ที่อยู่ทั้งฟอร์ม (หลัง 26d + งานรอบ 56 ที่แตะ `modules/checkout/**`), 26g โค้ดส่วนลด;
  26j spinner ∥ (ไฟล์ที่ไม่ชนกับ task อื่น); 26l ชุดช่องเข้าร่วมกลุ่ม (`group-join` — ไม่ใช่ server action แบบ FormData จึงใช้ `useForm` ตรง, owner Q-R57-5); 26k ปิดงาน (ลบ component ร่วมเดิม + guard ใหม่) หลังทุกตัว
  ระหว่างรอบหน้าตาฟอร์มไม่ผสม: DOM ของช่อง (Field → FieldLabel → control → FieldError, testid `<t>-label`/`<t>-error`, `*`) เท่าเดิมทุก task — ไม่ต้องพัก release กลางรอบ
- ข big-bang PR เดียว — เกิน ~400 LOC มาก review ไม่ได้

### D6 — ส่วนของ Q-R49-5
- **ก (เสนอ)** (a) `common/components/input` + `useFieldError` → ประกอบตาม docs ที่ผู้เรียก แล้วลบ (26k); (b) `NativeSelect` ลบไปแล้วใน SFUI-17; (c) `common/components/checkbox` (ผู้ใช้เดียว `same_as_billing`) →
  ประกอบ `Field orientation="horizontal"` + `Checkbox` + `FieldLabel` ใน `Controller` ที่ผู้เรียก (26f) แล้วลบ (26k); (d) `useFieldError` → RHF; (e) `pnpm dlx shadcn@4.23.1 add spinner` (26j) แล้วใช้ `Spinner`
  ใน `Button` wrapper (`isLoading` — คงข้อความ "กำลังดำเนินการ..." ตามกฎ 20 + `Spinner data-icon="inline-start"` ตาม docs) และแทน `LoaderCircle animate-spin`/`common/icons/spinner`; `aria-label` ของ `Spinner` เป็นไทย (`กำลังโหลด`) ผ่าน prop
- ข ทำแค่ (a)(d) ไม่แตะ spinner

## การตัดสินใจ (owner accepted 2026-12-02)
D1 = ก, D2 = ก (`Controller` + `Field` ตามคู่มือปัจจุบัน — ไม่ add `form.tsx`), D3 = ก (อีเมลซ้ำตอนสมัคร: คงกล่อง `register-email-exists` + ผูกช่องด้วย `aria-invalid`/`aria-describedby`),
D4 = ก, D5 = ก **+ ชุดช่องเข้าร่วมกลุ่ม (`group-join.tsx`) ย้ายด้วย** (SFUI-26l — ครบทุกจุดที่มีช่องกรอกของ storefront ยกเว้น allow-list ค้นหา/ตัวกรอง/ตัวเลือกสินค้า/จำนวนบน PDP/ตะกร้า), D6 = ก;
stack ได้ (session หลักตัดสินตามแนวทางเดิม) — รายละเอียดเป็นกฎ 94–107 ของ spec 09

## ผลต่อ ADR/spec เดิม (มีผลเมื่อ task ที่ระบุ merge)
- ADR-032 D1 (component กลาง `common/components/input`) → แทนด้วย D2 ก (ลบใน 26k); ADR-032 D4 (2) "error จาก server ระดับฟอร์มเท่านั้น" → แทนด้วย D3 ก; D4 (1) "ไม่เพิ่มกฎ validation" →
  client ตรวจ "ช่องบังคับที่มีแต่ช่องว่าง" เท่ากับ server (เดิม server ตรวจอย่างเดียว) — ไม่มีกฎใหม่ที่ server ไม่มี
- ADR-030 ข้อ "task ห้ามแก้ `package.json`" — ข้อยกเว้นเฉพาะ SFUI-26a (dependency 3 ตัวนี้)
- spec 01 กฎ/AC ที่อ้างข้อความรวม `MISSING_ADDRESS_MESSAGE` และ "ช่องว่างล้วนผ่าน client แล้ว server ตอบ error" (CORE-52 กฎข้อ 110b/AC-147, CORE-63 กฎข้อ 121b) — ประกาศการแทนใน spec 09 กฎ 106 (ไม่แก้ไฟล์ spec 01)

## ผลที่ตามมา
+ error ทุกชนิดที่ระบุช่องได้อยู่ใต้ช่องนั้น ทั้งจาก client และ server (ข้อความเดียวกัน, schema เดียวกัน) — แก้ "ข้อความรวมยาว" ของฟอร์มที่อยู่
+ เลิกกลไกเฉพาะทาง 5 อย่าง (`useFieldError`, `submitWithoutReset`, `keepFormValues`, คืนค่าที่กรอกใน state, `Checkbox` onClick) — RHF ถือค่าเอง ไม่ถูก reset
+ server action ตรวจ input ด้วย schema (เดิมบาง action ไม่ตรวจ เช่นชื่อที่มีแต่ช่องว่างตอนสมัคร)
+ ฟอร์มตรงคู่มือ React Hook Form ของ shadcn (Q-R49-5/6)
− dependency ใหม่ 3 ตัวใน storefront: JS ของหน้าที่มีฟอร์มโตขึ้น (RHF ~10 KB + zod 4 ~15–20 KB gzip โดยประมาณ — วัดจริงใน PR 26b/26k)
− ผู้เรียกยาวขึ้น (~12–15 บรรทัดต่อช่อง × ~70 ช่อง) เพราะประกอบตาม docs ที่ผู้เรียก
− e2e ที่ยึดข้อความรวม (`MISSING_ADDRESS_MESSAGE`, `affiliate-register-error` ของรหัสสงวน) และ guard static ของรอบ 48 (AC-26, AC-35) ต้องแก้ — รายการปิดใน spec 09 AC-269
− คู่มือ "React useActionState" ของ shadcn ยังไม่ออก — ถ้าออกภายหลังและต่างจาก D4 ต้องทบทวน ADR นี้

## แหล่งอ้างอิง (ตรวจ 2026-12-02)
- https://ui.shadcn.com/docs/forms · https://ui.shadcn.com/docs/forms/react-hook-form · https://ui.shadcn.com/r/styles/new-york-v4/form.json · https://ui.shadcn.com/r/styles/new-york-v4/spinner.json · https://ui.shadcn.com/docs/components/spinner
- https://react-hook-form.com/docs/useform (`errors` ตั้งแต่ 7.49 — reference คงที่; `progressive`, `shouldUseNativeValidation`)
- โค้ด develop `97211f94`: `src/modules/common/components/input/index.tsx`, `src/lib/util/{submit-without-reset,field-validation,address-required}.ts`, `src/lib/hooks/use-submit-once.tsx`,
  `src/lib/data/{customer,cart,returns,affiliate-portal}.ts`, `apps/backend/package.json` (เวอร์ชัน RHF/zod/resolvers ของ admin)
- หมายเหตุ: context7 และ skill ของ Medusa เรียกไม่ได้ใน session ของ planner — ตรวจจาก docs ตรง; builder ตรวจซ้ำด้วย `pnpm dlx shadcn@4.23.1 add spinner --dry-run`
  และ `npm view react-hook-form@7.92.0 time` (pnpm `minimumReleaseAge` — เวอร์ชันนี้มีใน lockfile ของ admin แล้ว)

## ภาคผนวก ก (2026-12-02) — D7 ลดขนาด JS ของหน้าที่มีฟอร์ม

สถานะ: **accepted** (owner 2026-12-02 — spec 09 Q-R57-6 = ง; รับเกณฑ์ AC-281) · เกี่ยวข้อง: spec 09 กฎ 108, AC-280–AC-283, task SFUI-26m · ไม่แก้ D1–D6 (dependency และเวอร์ชันเดิม)

### บริบท
- ผลวัดจริง (gzip) หลังฟอร์มแรกของแต่ละหน้าย้ายมาใช้ RHF + zod: `/th/account` 328 → 431 KB (+~105 KB, PR #746 SFUI-26b), `/th/account/profile` 296.6 → 401.9 KB (+105.3 KB, #745 SFUI-26c),
  `/th/account/addresses` ~167 → ~276 KB (+~109 KB — ค่าก่อนเป็นค่าประมาณ, #744 SFUI-26d); checkout ยังไม่เปลี่ยน (26f ยังไม่ merge); ยังไม่มีใครวัด `/affiliate/login`, หน้าคืนสินค้า, หน้ากลุ่ม, ตะกร้า (26g)
  — สามหน้าที่วัดเกิน 50 KB ที่ spec 09 Non-functional ให้แจ้ง planner และสูงกว่าที่ "ผลที่ตามมา" ของ ADR นี้ประมาณไว้ (RHF ~10 KB + zod ~15–20 KB) มาก; review #746 ให้ปิดก่อนจบรอบ 57
- แยกตาม library (#746, esbuild ทีละตัว): `zod` (`import { z } from "zod"`) min 454 KB / gzip ~93 KB — รวม locales ทุกภาษาและ `toJSONSchema`; `react-hook-form` ~14 KB; `@hookform/resolvers/zod` ~1.4 KB → zod ≈ 88% ของส่วนเพิ่ม
- วิธีวัดของสาม PR ต่างกัน (นับ `<script>` ใน HTML ของ `next start` แบบไม่ login / login แล้ว / client reference manifest) — ตัวเลขเทียบกันตรงๆ ไม่ได้
- source ของ zod 4.6.7 (`node_modules`):
  - `zod` (classic): `index.js` = `import * as z from "./v4/classic/external.js"; export * from …; export { z }` และ `external.js` มี `export * as locales`; comment ใน `index.js` บอกว่า Rollup/Webpack ตัด locales ของ `import { z }` ได้
    แต่ build ของเรา (`next build` = Turbopack ค่าเริ่มต้นของ Next 16.3.8) ไม่ตัด (ผลวัด #746); `v4/classic/schemas.js` import `locales/en.js` และตัวแปลง JSON schema ตรง (ทุก schema มี method `toJSONSchema`) — ส่วนนี้ตัดไม่ได้ไม่ว่า import แบบไหน
  - `zod/mini`: API แบบฟังก์ชัน (`z.string().check(z.minLength(1, m))`) ที่ tree-shake ได้, ไม่ตั้ง locale ให้ (issue ไม่มีข้อความ = "Invalid input"), schema มี method `parse`/`parseAsync`/`safeParse` (`v4/mini/schemas.js`);
    docs ของ zod: object schema ~4.0 KB (mini) เทียบ ~13.1 KB (classic) gzip และให้ import `import * as z from "zod/mini"`
- `zodResolver` ของ `@hookform/resolvers` 6.0.0 (`zod/src/zod.ts`): ตรวจ `_zod` ก่อน → เรียก method `parse`/`parseAsync` ของ schema → แปลง error ที่ `_zod.traits.has("$ZodError")` — ใช้กับ schema ของ `zod/mini` ได้โดยไม่ต้องมี adapter
- import เกินจำเป็น: ณ `31c4a480` `src/lib/forms/*` ถูก import ฝั่ง client เฉพาะจาก component ฟอร์มในตารางกฎ 94 (`use-action-form.ts` → `form-data.ts` import zod แบบ type เท่านั้น) — ไม่มี layout/component ร่วมที่ดึง schema;
  zod อยู่เฉพาะหน้าที่มีฟอร์ม (รวม `/cart` เพราะ `discount-code`) จึงไม่มีอะไรให้ตัดในข้อนี้
- `optimizePackageImports` ของ Next แปลง named import ของ barrel file — โค้ดเราใช้ namespace `z` จึงไม่มีผล (และเป็นการแก้ `next.config.js`); "import เฉพาะ locale ที่ใช้": เราไม่ใช้ locale ใดเลย (ข้อความ error เป็นของเรา — spec 09 กฎ 97)
  แต่ classic import `en` เองเสมอ — ทำได้แค่ไม่ให้ namespace ดึง locales ทั้งหมด (ทางเลือก ข) หรือใช้ mini (ทางเลือก ก)
- ข้อจำกัด: D1 pin `react-hook-form` 7.92.0, `@hookform/resolvers` 6.0.0, `zod` 4.6.7 แบบตรงตัว — ทุกทางเลือกต้องไม่เปลี่ยน dependency/เวอร์ชัน

### ทางเลือก
- ก `zod/mini` ทุก schema (`import * as z from "zod/mini"`): package/เวอร์ชัน/resolver เดิม; แก้ `src/lib/forms/**` ทุกไฟล์ (~9 ไฟล์ ~55 จุดเป็นแบบ check) + type ใน `form-data.ts`/`use-action-form.ts`; ไม่แตะ component/DOM
  — คาด zod ฝั่ง client เหลือราว 5–10 KB → ส่วนเพิ่มต่อหน้า ~25–35 KB (< 50 KB; ต้องวัด); − schema อ่านยากกว่า method chain เล็กน้อย, schema ใหม่ต้องเขียนแบบ mini (static AC-280), ไม่มีข้อความอังกฤษ fallback
- ข คง classic เปลี่ยนแค่ `import { z } from "zod"` → `import * as z from "zod"` (รูปแบบใน docs ของ zod) — diff เล็กมาก; ตัดได้อย่างมากแค่ locales (ตัวแปลง JSON schema + method ของ classic ยังอยู่ ~13 KB+ ต่อ docs)
  — ผลกับ Turbopack ไม่แน่นอน (ต้องวัด) อาจไม่ถึงเกณฑ์
- ค ยอมรับขนาดปัจจุบัน (~+105 KB gzip ต่อหน้าที่มีฟอร์ม) ไม่ทำ SFUI-26m — แก้ Non-functional ของ spec 09 เป็นไม่มีเพดาน
- **ง (เสนอ — owner เลือก 2026-12-02)** ข ก่อนแล้ววัดด้วยวิธีเดียวกัน (spec 09 กฎ 108a) — ทุก route ผ่านเกณฑ์ → จบ; ไม่ผ่าน → ทำ ก ใน task เดียวกัน (กฎ 108b–c): ได้ diff เล็กที่สุดที่ถึงเกณฑ์ ไม่ต้องตัดสินจากการคาดเดาว่า Turbopack ตัดอะไรได้
- (ไม่เสนอ) โหลด schema/resolver แบบ dynamic import ตอน submit แรก — submit แรกช้า, ซับซ้อนกับ `useActionForm` (กฎ 100) และ server ยังใช้ schema ตัวเดียวกัน · เปลี่ยน validator (เช่น valibot) — dependency ใหม่ ขัดข้อจำกัด

### การตัดสินใจ (owner accepted 2026-12-02)
D7 = ง + เกณฑ์ (spec 09 AC-281): ทุก route ที่มีฟอร์มของกฎ 94 (R1–R8) ≤ baseline `97211f94` (ก่อน SFUI-26a) + 50 KB gzip วัดด้วย `next build` + `route-js-size.mjs` ชุดเดียวกัน;
ถ้าขั้น ก ยังไม่ถึงเกณฑ์ → builder หยุดแจ้ง planner (ไม่เปลี่ยน dependency/`next.config.js` เอง)

### ผลที่ตามมา
+ ลด ~70–80 KB gzip ต่อหน้าที่มีฟอร์ม (ประมาณ — ตัวเลขจริงใน PR SFUI-26m) โดยไม่เพิ่ม/เปลี่ยน dependency และไม่เปลี่ยน UI/พฤติกรรม (e2e เดิมผ่านโดยไม่แก้ — AC-283)
+ มี script วัดขนาด JS ต่อ route ที่รันซ้ำได้ (เลิกวัดคนละวิธีแบบ #744/#745/#746)
− ถ้าจบที่ ก: schema ทุกตัว (ปัจจุบันและอนาคต) เขียนแบบ `zod/mini` — static AC-280 กัน; admin ยังใช้ `zod` classic (คนละ bundle ไม่กระทบ)
− ข้อ "dependency ใหม่ 3 ตัว: RHF ~10 KB + zod 4 ~15–20 KB" ใน "ผลที่ตามมา" เดิม ให้อ่านคู่กับตัวเลขจริงในภาคผนวกนี้

### แหล่งอ้างอิง (ตรวจ 2026-12-02)
- `node_modules/.pnpm/zod@4.6.7/node_modules/zod/{index.js,v4/classic/external.js,v4/classic/schemas.js,v4/mini/index.js,v4/mini/external.js,v4/mini/schemas.js,v4/mini/checks.js}`
- `node_modules/.pnpm/@hookform+resolvers@6.0.0_…/node_modules/@hookform/resolvers/zod/src/zod.ts`
- https://zod.dev/packages/mini · `docs/evidence/storefront-forms-r57/SFUI-26{b,c,d}-tests.txt` (ผลวัดของ #746/#745/#744)

## ภาคผนวก ข (2026-12-02) — D4 ข้อ 2: login/สมัคร affiliate เป็น progressive

สถานะ: **accepted** (owner ตอบ spec 09 Q-R57-7 = ข, 2026-12-02 — planner เสนอ ก) · เกี่ยวข้อง: spec 09 กฎ 109–110, AC-286, AC-288–AC-290, task SFUI-26n, SFUI-26o

### บริบท
- qa #743 พบว่าฟอร์มที่ต้องมี JS (D4 ข้อ 2) render `<form>` ที่ไม่มี `action`/`method` → submit ก่อน hydrate หรือปิด JS = GET ไป URL เดิม ค่าทุกช่องรวมอีเมล/รหัสผ่านของ affiliate ลง query string
- SFUI-26n (spec 09 กฎ 109) แก้ทุกฟอร์มที่ต้องมี JS ให้ส่ง `method="post"` — ค่าไม่หลุดแล้ว แต่ผู้ใช้ไม่มี JS ได้หน้าเดิมว่าง

### ทางเลือก
- ก คง affiliate "ต้องมี JS" (กฎ 109 พอ) — ไม่เพิ่มงาน
- ข affiliate login/สมัครเป็น progressive แบบ login ลูกค้า (26b) — `progressive: true` + server action คืน state ที่ render ผลได้จาก server
- (ไม่เสนอ) ปิดปุ่ม submit จน hydrate — ผู้ใช้ไม่มี JS ส่งไม่ได้เลย

### การตัดสินใจ
ข (owner): D4 ข้อ 2 ยกเว้น `affiliate/components/auth-forms` (login + สมัคร) — ใช้กลไกของ D4 ข้อ 2–3 เดิม (`action={formAction}`, HTML ไม่มี `novalidate`, `fieldErrors` แสดงจาก server);
ค่าที่กรอกกลับมาใน state ผ่าน `values` **ยกเว้นรหัสผ่าน** (state ถูก serialize ลง HTML/RSC payload) — spec 09 กฎ 110; ฟอร์มอื่นที่ต้องมี JS คงเดิม + กฎ 109

### ผลที่ตามมา
+ affiliate login/สมัครใช้ได้ทั้งมี/ไม่มี JS แบบเดียวกับลูกค้า; ไม่มี dependency/โค้ดกลางใหม่ (`useActionForm` รองรับ `progressive` อยู่แล้ว)
− state ของ action affiliate มี `values` เพิ่ม (ต้องกันรหัสผ่านหลุด — unit AC-288 (3)); e2e ปิด JS ใหม่ (AC-289)

## ภาคผนวก ค (2026-12-20, Q-KYC-18) — สมัคร affiliate ต้องมี JavaScript (แก้ภาคผนวก ข เฉพาะส่วนสมัคร)

สถานะ: **accepted** (owner 2026-12-20 — ถามในแชทในชื่อ "Q-KYC-17"; เลขในเอกสารเป็น Q-KYC-18 เพราะ Q-KYC-17 ของ spec 13 = หักภาษี ณ ที่จ่าย) ·
เกี่ยวข้อง: spec 09 กฎ 109, 110f, AC-286, AC-288, AC-289; spec 13 กฎ 6, คำตัดสินข้อ 21, AC-443, task KYC-6b

### บริบท
- spec 13 (Q-KYC-1 = ข) เปลี่ยนการสมัคร affiliate เป็นฟอร์มต้นแบบทั้งหน้าที่ `/[cc]/affiliate/register` — ช่องที่อยู่เป็น Combobox (Popover + Command ของ shadcn), ธนาคารเป็น `Select`,
  ข้อตกลงเป็น `Checkbox` (Radix ทั้งหมด) และค้นที่อยู่ในฝั่ง browser (ADR-053) — ทั้งหมดทำงานไม่ได้เมื่อไม่มี JS (Radix render input ที่ส่งในฟอร์มหลัง mount เท่านั้น)
- ภาคผนวก ข ทำให้สมัครแบบไม่มี JS ได้เพราะฟอร์มเดิมมีแค่ช่อง native 4 ช่อง; การคงไว้กับฟอร์มใหม่ต้องมีชุดช่อง native สำรองแยก (ที่อยู่, ธนาคาร, checkbox) = โค้ดซ้ำสองชุด

### ทางเลือก
- ก (owner เลือก) หน้าสมัครต้องมี JS: ไม่ `progressive` (กฎ 109 — ส่ง `method="post"` ค่าไม่ลง URL) + `<noscript>` บอกให้เปิด JavaScript
- ข ทำชุดช่อง native สำรองให้สมัครได้ไม่มี JS — โค้ด/test ซ้ำสองชุด และค้นที่อยู่ไม่ได้ (ต้องพิมพ์เอง = `address_manual` ทุกคน)

### การตัดสินใจ
ก: ภาคผนวก ข **ส่วนสมัคร** ยกเลิกตั้งแต่ KYC-6b — ฟอร์มสมัคร affiliate (emailpass และ LINE) กลับอยู่ใต้ D4 ข้อ 2 (ต้องมี JS) + กฎ 109;
ไม่มี JS แสดง `<noscript>` `affiliate-register-js-required` "ต้องเปิด JavaScript เพื่อสมัคร" · **คงเดิม**: login affiliate แบบไม่มี JS (ภาคผนวก ข ส่วน login),
ฟอร์มอัปโหลดเอกสารในหน้าโปรไฟล์แบบไม่มี JS (spec 13 กฎ 6)

### ผลที่ตามมา
+ ฟอร์มสมัครชุดเดียว ไม่มีชุดสำรอง; ไม่มีโค้ดกลางใหม่ (`useActionForm` ไม่ส่ง `progressive`)
− ผู้ใช้ที่ปิด JS สมัคร affiliate ไม่ได้ (เห็นข้อความ `<noscript>`); e2e ส่วนสมัครของ `sfui-26o` (AC-289 (3)(4)) และเคสสมัครใน `sfui-26n` (AC-286) ถูกปรับใน KYC-6b (spec 13 AC-443)
