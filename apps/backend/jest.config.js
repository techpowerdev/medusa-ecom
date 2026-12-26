const { loadEnv } = require("@medusajs/utils");
loadEnv("test", process.cwd());

module.exports = {
  transform: {
    "^.+\\.[jt]s$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", decorators: true },
        },
      },
    ],
    // CORE-N43 (AC-683): unit ของ widget admin render component จริง (.tsx) — แยก entry เพราะ parser tsx อ่าน `<T>x` ใน .ts ไม่ได้
    "^.+\\.tsx$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", tsx: true },
          transform: { react: { runtime: "automatic" } },
        },
      },
    ],
  },
  testEnvironment: "node",
  moduleFileExtensions: ["js", "ts", "tsx", "json"],
  modulePathIgnorePatterns: ["dist/", "<rootDir>/.medusa/"],
  // OPS-47 (spec 07 กฎข้อ 27f): @tanstack/react-table 9 (ผ่าน DataTable ของ @medusajs/ui 4.3) และ path-to-regexp 9 (express5-matchers —
  // review #688) เป็น ESM-only → ให้ swc แปลงด้วย (รูปแบบครอบ path `.pnpm/<pkg>@…` ของ pnpm) ส่วน node_modules อื่นยังไม่แปลงเหมือนเดิม
  transformIgnorePatterns: ["/node_modules/(?!\\.pnpm/(?:@tanstack\\+|path-to-regexp@)|@tanstack/|path-to-regexp/)"],
  setupFiles: ["./integration-tests/setup.js"],
};

// hotfix CI OOM: integration test ใช้ DB/Redis ร่วมกัน จึงรันทีละ suite (maxWorkers: 1) แต่ใน worker
// แยกที่ถูก recycle เมื่อ heap หลังจบ suite เกิน workerIdleMemoryLimit — แทน --runInBand ที่สะสม
// หน่วยความจำทุก suite ไว้ใน process เดียวจน heap เต็ม (jest >= 29.3 ใช้ worker เสมอเมื่อตั้ง limit)
const INTEGRATION_WORKER = { maxWorkers: 1, workerIdleMemoryLimit: "1024MB" };

if (process.env.TEST_TYPE === "integration:http") {
  module.exports.testMatch = ["**/integration-tests/http/*.spec.[jt]s"];
  // OPS-15: ปล่อย pool ของ app ก่อน runner restore DB (ดู integration-tests/pg-pool.ts)
  module.exports.setupFilesAfterEnv = ["./integration-tests/setup-after-env.ts"];
  Object.assign(module.exports, INTEGRATION_WORKER);
} else if (process.env.TEST_TYPE === "integration:modules") {
  module.exports.testMatch = ["**/src/modules/*/__tests__/**/*.[jt]s"];
  // OPS-6 (AC-8): *.unit.spec.* ถูกรันใน test:unit แล้ว — ไม่จับซ้ำ
  module.exports.testPathIgnorePatterns = ["/node_modules/", "\\.unit\\.spec\\.[jt]s$"];
  Object.assign(module.exports, INTEGRATION_WORKER);
} else if (process.env.TEST_TYPE === "unit") {
  module.exports.testMatch = ["**/src/**/__tests__/**/*.unit.spec.[jt]s"];
  // spec 10 กฎ 16 (AI18N-1): instance แยกของ i18next (lng=en) ให้ helper src/admin/i18n/t.ts — เฉพาะ unit
  module.exports.setupFiles = [...module.exports.setupFiles, "./src/admin/__tests__/i18n-setup.ts"];
}
