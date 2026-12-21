#!/usr/bin/env bash
# จัดกลุ่มไฟล์ที่เปลี่ยน แล้วพิมพ์ `code=true|false`, `backend=true|false` และ `refund_email=true|false` (ใช้ใน job `changes` ของ ci.yml)
#   classify-changes.sh <base>...<head>   → คำนวณรายชื่อไฟล์ด้วย git diff --no-renames (โหมดที่ CI ใช้)
#   classify-changes.sh < files.txt       → อ่านรายชื่อไฟล์ (บรรทัดละไฟล์) จาก stdin
# --no-renames: rename ต้องนับทั้ง path เดิมและ path ใหม่ ไม่อย่างนั้นการย้ายไฟล์ backend ไป docs/ หรือ
# apps/storefront/ หรือเปลี่ยนเป็น .md จะเห็นแค่ path ใหม่แล้วได้ code=false/backend=false
# - เอกสาร = `docs/**` (รวมไฟล์ทุกชนิดใน docs/evidence/) และ `*.md` ทุกที่ (รวม .claude/**/*.md) → ไม่นับเป็นโค้ด
#   ยกเว้น `docs/ops/**` (OPS-22, spec 07 AC-37) = โค้ด backend เพราะ unit test prod-guards/ops-runbook/
#   backup-runbook.unit.spec.ts อ่านไฟล์เหล่านี้ และรันใน job backend-suites เฉพาะเมื่อ backend=true แก้ runbook แล้วต้องรัน test
#   (tools/ci/check-stripe-events.sh ก็อ่าน docs/ops/production.md แต่รันใน lint-typecheck ทุก PR อยู่แล้ว)
# - code    = มีไฟล์ที่ไม่ใช่เอกสารอย่างน้อยหนึ่งไฟล์
# - backend = มีไฟล์โค้ดที่อยู่นอก `apps/storefront/**` (apps/backend, lockfile, package.json ที่ root,
#             pnpm-workspace.yaml, .nvmrc, .github/workflows, docker-compose*, tools/ และ config ที่ root อื่นๆ)
# - refund_email (OPS-N2, spec 07 กฎข้อ 33 — owner 2026-12-21) = มีไฟล์ทางจ่าย/คืนเงินที่ e2e pay-19 ทดสอบ → shard ได้ secret
#             E2E_PROMPTPAY_REFUND_EMAIL (pay-19 คืนเงินพร้อมเพย์จริง → Stripe ส่งอีเมลขอบัญชีไปที่อีเมลบัญชี); false → pay-19 skip
#             เกณฑ์: pay-19 + helper ที่ import (ตรวจครบโดย e2e/ops-n2-refund-email-gate.unit.spec.ts) + playwright.config.ts,
#             backend: guard/route ของ payment collection + cart complete, workflow payment, hook ของ completion (complete-cart/
#             paid-completion/flash-sale), ไฟล์ที่ชื่อมี refund/payment/promptpay/stripe (ยกเว้น src/admin — UI แอดมินที่ pay-19 ไม่ใช้),
#             medusa-config.ts, package.json ของ backend/root (bump Medusa); storefront: checkout ทั้งหมด, lib/data/{cart,payment}.ts,
#             ไฟล์ที่ชื่อมี refund/payment/promptpay/stripe; CI ของ gate เอง (ci.yml, classify-changes.sh)
#             ไม่นับ: middlewares.ts/lockfile/package.json ของ storefront (แตะบ่อย — push ไป main ยังรัน pay-19 เสมอ)
# ไม่มีไฟล์เลย (กันพลาด) → ทุกตัวเป็น true
set -euo pipefail

if [ "$#" -gt 0 ]; then
  files=$(git diff --name-only --no-renames "$1")
else
  files=$(cat)
fi
# รายชื่อไฟล์ไปที่ stderr ให้เห็นใน log ของ CI (stdout เป็น output ของ job เท่านั้น)
printf '%s\n' "$files" >&2

code=false
backend=false
refund_email=false
count=0
while IFS= read -r f; do
  [ -z "$f" ] && continue
  count=$((count + 1))
  case "$f" in
    docs/ops/*) code=true; backend=true ;;
    docs/* | *.md) ;;
    apps/storefront/*) code=true ;;
    *) code=true; backend=true ;;
  esac
  # OPS-N2: `*` ใน case ของ bash ข้าม `/` ได้ (apps/backend/src/*refund* = ทุกระดับ)
  case "$f" in
    apps/backend/src/admin/*) ;;
    apps/storefront/e2e/pay-19-promptpay-refunded-reload.spec.ts | \
    apps/storefront/e2e/support/admin-auth.ts | apps/storefront/e2e/support/cart-completion.ts | \
    apps/storefront/e2e/support/evidence-rules.ts | apps/storefront/e2e/support/evidence-save.ts | \
    apps/storefront/e2e/support/fixtures.ts | apps/storefront/e2e/support/flash-sale.ts | \
    apps/storefront/e2e/support/medusa.ts | apps/storefront/e2e/support/paths.ts | \
    apps/storefront/e2e/support/promptpay-race.ts | apps/storefront/e2e/support/server-action.ts | \
    apps/storefront/e2e/support/stripe-api.ts | apps/storefront/e2e/support/stripe-env.ts | \
    apps/storefront/e2e/support/stripe.ts | apps/storefront/e2e/support/thai-text.ts | \
    apps/storefront/playwright.config.ts | \
    apps/backend/src/api/store/payment-collections/* | apps/backend/src/api/store/carts/* | \
    apps/backend/src/workflows/payment/* | apps/backend/src/workflows/hooks/complete-cart-* | \
    apps/backend/src/workflows/hooks/paid-completion-* | apps/backend/src/workflows/hooks/flash-sale-* | \
    apps/backend/src/*refund* | apps/backend/src/*payment* | apps/backend/src/*promptpay* | apps/backend/src/*stripe* | \
    apps/backend/medusa-config.ts | apps/backend/package.json | package.json | \
    apps/storefront/src/modules/checkout/* | "apps/storefront/src/app/[countryCode]/(checkout)/"* | \
    apps/storefront/src/lib/data/cart.ts | apps/storefront/src/lib/data/payment.ts | \
    apps/storefront/src/*refund* | apps/storefront/src/*payment* | apps/storefront/src/*promptpay* | apps/storefront/src/*stripe* | \
    .github/workflows/ci.yml | tools/ci/classify-changes.sh) refund_email=true ;;
  esac
done <<< "$files"

if [ "$count" -eq 0 ]; then code=true; backend=true; refund_email=true; fi
echo "code=$code"
echo "backend=$backend"
echo "refund_email=$refund_email"
