# ResolveDesk

Central acadêmica de chamados internos com listagem, Kanban, histórico, dashboard e notificações.
Monólito modular NestJS e React, com PostgreSQL, Redis e Nginx.
Utiliza dados fictícios e não possui autenticação de usuários.

## Executar localmente

Requisitos: Docker e Docker Compose.

```bash
cp .env.example .env
```

Defina uma senha local exclusiva em `POSTGRES_PASSWORD` antes de iniciar:

```bash
docker compose up -d --build
docker compose ps
```

- Interface: http://127.0.0.1:3488
- Swagger: http://127.0.0.1:3488/api/docs
- API: http://127.0.0.1:3488/api/v1/dashboard/resumo

Somente Nginx publica porta no host, vinculada ao loopback.
O backend aplica as migrations na inicialização; o seed é opcional.
Consulte o [runbook](docs/operations/runbook.md) para dados de exemplo, preservação de volumes e operação.

## Desenvolvimento e testes

Com Node.js 24 e npm:

```bash
npm ci
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run openapi:check
npm audit
```

Para executar Prisma fora do Compose, configure `DATABASE_URL` para um PostgreSQL exclusivo, com credenciais coerentes com o banco.

A integração completa utiliza PostgreSQL e Redis exclusivos do projeto Compose `resolvedesk-ci`, com proxy em `127.0.0.1:3489`:

```bash
bash tests/e2e/run-ci.sh
```

O comando inclui seis testes de navegador desktop/mobile.
É necessário Google Chrome em `/usr/bin/google-chrome` ou uma instalação compatível indicada por `PLAYWRIGHT_CHROME_PATH`.
O sandbox do Chromium deve permanecer habilitado.
Para repetir apenas o navegador com o ambiente de testes ativo, execute `npm run test:browser`.
O [runbook](docs/operations/runbook.md) descreve como encerrar esse ambiente sem apagar seus dados.

## Documentação

- [Requisitos e rubrica acadêmica](docs/ResolveDesk_PRD.md)
- Arquitetura: [contexto C4](docs/architecture/c4-context.md), [containers C4](docs/architecture/c4-container.md), [Context Map](docs/architecture/context-map.md) e [modelo de domínio](docs/architecture/domain-model.md)
- [Decisões arquiteturais](docs/adr/), [qualidade](docs/quality/) e [operação](docs/operations/runbook.md)
- [Rastreabilidade acadêmica](docs/evidence/traceability.md) e [relatório de validação local](docs/evidence/implementation-report.md)
- [Planejamento e releases](docs/management/releases.md)

## Estado e limitações

RF01 a RF07 possuem implementação e validação local registradas no relatório.
Redis é auxiliar; Pub/Sub pode perder eventos e não oferece entrega garantida.
A demonstração deve permanecer em loopback; publicação exige HTTPS e proteção de acesso, conforme o [plano de implantação](docs/operations/deployment.md).

Repositório: https://github.com/Markosjr/resolvedesk.
Jira real, execução remota do CI, tags/releases, deploy público e exercício completo de rollback/backup permanecem sem comprovação na documentação de entrega.
Os responsáveis devem fornecer os nomes dos integrantes e os links exigidos pelo formulário acadêmico.
