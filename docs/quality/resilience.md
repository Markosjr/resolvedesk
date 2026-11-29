# Resiliência e limites

Redis usa timeout configurável, padrão 300 ms, sem offline queue. O cache abre circuito após cinco falhas consecutivas, espera 15 s e tenta fechar em uma operação de prova. Consulta do dashboard faz fallback ao banco. A chave `dashboard:summary:v1` expira em 60 s e é invalidada após commit. Corridas entre leitura e gravação, ou falha de DEL, podem deixar resumo antigo até o TTL.

Pub/Sub é efêmero. A janela entre commit e publicação, desconexão do assinante ou falha de persistência pode perder notificação, sem comprometer Chamado ou Histórico. Publicação não é repetida automaticamente. A conexão dedicada reassina o canal em `ready` após reconexão.
