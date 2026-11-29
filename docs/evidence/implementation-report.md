# Relatório de implementação local

Data: 29/11/2026. Branch: `feat/implementacao-local`. Ambiente: Linux, Node 24.21.0, npm 11.19.0, Docker 29 e Compose 2.40. Projeto local `resolvedesk` em cinco serviços. Somente Nginx publica `127.0.0.1:3488`. PostgreSQL e Redis são exclusivos deste Compose, sem usar portas 5432/6379 do host.

## Resultado observado

- Atendimento e Notificações foram separados em módulos NestJS e usam infraestrutura compartilhada. O rebuild, lint, tipos, 4 testes unitários, OpenAPI e integração pelo proxy passaram novamente após essa separação.
- Backend NestJS, frontend React/Vite, Prisma/PostgreSQL, Redis cache/Pub/Sub e proxy Nginx implementados. Migração aplicada no startup do backend local; os cinco serviços ficaram saudáveis.
- Fluxos RF01-07 exercitados em integração via proxy. Chamados, filtros, status, prioridade, responsável removível, histórico, dashboard e notificações funcionaram com dados sintéticos.
- Cache: TTL positivo, invalidação após criação, resumo atualizado. Redis parado: dashboard respondeu 200 com fallback e readiness retornou `redis: degraded`; criação respondeu 201 e consulta 200. Após retorno e readiness `ok`, nova publicação foi persistida em notificação. Uma publicação feita antes do restabelecimento não foi persistida, coerente com Pub/Sub efêmero.
- Deduplicação: dois `PUBLISH` com o mesmo `eventId` elevaram o total de notificações de 6 para 7, apenas um registro.
- Swagger respondeu 200 pelo proxy; `/metrics` respondeu 403 externamente e 200 internamente; `/health/live` e `/health/ready` responderam 200 internamente.
- UI: criação e alteração de chamado via navegador Chrome no viewport mobile de 390 x 844, com histórico atualizado. Layout desktop de 1440 x 900 e mobile inspecionados, sem overflow horizontal no mobile (`scrollWidth=390`). Console sem mensagens. Capturas reais: [desktop](desktop.png) e [mobile](mobile.png).
- Um segundo projeto Compose `resolvedesk-ci`, com volume e rede próprios e proxy em `127.0.0.1:3489`, foi criado do zero. Todos os cinco serviços ficaram saudáveis; a suíte de integração passou pelo proxy de teste. Os contêineres de teste foram encerrados com `docker compose down`, preservando apenas o volume sintético exclusivo.
- Teste curto de dashboard cache aquecido, 100 requisições sequenciais via loopback: p95 3,30 ms, mediana 2,36 ms, zero falhas 5xx/rede, duração total 0,27 s. Esta amostra não comprova o SLO de 10 min nem disponibilidade em produção.

## Comandos e verificações

| Comando | Resultado |
|---|---|
| `npm run lint` | passou |
| `npm run typecheck` | passou |
| `npm test` | 4 testes unitários passaram |
| `npm run build` | backend e frontend passaram |
| `npm run openapi:generate && npm run openapi:check` | passou, sem drift |
| `docker compose up -d --build --wait` | cinco serviços saudáveis |
| `docker compose -p resolvedesk-ci -f docker-compose.yml -f tests/e2e/compose.yml up -d --build --wait` | cinco serviços isolados saudáveis; integração em 3489 passou |
| `python3 tests/e2e/integration.py` | passou após correção, incluindo 400/404/409, transições e histórico |
| `python3 tests/performance/dashboard.py` | resultado curto descrito acima |
| `docker compose exec -T backend node prisma/seed.mjs` | recusou novo seed porque já havia chamados, sem reset |
| `npm audit --omit=dev --json` | quatro alertas altos em Prisma CLI e dependências transitivas, sem correção compatível na major 6 indicada pelo audit |

## Falhas encontradas e correções

- Schema Prisma inicial tinha cabeçalho inválido. Corrigido antes da migration e do primeiro Compose saudável.
- A primeira versão do teste lint incluía o diretório Prisma sem arquivos TS; ajustado para `src`.
- Na bateria final, PATCH com o mesmo status criou histórico indevido para `responsavel: undefined`. Reproduzido via proxy, corrigido para ignorar `undefined` e manter `null` como remoção. O teste de integração agora confirma que não cria histórico redundante.
- Uma criação imediatamente após reiniciar Redis não produziu notificação enquanto o cliente ainda reconectava. Após readiness `ok`, publicação e consumo voltaram. A perda anterior não é recuperável pelo Pub/Sub.
- Um teste de deduplicação encontrou HTTP 502 durante recriação deliberada do backend no rebuild. Reexecutado após health saudável e passou.

## Commits locais

- `5dc8cb4` Fundação de workspaces, banco e Compose.
- `86bf9cb` Chamados, histórico e interface.
- `d8ca158` Cache, eventos, métricas e testes.
- `58eb0af` Correção de histórico redundante.
- `37a666f` Documentação, CI e evidências locais.
- `806c8f5` Módulos Nest de Atendimento e Notificações.
- `c432d3b` Validação final dos módulos no relatório.
- `08f94bd` Ajuste do CI e evidência de endpoints.

O commit que contém a versão atual deste relatório é `HEAD`; a lista completa pode ser conferida com `git log --oneline`.

## Pendências e limites

- TF01 Jira real, tags/releases, execução do GitHub Actions, deploy público, HTTPS e rollback em host externo dependem de recursos autorizados e não foram concluídos. A URL acima é apenas local.
- Janela de SLO de 10 min e latência p95 da notificação não foram medidas. O teste de carga curto é somente indicativo local.
- O audit de produção aponta quatro alertas altos relacionados ao Prisma 6 CLI/dependências. A migração para Prisma 7 estável requer adapter PostgreSQL e validação própria antes de publicação.
- O workflow CI foi preparado, mas nenhuma execução remota foi observada. O deploy externo não está configurado.
