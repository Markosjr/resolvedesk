# Cenários de qualidade

| Fonte | Estímulo | Ambiente | Artefato | Resposta | Medida |
|---|---|---|---|---|---|
| Usuário | Consultar dashboard | Redis aquecido | cache | retorna resumo | p95 ≤ 300 ms |
| Operador | Redis indisponível | banco íntegro | API/dashboard | fallback PostgreSQL e sinal degraded | resposta válida sem 5xx |
| Operador | Reiniciar backend após atualização | Compose local | backend/migration | health ready e dados persistentes | recuperação observada |
