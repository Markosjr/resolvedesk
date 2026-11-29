# Relatório de implementação local

Data: 29/11/2026. Branch: `feat/implementacao-local`.
Cópia de implementação: `/home/marcosjunior/Projetos/.resolvedesk-implementacao`.
Demonstração local: http://127.0.0.1:3488.
Testes: projeto Compose `resolvedesk-ci`, proxy em http://127.0.0.1:3489, rede e volume próprios.
A branch `main` e o PRD original foram preservados, sem merge ou publicação.

## Entrega

- RF01 a RF07: criar, pesquisar, filtrar e paginar chamados; detalhe, atualização transacional, histórico, Kanban com alteração de status, dashboard cacheado e notificações paginadas.
- Atendimento e Notificações separados em módulos NestJS, domínio puro, agregados, contratos de eventos, repositórios específicos e persistência Prisma/PostgreSQL.
- Controle de versão otimista: conflito concorrente retorna 409 e não deixa histórico órfão.
- Cache Redis com TTL de 60 segundos, invalidação após commit, timeout, circuit breaker e fallback PostgreSQL.
- Redis Pub/Sub com conexão de assinatura dedicada, envelope validado, correlação, deduplicação e recuperação de assinatura.
- Retry limitado a leituras idempotentes transitórias, timeouts de conexão/consulta/transação, métricas e logs.
- Interface responsiva, criação com foco e navegação de teclado, preservação de rascunho, confirmação do cancelamento terminal, paginação e estados de falha.
- Cinco serviços Compose saudáveis; somente Nginx publica porta, vinculada ao loopback.
- Prisma CLI, Client e adapter PostgreSQL em 7.10.1 estável; imagens base fixadas por digest.

## Validações finais efetivamente executadas

| Verificação | Resultado |
|---|---|
| `npm ci` | Instalação reproduzível concluída com o lockfile final |
| `npm run lint` | Passou |
| `npm run format:check` | Passou |
| `npm run typecheck` | Passou |
| `npm test` | 45 testes, quatro suítes, zero falhas e zero ignorados |
| `npm run build` | Backend e frontend passaram |
| `npm run openapi:check` | OpenAPI da aplicação consistente com `docs/openapi.json` |
| `bash tests/e2e/run-ci.sh` | Compose-ci, API, concorrência, eventos, recuperação Redis e navegador passaram |
| `npm run test:browser` com `chromiumSandbox: true` | 6 testes desktop/mobile passaram, zero ignorados e zero retries |
| `npm audit --json` | Zero vulnerabilidades conhecidas na consulta final |
| `npm audit --omit=dev --json` | Zero vulnerabilidades conhecidas na consulta final |
| `docker compose up -d --build --wait` | Demonstração atualizada, cinco serviços saudáveis e dados preservados |
| Renderização C4 com Mermaid 11.12.0 | Contexto e Containers renderizados em SVG |

Evidências: [log de integração](integration-results.log), [log de navegador](browser-results.log), [auditoria completa](npm-audit.json), [auditoria runtime](npm-audit-runtime.json), [C4 Contexto](c4-context.svg), [C4 Containers](c4-container.svg), [desktop final](final-desktop.png) e [mobile final](final-mobile.png).
As capturas finais são da demonstração atualizada em 3488, com largura de rolagem igual ao viewport: 1440 px no desktop e 390 px no mobile.

## Desempenho local medido

Comando: `BASE_URL=http://127.0.0.1:3489 python3 tests/performance/dashboard.py --duration 600 --rate 5 --output docs/evidence/dashboard-10min.json`.

- Janela real de 600 segundos, cache previamente aquecido, carga sequencial controlada de até cinco requisições por segundo.
- 2.999 respostas HTTP 200, zero falhas, proporção válida de 100%.
- Dashboard: p95 de 4,225 ms e mediana de 3,689 ms, abaixo da meta local de 300 ms.
- Notificações: 56 eventos com recebimento e persistência correlacionados nos logs do backend de teste; p95 de 6 ms e máximo de 12 ms, abaixo da meta de dois segundos.
- Ambiente: Linux 6.17, Node 24.21.0 no host, Docker 29.1.3, Compose 2.40.3; imagens e dependências fixadas no repositório.

Resultados em [dashboard-10min.json](dashboard-10min.json) e [notification-latency.json](notification-latency.json).
Essas amostras não comprovam disponibilidade mensal, capacidade sob concorrência elevada ou entrega garantida de eventos.

## Falhas encontradas e resolução

- O primeiro scaffold tinha schema Prisma inválido e histórico redundante quando responsável era omitido. Ambos foram corrigidos e possuem validação de regressão.
- A consolidação foi interrompida pelo limite de uso do agente; as alterações foram preservadas e a validação final foi retomada sem perda de trabalho.
- Prisma 6 e, inicialmente, Prisma 7 apresentaram alertas transitivos. A correção final mantém Prisma 7.10.1, atualiza `effect` da cadeia de configuração para 3.22.5 por override limitado e validado, atualiza `typescript-eslint` e alinha Jest/ts-jest à major 29. O lockfile foi regenerado pelo npm, deduplicado e confirmado com `npm ci`, migrations, build e testes reais.
- A primeira suíte de navegador tinha seletor ambíguo e um caso ignorado em mobile. O seletor foi corrigido e os seis casos agora executam nos dois tamanhos, sem ignorados.
- Testes de falha Redis são restritos ao Compose-ci e restauram o serviço em `finally`. Pub/Sub pode perder mensagens durante a indisponibilidade; isso não é mascarado como entrega garantida.

## Pendências externas e de entrega acadêmica

- Jira real: projeto, issues, responsáveis e transições de progresso não foram criados. Documentos e IDs locais não substituem essas evidências.
- GitHub Actions: workflow preparado e comandos executados localmente; nenhuma execução remota comprovada.
- Deploy público protegido por HTTPS, acesso do avaliador e rollback no host de publicação dependem de destino e autorização.
- Tags e releases acadêmicas ainda precisam ser criadas nos marcos aprovados; não foram fabricadas retrospectivamente.
- Backup/restauração e rollback estão descritos no runbook, mas o exercício operacional completo ainda não está comprovado.
- Nenhuma conta, serviço pago, remoto ou publicação foi criada. Nenhum serviço de outro projeto foi alterado.
