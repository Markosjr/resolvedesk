# Observabilidade

Logs estruturados registram `requestId`/`correlationId`, timestamps, rota parametrizada, status e duração HTTP; transições do breaker; HIT/MISS/invalidação/fallback do cache; publicação, recebimento, persistência, duplicata e falha de eventos com `eventId`. Descrições e credenciais não são registradas.

`/metrics` expõe contadores HTTP, duração HTTP, cache, eventos e histograma de latência entre recebimento e persistência de eventos. Rotas HTTP não usam IDs de URL como labels. `/health/live` verifica o processo e `/health/ready` exige banco, sinalizando Redis como `degraded` sem derrubar a API. Nginx bloqueia endpoints operacionais externamente.
