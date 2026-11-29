# ResolveDesk

Central acadêmica de chamados internos, com dados fictícios. Monólito NestJS + React, PostgreSQL, Redis e Nginx. A demonstração local não tem autenticação; mantenha o proxy somente em loopback.

## Executar

```bash
cp .env.example .env
# substitua POSTGRES_PASSWORD por valor local exclusivo e mantenha DATABASE_URL coerente se executar fora do Compose
docker compose up -d --build
docker compose ps
curl http://127.0.0.1:3488/api/v1/dashboard/resumo
```

UI: http://127.0.0.1:3488. Swagger: http://127.0.0.1:3488/api/docs. A inicialização do backend executa `prisma migrate deploy`. Somente Nginx publica porta no host. O volume `resolvedesk_pgdata` é exclusivo e preservado por `docker compose down`.

## Desenvolvimento e testes

```bash
npm ci
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run openapi:check
npm run format:check
npm audit
```

Integração completa, com PostgreSQL e Redis exclusivos e proxy em `127.0.0.1:3489`:

```bash
bash tests/e2e/run-ci.sh
# depois dos testes, sem remover o volume sintético:
POSTGRES_PASSWORD=ci_synthetic_only docker compose -p resolvedesk-ci -f docker-compose.yml -f tests/e2e/compose.yml down
```

O teste de navegador requer Google Chrome oficial em `/usr/bin/google-chrome` ou `PLAYWRIGHT_CHROME_PATH` apontando para instalação compatível. A configuração mantém `chromiumSandbox: true`; não desative o sandbox para contornar falhas do ambiente. Os seis testes executam fluxos desktop/mobile, validação, teclado e paginação de notificações.

A medição opcional de dez minutos, enquanto o ambiente de teste estiver ativo:

```bash
BASE_URL=http://127.0.0.1:3489 python3 tests/performance/dashboard.py --duration 600 --rate 5 --output docs/evidence/dashboard-10min.json
```

Para usar Prisma fora do Compose, configure `DATABASE_URL` para PostgreSQL exclusivo. Testes de integração e navegador usam exclusivamente o Compose `resolvedesk-ci` em `127.0.0.1:3489`. Execute `tests/e2e/run-ci.sh` para subir e verificar o ambiente de teste; ele preserva os volumes sintéticos. Depois, `npm run test:browser` executa Playwright com Google Chrome instalado em `/usr/bin/google-chrome` (ajustável por `PLAYWRIGHT_CHROME_PATH`). Não execute `docker compose down -v` se quiser preservar os dados. O seed explícito está em `apps/backend/prisma/seed.mjs` e não roda automaticamente. Em um banco Compose recém-criado: `docker compose exec backend ../../node_modules/.bin/prisma db seed`. Ele se recusa a inserir dados quando já existem chamados.

## Arquitetura e limites

[Contexto C4](docs/architecture/c4-context.md), [containers C4](docs/architecture/c4-container.md), [modelo de domínio](docs/architecture/domain-model.md), [ADRs](docs/adr), [qualidade](docs/quality), [operação](docs/operations/runbook.md) e [rastreabilidade](docs/evidence/traceability.md). Redis é auxiliar; Pub/Sub pode perder eventos. O ambiente local é uma demonstração sem autenticação de usuário. Publicação exige HTTPS e proteção de acesso, além de recursos externos autorizados.

## Estado da entrega

RF01 a RF07 implementados e validados localmente. A rodada final passou com 45 testes unitários, seis testes de navegador sem ignorados, integração real e auditoria sem vulnerabilidades conhecidas. A janela local de 10 minutos teve 2.999 respostas HTTP 200 e p95 do dashboard de 4,225 ms.

[Relatório e evidências](docs/evidence/implementation-report.md). Jira real, execução remota do CI, tags/releases, deploy público e exercício completo de rollback/backup continuam pendentes. Não há repositório remoto ou URL pública configurados, e os nomes dos integrantes devem ser preenchidos pelos responsáveis na entrega acadêmica.
