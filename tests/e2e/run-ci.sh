#!/usr/bin/env bash
set -euo pipefail
export POSTGRES_PASSWORD=${POSTGRES_PASSWORD:-ci_synthetic_only}
export BASE_URL=http://127.0.0.1:3489
compose=(docker compose -p resolvedesk-ci -f docker-compose.yml -f tests/e2e/compose.yml)
"${compose[@]}" up -d --build --wait
python3 tests/e2e/integration.py
python3 tests/e2e/concurrency-events.py
python3 tests/e2e/redis-recovery.py
npm run test:browser
