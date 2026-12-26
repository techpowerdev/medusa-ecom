# QA SFUI-N18 — ปุ่ม loading ไม่ animate ความกว้าง (spec 09 กฎ 134, AC-695–697) · PR #1143
prod build ห่าง develop 0 commit

| AC | Result | Evidence |
|----|--------|----------|
| AC-695 | pass | unit `src/sfui-n18-button-transition.test.tsx` + `src/components/button.test.tsx` 32/32 |
| AC-696 | pass | `e2e/sfui-n18-button-loading-transition.spec.ts` ผ่านบน PR ล้มบน develop · QA วัด rAF 20 เฟรมหลัง `aria-busy` หาย (เข้าสู่ระบบ, เพิ่มลงตะกร้า, ใช้โค้ด): PR x/width เปลี่ยน 0px, padding-left 16px ทุกเฟรม · develop padding ไล่ 12→16px ~10 เฟรม ปุ่มใช้โค้ดกว้างขึ้นแบบ animate 8px |
| AC-697 | pass | hover มี transitionrun `background-color`, focus มี `box-shadow` · computed style 21 property ของ 24 ปุ่ม บน /th, /store, /products/t-shirt, /cart, /checkout, /account, /account/orders ที่ 390/1280 เทียบ develop ต่าง 0 จุด นอกจาก `transition-property` · regression 18 ผ่าน 3 ข้าม (Stripe จริง → CI) |

- Edge: dblclick ปุ่มเข้าสู่ระบบระหว่าง loading → server action 1 ครั้ง
- ข้อสังเกต: ปุ่มที่ import `ui/button` ตรง (`password-input-toggle`, `login-to-register-button`, `logout-button`) ยัง `transition: all` (ไม่มี loading — นอกกฎ 134)
CI artifact: `e2e-evidence-<i>`
