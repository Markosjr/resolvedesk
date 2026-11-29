# SLIs e SLOs propostos

| SLI | Meta | Método |
|---|---:|---|
| p95 dashboard cache aquecido | ≤ 300 ms | carga local controlada |
| respostas válidas não-5xx | ≥ 99% por 10 min | entradas válidas em janela de 10 min |
| p95 evento recebido até notificação gravada | ≤ 2 s | timestamps correlacionados |

Metas não são resultados. Ver `docs/evidence/implementation-report.md` para medições efetivamente executadas.
