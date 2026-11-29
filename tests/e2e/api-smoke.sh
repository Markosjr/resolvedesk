#!/usr/bin/env bash
set -euo pipefail
base=${BASE_URL:-http://127.0.0.1:3488}
curl -fsS "$base/" > /dev/null
curl -fsS "$base/api/v1/dashboard/resumo" | grep -q 'total'
code=$(curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d '{}' "$base/api/v1/chamados")
test "$code" = 400
code=$(curl -s -o /dev/null -w '%{http_code}' "$base/metrics")
test "$code" = 403
