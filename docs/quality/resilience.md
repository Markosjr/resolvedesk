# Resiliência e limites

As leituras idempotentes de PostgreSQL podem tentar novamente até duas vezes somente para erros transitórios identificados, com backoff de 100/200 ms e orçamento total de 7 s. Escritas, transações de alteração e publicação não têm retry. O adaptador `pg` usa timeout de conexão/aquisição de 3 s, idle de 10 s, e transações Prisma têm `maxWait` de 3 s e timeout de 5 s. O URL do Compose também define `connect_timeout=3`. O Nginx limita a espera do upstream a 10 s.

O cache Redis usa timeout de 300 ms, sem offline queue. O breaker abre após cinco falhas, espera 15 s e permite uma prova concorrente em `half-open`. Sucesso fecha; falha reabre. O dashboard consulta o banco quando Redis falha ou o valor do cache é inválido. A chave `dashboard:summary:v1` expira em 60 s e é invalidada após commit. Corridas entre leitura e gravação, ou falha de DEL, podem deixar resumo antigo até o TTL.

Pub/Sub é efêmero. A janela entre commit e publicação, desconexão do assinante ou falha de persistência pode perder notificação, sem comprometer Chamado ou Histórico. Publicação não é repetida automaticamente. A conexão dedicada reassina o canal em `ready` após reconexão.
