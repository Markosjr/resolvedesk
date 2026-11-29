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
npm run typecheck
npm test
npm run build
npm run openapi:check
```

Para usar Prisma fora do Compose, configure `DATABASE_URL` para PostgreSQL exclusivo. Testes de integração usam Compose e dados sintéticos. Não execute `docker compose down -v` se quiser preservar os dados. O seed explícito está em `apps/backend/prisma/seed.mjs` e não roda automaticamente. Em um banco Compose recém-criado: `docker compose exec backend node prisma/seed.mjs`. Ele se recusa a inserir dados quando já existem chamados.

## Arquitetura e limites

[Contexto C4](docs/architecture/c4-context.md), [containers C4](docs/architecture/c4-container.md), [modelo de domínio](docs/architecture/domain-model.md), [ADRs](docs/adr), [qualidade](docs/quality), [operação](docs/operations/runbook.md) e [rastreabilidade](docs/evidence/traceability.md). Redis é auxiliar; Pub/Sub pode perder eventos. O ambiente local é uma demonstração sem autenticação de usuário. Publicação exige HTTPS e proteção de acesso, além de recursos externos autorizados.
