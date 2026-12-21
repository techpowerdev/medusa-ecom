#!/usr/bin/env bash
# OPS-10 (spec 07 AC-14): test ของ tools/ci/classify-changes.sh — 30 เคส (25 โหมด stdin + 5 rename โหมด git range)
# OPS-22 (spec 07 AC-37): +5 เคส `docs/ops/**` นับเป็นโค้ด (unit test อ่านไฟล์เหล่านี้) — รวม 35 เคส
# OPS-N2 (spec 07 กฎข้อ 33, AC-446): +39 เคส output `refund_email` (ส่ง secret ของ pay-19 ให้ shard เฉพาะ PR ที่แตะทางจ่าย/คืนเงิน) — รวม 74 เคส
#   review #934: เกณฑ์ = import closure ของจุดเข้าฝั่งแอป (+15 เคส: closure +11 รวม promotion-active ที่ย้ายจาก false, ไม่นับ +4; ลบเคส false เดิม 1) — รวม 88 เคส
# รันใน job `lint-typecheck` ของ ci.yml; แก้กติกาใน script แล้วต้องแก้เคสที่นี่ด้วย (ไม่งั้น test ล้ม)
# CLASSIFY=<path> ใช้ทดสอบ script อื่น (positive control: ชี้ไปที่สำเนาที่แก้กติกาแล้ว test ต้องล้ม)
set -uo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
classify=${CLASSIFY:-$root/tools/ci/classify-changes.sh}
case "$classify" in /*) ;; *) classify="$PWD/$classify" ;; esac

pass=0
fail=0

check() { # <ชื่อเคส> <ผลที่คาด code/backend> <ผลจริง>
  if [ "$2" = "$3" ]; then
    pass=$((pass + 1))
    echo "ok   - $1 → $3"
  else
    fail=$((fail + 1))
    echo "FAIL - $1 → ได้ $3 คาด $2"
  fi
}

result() { # แปลง stdout ของ classify เป็น "<code>/<backend>"
  local out
  out=$("$@" 2>/dev/null) || { echo "exit-error"; return; }
  echo "$(sed -n 's/^code=//p' <<< "$out")/$(sed -n 's/^backend=//p' <<< "$out")"
}

refund_case() { # <ชื่อเคส> <ผลที่คาด refund_email> <ไฟล์...> (OPS-N2)
  local name=$1 want=$2 out
  shift 2
  out=$(printf '%s\n' "$@" | "$classify" 2>/dev/null) || { check "$name" "$want" "exit-error"; return; }
  check "$name" "$want" "$(sed -n 's/^refund_email=//p' <<< "$out")"
}

stdin_case() { # <ชื่อเคส> <ผลที่คาด> <ไฟล์...>
  local name=$1 want=$2
  shift 2
  check "$name" "$want" "$(printf '%s\n' "$@" | result "$classify")"
}

# --- โหมด stdin (25 เคส ชุดเดิมของ #59) ---
stdin_case "spec ใน docs/" false/false docs/spec/01-core-medusa.md
stdin_case "README.md ที่ root" false/false README.md
stdin_case ".claude/agents/*.md" false/false .claude/agents/builder.md
stdin_case "CLAUDE.md + ROADMAP" false/false CLAUDE.md docs/ROADMAP.md
stdin_case "png/txt ใน docs/evidence/" false/false docs/evidence/core/CORE-5/01-home.png docs/evidence/core/CORE-5-tests.txt
stdin_case ".md ใน apps/backend" false/false apps/backend/README.md
stdin_case "backend" true/true apps/backend/src/api/middlewares.ts
stdin_case "เอกสาร + backend" true/true docs/spec/01.md apps/backend/src/x.ts
stdin_case "storefront ล้วน" true/false apps/storefront/src/app/page.tsx
stdin_case "storefront + เอกสาร" true/false docs/spec/01.md apps/storefront/e2e/a.spec.ts README.md
stdin_case "package.json ของ storefront" true/false apps/storefront/package.json
stdin_case "storefront + backend" true/true apps/storefront/src/a.tsx apps/backend/src/b.ts
stdin_case "ไฟล์ CI (.github/workflows)" true/true .github/workflows/ci.yml
stdin_case "PR template (.md ใน .github)" false/false .github/pull_request_template.md
stdin_case "lockfile" true/true pnpm-lock.yaml
stdin_case "package.json ที่ root" true/true package.json
stdin_case "pnpm-workspace.yaml" true/true pnpm-workspace.yaml
stdin_case ".nvmrc" true/true .nvmrc
stdin_case "docker-compose.prod.yml" true/true docker-compose.prod.yml
stdin_case "tools/ops" true/true tools/ops/smoke-worker-mode.sh
stdin_case "eslint.config.ts ที่ root" true/true eslint.config.ts
stdin_case ".mdx ไม่ใช่ .md" true/true apps/backend/notes.mdx
stdin_case "prefix trap apps/storefront-legacy" true/true apps/storefront-legacy/x.ts
check "diff ว่าง (กันพลาด)" true/true "$(printf '' | result "$classify")"
stdin_case "path มีช่องว่างใน docs/" false/false "docs/design/a b.md"

# --- OPS-22 (AC-37): docs/ops/** เป็นโค้ด (4 เคส stdin) ---
stdin_case "docs/ops/ (runbook ที่ unit test อ่าน)" true/true docs/ops/production.md
stdin_case "docs/ops/ + spec" true/true docs/ops/production.md docs/spec/01.md
stdin_case "prefix trap docs/evidence/ops/ ยังเป็นเอกสาร" false/false docs/evidence/ops/OPS-22-tests.txt
stdin_case "prefix trap docs/ops-notes/ ยังเป็นเอกสาร" false/false docs/ops-notes/a.md

# --- OPS-N2 (AC-446): refund_email=true เฉพาะไฟล์ทางจ่าย/คืนเงินที่ pay-19 ทดสอบ (26 เคส true + 13 เคส false) ---
# e2e: pay-19 + helper ที่ import (สมบูรณ์ตรวจโดย e2e/ops-n2-refund-email-gate.unit.spec.ts)
refund_case "pay-19 spec" true apps/storefront/e2e/pay-19-promptpay-refunded-reload.spec.ts
refund_case "helper promptpay-race" true apps/storefront/e2e/support/promptpay-race.ts
refund_case "helper stripe" true apps/storefront/e2e/support/stripe.ts
refund_case "helper cart-completion" true apps/storefront/e2e/support/cart-completion.ts
refund_case "helper fixtures (ทุก e2e import)" true apps/storefront/e2e/support/fixtures.ts
refund_case "playwright.config.ts" true apps/storefront/playwright.config.ts
# backend: guard/reset ของ payment collection + cart complete, workflow/hook ของ completion, refund/stripe
refund_case "payment-collections guard" true apps/backend/src/api/store/payment-collections/refunded-collection-reset.ts
refund_case "carts paid-session-guard" true apps/backend/src/api/store/carts/paid-session-guard.ts
refund_case "workflows/payment" true apps/backend/src/workflows/payment/reset-cart-payment-collection.ts
refund_case "hook paid-completion-failure" true apps/backend/src/workflows/hooks/paid-completion-failure.ts
refund_case "hook complete-cart-validate" true apps/backend/src/workflows/hooks/complete-cart-validate.ts
refund_case "hook flash-sale-allocation" true apps/backend/src/workflows/hooks/flash-sale-allocation.ts
refund_case "subscriber stripe-refund-webhook" true apps/backend/src/subscribers/stripe-refund-webhook.ts
refund_case "lib refunded-payments" true apps/backend/src/lib/refunded-payments.ts
refund_case "job refund-failure-scan" true apps/backend/src/jobs/refund-failure-scan.ts
refund_case "module stripe-shared-customer" true apps/backend/src/modules/stripe-shared-customer/service.ts
refund_case "medusa-config.ts (payment provider)" true apps/backend/medusa-config.ts
refund_case "package.json ของ backend (bump Medusa)" true apps/backend/package.json
refund_case "package.json ที่ root" true package.json
# storefront: checkout (review/PaymentButton/พร้อมเพย์), server action ของ cart/payment, util จ่ายเงิน
refund_case "checkout review" true apps/storefront/src/modules/checkout/components/review/index.tsx
refund_case "หน้า checkout" true "apps/storefront/src/app/[countryCode]/(checkout)/checkout/page.tsx"
refund_case "lib/data/cart.ts (placeOrder)" true apps/storefront/src/lib/data/cart.ts
refund_case "util promptpay-finish" true apps/storefront/src/lib/util/promptpay-finish.ts
# CI ของ gate เอง
refund_case "ci.yml" true .github/workflows/ci.yml
refund_case "เอกสาร + pay-19" true docs/spec/06-payments-stripe.md apps/storefront/e2e/pay-19-promptpay-refunded-reload.spec.ts
check "refund_email: diff ว่าง (กันพลาด)" true "$(printf '' | "$classify" 2>/dev/null | sed -n 's/^refund_email=//p')"
# false
refund_case "เอกสารล้วน (spec 06)" false docs/spec/06-payments-stripe.md
refund_case "prefix trap evidence ของ PAY-19" false docs/evidence/payments/PAY-19-tests.txt
refund_case "storefront หน้าแรก" false apps/storefront/src/app/page.tsx
refund_case "e2e คืนเงินอื่น (อีเมลสุ่ม)" false apps/storefront/e2e/payments-refund.spec.ts
refund_case "e2e/support อื่น" false apps/storefront/e2e/support/admin.ts
refund_case "package.json ของ storefront" false apps/storefront/package.json
refund_case "lockfile" false pnpm-lock.yaml
refund_case "middlewares.ts (กลาง)" false apps/backend/src/api/middlewares.ts
refund_case "module group_buy" false apps/backend/src/modules/group_buy/service.ts
refund_case "admin widget refund-blocked (admin UI)" false apps/backend/src/admin/widgets/order-refund-blocked.tsx
refund_case "affiliate payout (ไม่ใช่ payment)" false apps/backend/src/api/affiliate/me/payouts/route.ts
refund_case "tools/ci script อื่น" false tools/ci/e2e-flaky-summary.mjs

# --- review #934: import closure ของจุดเข้าฝั่งแอป (ครบทุกไฟล์ตรวจโดย e2e/ops-n2-refund-email-gate.unit.spec.ts) ---
refund_case "closure: hook promotion-active (completion)" true apps/backend/src/workflows/hooks/promotion-active.ts
refund_case "closure: flash_sale service (FLASH_LIMIT_EXCEEDED)" true apps/backend/src/modules/flash_sale/service.ts
refund_case "closure: flash_sale utils/allowance" true apps/backend/src/modules/flash_sale/utils/allowance.ts
refund_case "closure: lib/flash-sale-units" true apps/backend/src/lib/flash-sale-units.ts
refund_case "closure: workflow upsert-flash-sale-config" true apps/backend/src/workflows/flash-sale/upsert-flash-sale-config.ts
refund_case "closure: admin flash-sales config route" true "apps/backend/src/api/admin/flash-sales/[campaign_id]/config/route.ts"
refund_case "closure: lib/ops-alert" true apps/backend/src/lib/ops-alert.ts
refund_case "closure: storefront util place-order-outcome" true apps/storefront/src/lib/util/place-order-outcome.ts
refund_case "closure: storefront lib/constants.tsx" true apps/storefront/src/lib/constants.tsx
refund_case "closure: storefront lib/data/cart-inventory" true apps/storefront/src/lib/data/cart-inventory.ts
refund_case "closure: storefront modules/common" true apps/storefront/src/modules/common/components/cart-totals/index.tsx
refund_case "ไม่นับ: lib/line-email-limits (นอก closure)" false apps/backend/src/lib/line-email-limits.ts
refund_case "ไม่นับ: storefront modules/products อื่น" false apps/storefront/src/modules/products/templates/index.tsx
refund_case "ไม่นับ: storefront modules/account" false apps/storefront/src/modules/account/templates/account-layout.tsx
refund_case "ไม่นับ: hook นอก workflows/hooks (workflow group-buy)" false apps/backend/src/workflows/group-buy/join.ts

# --- โหมด git range กับ rename (5 เคส): --no-renames ต้องนับทั้ง path เดิมและ path ใหม่ ---
repo=$(mktemp -d "${TMPDIR:-/tmp}/ops10-classify.XXXXXX")
trap 'rm -rf "$repo"' EXIT
g() { git -C "$repo" -c user.name=ops10 -c user.email=ops10@example.com -c commit.gpgsign=false "$@" >/dev/null; }
g init -q
mkdir -p "$repo/apps/backend/src" "$repo/apps/storefront/src" "$repo/docs/ops"
for f in apps/backend/src/a.ts apps/backend/src/b.ts apps/backend/src/c.ts docs/d.md apps/storefront/src/e.ts docs/ops/a.md; do
  printf 'line one of %s\nline two\nline three\n' "$(basename "$f")" > "$repo/$f"
done
g add -A
g commit -q -m base

rename_case() { # <ชื่อเคส> <ผลที่คาด> <จาก> <ไป>
  local base
  base=$(git -C "$repo" rev-parse HEAD)
  g checkout -q -b "case-$RANDOM$RANDOM" "$base"
  mkdir -p "$repo/$(dirname "$4")"
  g mv "$3" "$4"
  g commit -q -m "mv $3 $4"
  check "$1" "$2" "$(cd "$repo" && result "$classify" "$base...HEAD")"
  g checkout -q "$base"
}
rename_case "rename backend → docs/" true/true apps/backend/src/a.ts docs/a.ts
rename_case "rename backend → storefront" true/true apps/backend/src/b.ts apps/storefront/src/b.ts
rename_case "rename .ts → .md" true/true apps/backend/src/c.ts apps/backend/src/c.md
rename_case "rename docs → docs" false/false docs/d.md docs/archive/d.md
rename_case "rename storefront → storefront" true/false apps/storefront/src/e.ts apps/storefront/src/lib/e.ts
rename_case "rename docs/ops → docs/archive (OPS-22)" true/true docs/ops/a.md docs/archive/a.md

total=$((pass + fail))
echo "classify-changes: $pass/$total passed"
[ "$total" -eq 88 ] || { echo "FAIL - จำนวนเคสต้องเป็น 88 (ได้ $total)"; exit 1; }
[ "$fail" -eq 0 ]
