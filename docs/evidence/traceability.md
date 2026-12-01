# Matriz de rastreabilidade local

Data: 29/11/2026.
Fonte de requisitos: [ResolveDesk_PRD.md](../ResolveDesk_PRD.md), com os requisitos e critérios acadêmicos preservados.
As validações foram registradas originalmente na branch `feat/implementacao-local`; o repositório atual está na branch `main`.
O histórico desta matriz pode ser consultado com `git log -- docs/evidence/traceability.md`.
Resultados e comandos em [implementation-report.md](implementation-report.md).
IDs de gestão locais não representam issues Jira.

| Critério | Pontos | Implementação / documento | Teste / evidência | Estado e limite |
|---|---:|---|---|---|
| ARQ01 | 0,5 | `docs/architecture/`, `docs/adr/`, `docs/quality/quality-scenarios.md` | [Contexto renderizado](c4-context.svg), [Containers renderizado](c4-container.svg), cenários mensuráveis | Documentado e renderizado localmente |
| ARQ02 | 1,0 | `apps/backend/src/domain.ts`, `events.ts`, `atendimento/`, `notificacoes/`; Context Map e modelo de domínio | 45 testes unitários incluindo transições, agregado e serviços; concorrência real | Implementado e validado localmente |
| ARQ03 | 0,5 | `apps/backend/prisma/`, `prisma.config.ts`, `docs/openapi.json`, ADR 002 | Migration real, Swagger, `openapi:check`, integração REST | Validado localmente |
| ARQ04 | 0,5 | `infrastructure/`, `infra.ts`, consumidor, métricas e `docs/quality/` | Breaker/retry unitários, Redis parado/recuperado; [janela de 10 min](dashboard-10min.json), [latência de notificação](notification-latency.json) | Medido localmente; não comprova operação em produção |
| ARQ05 | 0,5 | `.github/workflows/ci.yml`, `docs/operations/` | Comandos locais passaram | Parcial: execução remota, deploy e exercício de rollback pendentes |
| BE01 | 1,0 | `atendimento/service.ts`, `infra.ts` | Integração HIT/MISS/TTL/DEL/fallback, cache corrompido unitário | Validado com Redis real |
| BE02 | 0,5 | `events.ts`, `notificacoes/consumer.ts` e repositório | Eventos persistidos e visíveis na UI, deduplicação por eventId, logs correlacionados | Validado localmente; Pub/Sub não é durável |
| BE03 | 1,0 | Compose, Dockerfiles e `nginx/` | Cinco serviços saudáveis, proxy 3488 e ambiente de teste 3489, imagens por digest | Validado localmente; somente Nginx publica porta |
| BE04 | 0,5 | DTOs, domínio, controllers, logs, métricas e repositórios | 400/404/409, histórico transacional, conflito concorrente, CI local e auditoria sem alertas | Validado localmente |
| TF01 | 1,0 | `docs/management/` contém apenas planejamento local | Nenhuma evidência Jira real | Pendente de acesso e execução real no Jira |
| TF02 | 1,0 | `docs/management/cynefin.md` | Justificativa Complicado, Kanban e feedback incremental | Documentado; sem fabricação de histórico |
| TF03 | 1,0 | `docs/management/releases.md`, commits incrementais reais | Backlog e dependências locais | Parcial: Jira e tags/releases aprovadas pendentes |

## Requisitos funcionais

| Requisito | Implementação | Verificação |
|---|---|---|
| RF01 Criar | Agregado Chamado, DTO, caso de uso e formulário | POST 201, servidor gera ID/data/status, inválidos 400, Playwright desktop/mobile |
| RF02 Listar/pesquisar | Repositório de Atendimento e interface | Busca, filtros e paginação pela API; busca e filtros no navegador |
| RF03 Consultar/atualizar | Serviço/repositório transacional e detalhe | 404/409, atribuição, remoção com null, versionamento e corrida concorrente |
| RF04 Kanban | Interface em `apps/frontend/src/main.tsx` | Quatro colunas, seletor de status, quadro atualizado no Playwright desktop/mobile |
| RF05 Dashboard | Módulo de leitura de Atendimento e adaptador Redis | HIT/MISS/TTL/DEL, fallback, resumo atualizado e p95 medido |
| RF06 Notificações | Consumidor/repositório Notificações e UI | Persistência, deduplicação, polling, paginação testada nos dois tamanhos |
| RF07 Histórico | Agregado Histórico e transação de atualização | Valores anteriores/novos, datas, sem redundância e sem entrada órfã no conflito |

## Definition of Done

Código e evidências locais foram produzidos, mas o projeto não deve ser apresentado como entrega acadêmica integralmente concluída enquanto faltarem Jira real, execução remota do pipeline, publicação protegida, rollback comprovado e os dados dos integrantes exigidos pelo formulário.
