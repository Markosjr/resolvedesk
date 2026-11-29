# Runbook local

1. `docker compose ps` e `docker compose logs --tail=100 backend nginx postgres redis`.
2. Verificar `docker compose exec backend node -e "fetch('http://127.0.0.1:3000/health/ready').then(r=>r.text()).then(console.log)"`.
3. Redis degradado: dashboard deve seguir pelo banco; reiniciar apenas `docker compose restart redis`; confirmar readiness Redis `ok` e novas notificações. Pub/Sub pode perder eventos no intervalo.
4. PostgreSQL indisponível: readiness fica 503. Verificar logs/volume do projeto antes de reiniciar `docker compose restart postgres`.
5. Backup: `docker compose exec -T postgres pg_dump -U resolvedesk -d resolvedesk -Fc > resolvedesk.backup`. Restaurar somente em banco de teste isolado, com `pg_restore`; a restauração substitui dados e exige autorização operacional.
6. Rollback: restaurar tag anterior de imagem e executar `docker compose up -d`; não reverter migration automaticamente. Validar compatibilidade e health após cada etapa.
