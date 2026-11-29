# ResolveDesk — PRD e plano de implementação

**Versão:** 1.0 | **Estado:** proposta aprovada quanto ao conceito; detalhes técnicos a validar durante a implementação.

## 1. Objetivo

Construir uma central web de chamados internos, com escopo funcional reduzido e cobertura demonstrável dos critérios de Arquitetura de Software, Back-end Avançado e Tech Forge. O alvo é cobrir os 9 pontos previstos na rubrica, sem presumir a nota final. O repositório GitHub e o site publicado são entregáveis distintos.

## 2. Escopo funcional

O sistema é uma demonstração acadêmica de uma única organização, com dados fictícios. Solicitante e responsável são campos de texto; não representam identidades autenticadas. O MVP não inclui cadastro de usuários, login de usuários finais, permissões por perfil, anexos, e-mail, SLA por chamado, multiempresa ou integrações externas. Para publicação, restringir o acesso de escrita ou proteger a demonstração inteira (por exemplo, autenticação simples no proxy, via HTTPS, com credencial fornecida ao avaliador por canal separado); confirmar que o avaliador consegue acessar o link. Não expor dados reais, credenciais ou endpoints operacionais na internet.

| ID | Requisito funcional | Critério de aceite |
|---|---|---|
| RF01 | Criar chamado | Título, descrição, solicitante, categoria e prioridade obrigatórios; status inicial Aberto; ID e data gerados pelo servidor. Dados inválidos retornam 400. |
| RF02 | Listar e pesquisar | Listagem paginada com pesquisa por título e filtros por status e prioridade; estado vazio e erros tratados na interface. |
| RF03 | Consultar e atualizar | Consultar detalhes por ID; alterar responsável, prioridade e status; ID inexistente retorna 404; atualização registra histórico na mesma transação. |
| RF04 | Visualizar Kanban | Quatro colunas por status; mudança por botão/seletor (arrastar é opcional); quadro atualizado após a alteração. |
| RF05 | Dashboard | Contagem total e por status, com consulta cacheada no Redis; alterações invalidam o cache. |
| RF06 | Notificações | Eventos de criação e alteração publicados via Redis Pub/Sub; assinante registra notificação persistida e interface permite consultar notificações. |
| RF07 | Histórico | Detalhes exibem alterações de status, prioridade e responsável, com valores anterior/novo e data. |

### Regras de negócio

- Status: ABERTO, EM_ANDAMENTO, RESOLVIDO, CANCELADO. Transições permitidas: Aberto → Em andamento ou Cancelado; Em andamento → Resolvido ou Cancelado; Resolvido → Aberto (reabertura); Cancelado é terminal. Alteração para o mesmo status não gera histórico redundante. Transição proibida retorna 409.
- Prioridade: BAIXA, MEDIA, ALTA. Categorias fixas: TI, INFRAESTRUTURA, ADMINISTRATIVO, OUTROS. Responsável opcional.
- Título até 120 caracteres, descrição até 2.000; solicitante e responsável até 120. Validar no servidor. Não implementar exclusão física de chamados.
- Notificação é informação auxiliar, não fonte de verdade. Chamados e histórico permanecem disponíveis se a mensageria falhar. A entrega de Pub/Sub não é durável; mensagens podem ser perdidas durante desconexões. Não alegar entrega garantida.
- Interface em português, responsiva, com dashboard, listagem, Kanban, detalhe/criação e notificações. Formulário de criação pode ser modal. Atualização de notificações por consulta periódica simples, sem WebSocket obrigatório.

## 3. Arquitetura e tecnologia

Monólito modular com React/Vite, TypeScript, Tailwind (shadcn/ui opcional), NestJS, PostgreSQL/Prisma, Redis, Nginx e Docker Compose. Jest e testes de integração/E2E; Swagger/OpenAPI; Mermaid para diagramas; GitHub Actions para CI/CD; Jira para gestão real. Fixar versões estáveis e compatíveis no lockfile e imagens, verificadas antes de implementar; não se exige a versão mais recente.

Cinco serviços: frontend (serve o build estático), backend (API e assinante), postgres, redis e nginx (proxy de entrada). Somente Nginx expõe porta do host no ambiente publicado. PostgreSQL e Redis usam rede interna; PostgreSQL tem volume persistente. Health checks e configuração por variáveis de ambiente. Não adicionar microsserviços, Kubernetes, Kafka ou RabbitMQ.

```mermaid
flowchart LR
  U[Usuário] --> N[Nginx]
  N --> F[Frontend React]
  N --> A[API NestJS + assinante]
  A --> P[(PostgreSQL)]
  A --> R[(Redis: cache e Pub/Sub)]
  R -. eventos .-> A
```

O diagrama acima é apenas um esboço; criar os diagramas C4 formais de Contexto e Containers, com limites do sistema, responsabilidades, relações, protocolos e dependências. O assinante reside no mesmo processo do backend, com conexão Redis dedicada à assinatura, separada das operações de cache/publicação.

### DDD

- **Atendimento (subdomínio principal):** aggregate root Chamado, entidade Histórico, Value Objects Prioridade e Status (validação e regras de transição explícitas), serviço de aplicação e repositório. Manter invariantes no domínio, não somente nos controllers ou DTOs.
- **Notificações (subdomínio de apoio):** aggregate root Notificação, com tipo e referência ao chamado; consome eventos de Atendimento sem importar diretamente suas entidades de domínio. Persistir eventId único para evitar duplicidade de registro.
- **Dashboard:** módulo de leitura pertencente à aplicação de Atendimento, não um bounded context artificial. Cache é preocupação de infraestrutura.
- Context Map: Atendimento (upstream, publica contrato de eventos) → Notificações (downstream, consome o contrato). Documentar fronteiras, responsabilidades, linguagem ubíqua e modelo de agregados. Banco físico compartilhado, com propriedade lógica de tabelas por contexto.

### Modelo mínimo de dados

| Tabela | Campos principais |
|---|---|
| chamados | id, titulo, descricao, solicitante, categoria, prioridade, status, responsavel, createdAt, updatedAt |
| historico_chamados | id, chamadoId, campo, valorAnterior, valorNovo, createdAt |
| notificacoes | id, eventId (unique), chamadoId, tipo, mensagem, createdAt |

Adicionar índices para consultas frequentes, especialmente status e data. Usar migrations versionadas e seed fictício reproduzível.

### API REST (prefixo /api/v1)

| Método e rota | Finalidade |
|---|---|
| POST /chamados | Criar chamado |
| GET /chamados | Listar com filtros e paginação |
| GET /chamados/:id | Consultar detalhes |
| PATCH /chamados/:id | Alterar status, prioridade ou responsável |
| GET /chamados/:id/historico | Consultar histórico |
| GET /dashboard/resumo | Resumo cacheado |
| GET /notificacoes | Listar notificações paginadas |

Endpoints operacionais adicionais: `/health/live`, `/health/ready`, `/metrics` (métricas acessíveis somente internamente). Swagger em `/api/docs`, sujeito à mesma proteção de acesso da demonstração. Gerar e versionar `docs/openapi.yaml` ou JSON equivalente a partir da aplicação e validar a consistência no pipeline.

## 4. Redis, eventos e qualidade

### Cache-aside

Chave `dashboard:summary:v1`, TTL de 60 segundos. Leitura: GET Redis → HIT retorna dados; MISS consulta PostgreSQL → SET com TTL → resposta. Escrita: após commit no banco, invalidar chave com DEL; fazer o mesmo para criação e alteração que afete o resumo (invalidar em toda alteração é aceitável). Cache indisponível: ler direto do banco; registrar fallback e limitar o tempo gasto na dependência. Documentar que há eventual inconsistência em corridas de leitura e escrita ou falha de invalidação, limitada pelo TTL no caso normal, sem prometer consistência forte.

### Mensageria

Canal `resolvedesk:chamados`, com eventos `chamado.criado`, `chamado.atualizado` e `chamado.resolvido`. Envelope mínimo: eventId, type, schemaVersion, occurredAt, chamadoId, correlationId e dados estritamente necessários à notificação. Publicar após commit. Uma resolução publica `chamado.resolvido` em vez do evento genérico, evitando duas notificações para a mesma ação. Assinante valida o envelope, grava a notificação e registra logs de publicação, recebimento, sucesso/erro. Não adicionar outbox nem retries cegos sobre publicação; documentar a janela de perda entre commit e publicação. Pub/Sub não fornece fila persistente, replay ou confirmação de processamento.

### Resiliência e observabilidade

- Timeout inicial de operações Redis: 300 ms (valor ajustável após medição). Configurar timeouts do banco e HTTP de acordo com os limites adotados.
- Retry limitado (até duas tentativas adicionais, com backoff) somente para operações de leitura idempotentes e falhas transitórias, dentro do orçamento de tempo. Não repetir gravações de negócio automaticamente.
- Circuit breaker real no acesso ao cache Redis: abrir após cinco falhas consecutivas, esperar 15 s e testar recuperação (valores iniciais configuráveis). Fallback para PostgreSQL. A publicação também deve ter timeout e falha registrada, sem bloquear indefinidamente a resposta.
- Logs estruturados com timestamp, nível, requestId/correlationId, rota, duração, status, cache hit/miss/invalidation/fallback e eventos publicados/consumidos. Não registrar descrições completas, senhas ou credenciais.
- Métricas: total de requisições, duração, taxa de erros 5xx, hits/misses/fallbacks, eventos publicados/consumidos e falhas. Health readiness requer banco; Redis indisponível é sinalizado como degradado (não impede atendimento se o fallback funciona).

| SLI | SLO proposto (meta, não resultado medido) | Validação |
|---|---|---|
| Latência p95 do dashboard | ≤ 300 ms com cache aquecido | Carga local controlada, ambiente documentado |
| Proporção de respostas válidas não-5xx | ≥ 99% em janela de teste de 10 min | Script de carga com entradas válidas; registrar amostra |
| Latência p95 de gravação de notificação após evento recebido | ≤ 2 s com Redis e banco saudáveis | Correlacionar timestamps e IDs |

Quality Scenarios devem descrever fonte, estímulo, ambiente, artefato, resposta e medida: desempenho, falha Redis e recuperação de serviço/deploy. Registrar os resultados reais, inclusive metas não atingidas. Um teste local curto não comprova disponibilidade mensal em produção.

## 5. Matriz de rastreabilidade da rubrica

Cada linha corresponde a um critério da imagem fornecida. Os caminhos são entregáveis planejados, ainda não existentes no repositório. Status inicial de todas as linhas: **A fazer**.

| ID | Disciplina / critério | Pontos | Entregável e caminho proposto | Evidência de aceite |
|---|---|---:|---|---|
| ARQ01 | Arquitetura — documentação arquitetural | 0,5 | `docs/architecture/c4-context.md`, `c4-container.md`, `docs/adr/`, `docs/quality/quality-scenarios.md` | Diagramas renderizados, ADR monólito vs. alternativas e cenários mensuráveis de desempenho/disponibilidade. |
| ARQ02 | Arquitetura — estilos arquiteturais e DDD | 1,0 | `docs/architecture/context-map.md`, `domain-model.md`, módulos de domínio | Context Map com domínios/subdomínios, fronteiras de bounded contexts, entidades, VOs, aggregates e testes de invariantes de Atendimento. |
| ARQ03 | Arquitetura — integração, APIs e dados | 0,5 | `docs/openapi.yaml`, `docs/adr/002-postgresql.md` | Swagger acessível, rotas testadas, decisão do banco com alternativas e trade-offs. |
| ARQ04 | Arquitetura — atributos de qualidade, resiliência e observabilidade | 0,5 | `docs/quality/slos-slis.md`, `resilience.md`, `observability.md` e código | SLOs/SLIs, retry/timeout/circuit breaker demonstrados em teste, métricas e logs observáveis. |
| ARQ05 | Arquitetura — entrega contínua | 0,5 | `.github/workflows/ci-cd.yml`, `docs/operations/deployment.md`, `runbook.md` | Execução real do pipeline build/test/deploy, estratégia simples e rollback testado, runbook de incidentes. |
| BE01 | Back-end — cache distribuído Redis | 1,0 | Módulo cache, dashboard e invalidação | MISS, HIT, TTL verificável, DEL após update e novo MISS com dados atualizados; teste de integração com Redis real. |
| BE02 | Back-end — mensageria e assinatura de eventos | 0,5 | Publisher Redis e subscriber de Notificações | Logs de publish/consume com mesmo eventId, notificação persistida e visível. |
| BE03 | Back-end — Docker Compose e Nginx | 1,0 | `docker-compose.yml`, `nginx/`, Dockerfiles | `docker compose up --build`, serviços saudáveis, UI e API acessíveis via proxy, sem exposição direta de banco e Redis. |
| BE04 | Back-end — boas práticas e observabilidade | 0,5 | Módulos, DTOs, services, controllers, filtros de erro e logs | Validação 400, inexistência 404, conflito 409, erro interno tratado; código organizado e rastreamento de requisições. |
| TF01 | Tech Forge — gestão e progresso via Jira | 1,0 | Projeto Jira, `docs/management/jira-evidence.md` | Issues reais (stories, tasks e bugs quando encontrados), responsáveis, estados e histórico de progresso. Não fabricar bugs, datas ou histórico. |
| TF02 | Tech Forge — Cynefin e abordagem | 1,0 | `docs/management/cynefin.md` | Justificativa do domínio Complicado e escolha da gestão ágil/Kanban com feedback e entregas incrementais. |
| TF03 | Tech Forge — planejamento e ciclo de vida | 1,0 | Backlog no Jira, `docs/management/releases.md` e tags Git | Product Backlog priorizado com user stories e critérios de aceite; versões incrementais reais e notas de release. |
| | **Total previsto pela rubrica** | **9,0** | | Cobertura planejada, não nota garantida. |

### ADRs mínimos

001 monólito modular vs. microsserviços; 002 PostgreSQL vs. alternativa; 003 Redis/cache-aside; 004 Redis Pub/Sub e limites de confiabilidade; 005 Docker Compose/Nginx; 006 deploy e rollback. Cada ADR contém contexto, decisão, alternativas, consequências e estado.

## 6. Backlog inicial para Jira

Abordagem Kanban: A fazer → Em andamento → Em revisão/teste → Concluído. Classificação Cynefin proposta: Complicado, pois as regras são conhecidas e os desafios de integração exigem análise técnica especializada. Gestão ágil incremental para reduzir risco de integração; reavaliar se surgirem problemas de natureza emergente.

| Ordem | Tipo | Item | Critério de aceite resumido | Rubrica |
|---:|---|---|---|---|
| 1 | Task | Criar projeto Jira, backlog e documento Cynefin | Board ativo, issues atribuídas e priorizadas, justificativa registrada | TF01–03 |
| 2 | Task | Criar repositório, C4, Context Map e ADRs iniciais | Documentos versionados e coerentes com a arquitetura | ARQ01–03 |
| 3 | Task | Configurar Compose, Nginx, NestJS, React, Postgres e Redis | Todos os serviços sobem e a UI acessa API pelo proxy | BE03 |
| 4 | Task | Modelar domínio, migrations e seed | Invariantes testadas, banco inicial reproduzível | ARQ02, BE04 |
| 5 | Story | Como solicitante, quero registrar um chamado para comunicar um problema | RF01 aprovado | BE04, ARQ03 |
| 6 | Story | Como atendente, quero localizar chamados para organizar o trabalho | RF02 aprovado | BE04 |
| 7 | Story | Como atendente, quero atualizar chamados e consultar seu histórico | RF03 e RF07 aprovados | ARQ02, BE04 |
| 8 | Story | Como atendente, quero visualizar o Kanban para acompanhar o andamento | RF04 aprovado | TF03 |
| 9 | Story | Como gestor, quero consultar o resumo dos chamados | RF05 e testes MISS/HIT/TTL/DEL aprovados | BE01 |
| 10 | Story | Como atendente, quero ver notificações das alterações | RF06 e logs correlacionados aprovados | BE02 |
| 11 | Task | Aplicar timeout, retry, circuit breaker, métricas e logs | Teste de falha e recuperação aprovado; SLOs definidos e medidos | ARQ04, BE04 |
| 12 | Task | Consolidar Swagger e testes de contrato | OpenAPI exportado e rotas validadas | ARQ03 |
| 13 | Task | Configurar GitHub Actions, deploy e rollback | Pipeline verde, deploy real e reversão testada | ARQ05 |
| 14 | Task | Revisar documentos, releases e evidências | Matriz preenchida com links reais, roteiro executado e site acessível | Todos |

Registrar bugs como issues conforme forem encontrados. Vincular IDs reais do Jira aos commits e pull requests quando o projeto estiver configurado.

### Releases propostas

- v0.1.0 — infraestrutura, domínio, chamados, histórico e Kanban.
- v0.2.0 — cache Redis, dashboard e mensageria/notificações.
- v0.3.0 — resiliência, observabilidade, testes e documentação técnica consolidada.
- v1.0.0 — CI/CD, deploy, rollback, documentação e evidências finais.

## 7. Entrega contínua e operação

GitHub Actions: pull request/push executam lint, testes unitários, integração com PostgreSQL e Redis reais, build e validação Compose/OpenAPI; somente branch principal ou tag aprovada pode executar deploy. Publicar imagens versionadas ou usar artefatos equivalentes. Estratégia proposta: deploy simples em um host com Docker Compose e HTTPS, com health check pós-deploy, backup antes de migrations relevantes e retorno à versão de imagem anterior se houver falha. Migrations devem ser compatíveis com rollback de aplicação; não reverter dados automaticamente sem plano específico.

Provedor de hospedagem, domínio/URL, credenciais, acesso ao Jira e repositório ainda não definidos. Sem esses recursos, é possível implementar e testar localmente e preparar o workflow, mas não declarar deploy público nem evidência do Jira concluídos. Não provisionar serviços pagos nem enviar credenciais ao Git sem autorização.

Runbook: diagnóstico de indisponibilidade, `docker compose ps`, logs, health checks, falha Redis (degradação), falha PostgreSQL, recuperação/reinício controlado, backup/restauração e rollback. Registrar o exercício real de recuperação.

## 8. Plano de testes e demonstração

| Teste | Resultado esperado |
|---|---|
| T01 Fluxo de chamado | Criar, buscar, atribuir, mudar status, consultar histórico e refletir no Kanban |
| T02 Validação de domínio/API | 400 para entrada inválida, 404 para ID inexistente, 409 para transição proibida; sem alteração indevida |
| T03 Cache | Primeiro GET MISS; segundo HIT; TTL positivo e expiração verificável; após alteração, DEL e novo MISS com valor correto |
| T04 Pub/Sub | Criar chamado, correlacionar logs do publisher/subscriber e verificar notificação no banco/UI; duplicata com mesmo eventId não duplica registro |
| T05 Falha Redis | Parar Redis de forma controlada; dashboard consulta banco; logs evidenciam timeout/circuit breaker e fallback; restaurar Redis e verificar recuperação e nova assinatura |
| T06 Compose/proxy | Subir do zero, verificar saúde, UI/API pelo Nginx e persistência após reinício |
| T07 Métricas e qualidade | Executar carga controlada, registrar ambiente, amostra, p95, taxa de erros e comparação com SLOs |
| T08 Pipeline/deploy | Ver execução real de build/test/deploy, validar URL publicada e testar rollback em ambiente seguro |
| T09 Gestão/documentação | Conferir Jira, backlog, critérios de aceite, ADRs, C4, OpenAPI e tags/releases reais |

Evidências em `docs/evidence/`: logs sanitizados, capturas, resultados de teste e links para workflow/Jira/release; `docs/evidence/traceability.md` com ID da rubrica, caminho/commit, resultado, evidência e pendência. Não fabricar resultados nem marcar requisito concluído apenas porque foi documentado.

## 9. Definition of Done

Uma issue só é concluída quando código/documentação correspondente estiver versionado, critérios de aceite verificados, testes aplicáveis passarem, evidências forem registradas e Jira atualizado. A entrega final requer README com execução local, arquitetura resumida, links de documentação, URL do site e GitHub, versões e limitações conhecidas. Preencher nomes completos dos integrantes e links no formulário acadêmico, sem inventar nomes.

## 10. Instruções para o agente de desenvolvimento

1. Inspecionar o diretório e instruções AGENTS.md aplicáveis antes de alterar arquivos. Não sobrescrever trabalho existente.
2. Usar este PRD como fonte de escopo. Criar plano por releases e mapear IDs da rubrica para tarefas. Identificar dependências e decisões abertas.
3. Implementar incrementalmente, começando pela fundação e pelos testes. Preferir uma arquitetura simples, sem abstrações ou dependências desnecessárias.
4. Se utilizar agentes paralelos, separar responsabilidades: infraestrutura/API de base primeiro, depois domínio/API, interface e testes/documentação em caminhos claros; integrar com revisão e evitar alterações concorrentes nos mesmos arquivos.
5. Não criar credenciais, serviços pagos, contas Jira ou publicar sem recursos e autorização apropriados. Usar `.env.example` sem segredos; proteger a demonstração publicada.
6. Executar testes reais e registrar resultados, inclusive falhas. Atualizar matriz e indicar itens externos ainda pendentes. Não declarar entrega completa se houver critérios sem comprovação.
