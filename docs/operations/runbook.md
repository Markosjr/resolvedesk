# Runbook local

## Dados e ambiente de testes

A inicialização aplica migrations, mas não executa o seed automaticamente.
Em um banco Compose recém-criado, execute:

```bash
docker compose exec backend ../../node_modules/.bin/prisma db seed
```

O seed está em `apps/backend/prisma/seed.mjs` e se recusa a inserir exemplos quando já existem chamados.
O volume padrão `resolvedesk_pgdata` é preservado por `docker compose down`.
Não use `docker compose down -v` se quiser manter os dados.

O comando `bash tests/e2e/run-ci.sh` sobe o ambiente exclusivo `resolvedesk-ci` em `127.0.0.1:3489` e executa integração e navegador.
Depois dos testes, encerre-o sem remover o volume sintético:

```bash
POSTGRES_PASSWORD=ci_synthetic_only docker compose -p resolvedesk-ci -f docker-compose.yml -f tests/e2e/compose.yml down
```

## Diagnóstico e recuperação

1. `docker compose ps` e `docker compose logs --tail=100 backend nginx postgres redis`.
2. Verificar `docker compose exec backend node -e "fetch('http://127.0.0.1:3000/health/ready').then(r=>r.text()).then(console.log)"`.
3. Redis degradado: dashboard deve seguir pelo banco; reiniciar apenas `docker compose restart redis`; confirmar readiness Redis `ok` e novas notificações. Pub/Sub pode perder eventos no intervalo.
4. PostgreSQL indisponível: readiness fica 503. Verificar logs/volume do projeto antes de reiniciar `docker compose restart postgres`.
5. Backup: `docker compose exec -T postgres pg_dump -U resolvedesk -d resolvedesk -Fc > resolvedesk.backup`. Restaurar somente em banco de teste isolado, com `pg_restore`; a restauração substitui dados e exige autorização operacional.
6. Rollback: restaurar tag anterior de imagem e executar `docker compose up -d`; não reverter migration automaticamente. Validar compatibilidade e health após cada etapa.
