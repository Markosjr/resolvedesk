# Observabilidade

Logs estruturados registram requestId, método, rota, status, duração, eventId e resultado. Não registram descrição do chamado. `/metrics` expõe contadores HTTP, duração, cache e eventos em Prometheus. `/health/live` verifica processo e `/health/ready` exige banco, sinalizando Redis como `degraded` sem derrubar a API. Nginx bloqueia endpoints operacionais externamente.
