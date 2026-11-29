# Matriz de rastreabilidade

Evidências locais de 29/11/2026. ID local não representa Jira. Ver [relatório de implementação](implementation-report.md) para comandos, ambiente e limites.

| Critério | Requisito | Código/documento | Verificação local | Estado e pendência |
|---|---|---|---|---|
| ARQ01 | Arquitetura | `docs/architecture/c4-context.md`, `c4-container.md`, `docs/adr/`, `docs/quality/quality-scenarios.md` | revisão de arquivos | Documentado; diagrama Mermaid não validado em renderizador externo |
| ARQ02 | DDD | `apps/backend/src/domain.ts`, `app.ts`, `docs/architecture/context-map.md`, `domain-model.md` | unitário Status/Prioridade e integração histórico | Implementado; fronteiras lógicas no monólito |
| ARQ03 | API/dados | `apps/backend/prisma/`, `docs/openapi.json`, ADR 002 | migrations no Compose e `openapi:check` | Validado localmente |
| ARQ04 | Resiliência/observabilidade | `apps/backend/src/infra.ts`, `metrics.ts`, `docs/quality/` | Redis parado/reiniciado, health degraded, API 200 | Parcial: SLO de 10 min não medido |
| ARQ05 | Entrega contínua | `.github/workflows/ci.yml`, `docs/operations/` | `docker compose` e comandos CI locais | Pipeline GitHub e deploy público não executados |
| BE01 | Cache Redis | `apps/backend/src/app.ts`, `infra.ts` | MISS, TTL, DEL, resumo atualizado, fallback | Validado em Redis real local |
| BE02 | Pub/Sub | `apps/backend/src/infra.ts` | publish/consume, notificação, dedup, recuperação | Validado localmente; perda em desconexão é limite conhecido |
| BE03 | Compose/Nginx | `docker-compose.yml`, `nginx/`, Dockerfiles | cinco serviços saudáveis; proxy 3488 e projeto de teste 3489 | Validado localmente |
| BE04 | API/boas práticas | DTOs, controllers, domínio e logs em `apps/backend/src` | 400/404/409, histórico e teste UI | Validado localmente com limites documentados |
| TF01 | Jira | `docs/management/cynefin.md` | nenhum acesso Jira | Pendente: projeto/issues reais |
| TF02 | Cynefin | `docs/management/cynefin.md` | análise documentada | Documentado, sem gestão externa |
| TF03 | Planejamento | `docs/management/releases.md` | backlog com IDs locais | Parcial: Jira, tags/releases e deploy não concluídos |
| RF01 | Criar | `app.ts`, `dto.ts`, `main.tsx` | POST 201, inválido 400, UI mobile | Validado localmente |
| RF02 | Listar/pesquisar | `app.ts`, `main.tsx` | busca/filtros/paginação API e UI | Validado localmente |
| RF03 | Detalhe/atualizar | `app.ts`, `main.tsx` | GET/PATCH, 404/409, responsável null, concorrência otimista no código | Validado fluxo; corrida concorrente não medida separadamente |
| RF04 | Kanban | `main.tsx` | quadro responsivo, carregamento paginado completo | Implementado; inspeção visual desktop/mobile |
| RF05 | Dashboard | `app.ts`, `infra.ts`, `main.tsx` | TTL/DEL e fallback | Validado localmente |
| RF06 | Notificações | `infra.ts`, `app.ts`, `main.tsx` | Pub/Sub persistente, polling UI | Validado localmente, sem garantia de entrega |
| RF07 | Histórico | `app.ts`, `main.tsx` | criação, alterações, mesmo status sem duplicação | Validado localmente |
