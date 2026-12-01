# SLIs e SLOs propostos

| SLI | Meta | Método |
|---|---:|---|
| p95 dashboard cache aquecido | ≤ 300 ms | carga local controlada |
| respostas válidas não-5xx | ≥ 99% por 10 min | entradas válidas em janela de 10 min |
| p95 evento recebido até notificação gravada | ≤ 2 s | timestamps correlacionados |

## Medição local de 29/11/2026

- Dashboard: janela real de 600 segundos, 2.999 respostas HTTP 200, p95 4,225 ms, mediana 3,689 ms e zero falhas.
- Respostas válidas: 100% na janela controlada, acima da meta de 99%.
- Notificação recebida até persistência: 56 eventos correlacionados, p95 6 ms e máximo 12 ms, abaixo da meta de 2 s.

Os três alvos foram atingidos nessas amostras locais. Não se presume disponibilidade mensal, capacidade de produção ou garantia de entrega Pub/Sub.
Comandos, ambiente, amostra e limitações estão no [relatório de validação local](../evidence/implementation-report.md#desempenho-local-medido).
Resultados brutos: [dashboard](../evidence/dashboard-10min.json) e [notificações](../evidence/notification-latency.json).
Para repetir a janela, mantenha o [ambiente exclusivo de testes](../operations/runbook.md#dados-e-ambiente-de-testes) ativo e use o comando do relatório.
Use um caminho de saída local diferente para preservar a evidência histórica versionada.
