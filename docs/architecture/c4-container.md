# C4 Nível 2 - Containers

```mermaid
C4Container
 title ResolveDesk - containers
 Person(usuario, "Usuário", "Atendente ou solicitante")
 System_Boundary(resolve, "ResolveDesk") {
  Container(proxy, "Nginx", "Nginx", "Entrada HTTP/HTTPS e proxy")
  Container(front, "Frontend", "React/Vite", "Interface estática responsiva")
  Container(api, "Backend", "NestJS", "API REST, domínio, cache, publisher e subscriber")
  ContainerDb(db, "PostgreSQL", "PostgreSQL 17", "Chamados, histórico e notificações")
  Container(redis, "Redis", "Redis 7", "Cache dashboard e Pub/Sub")
 }
 Rel(usuario, proxy, "Usa", "HTTP loopback; HTTPS publicado")
 Rel(proxy, front, "Serve UI", "HTTP interno")
 Rel(proxy, api, "Encaminha /api", "HTTP interno")
 Rel(api, db, "Lê e grava", "TCP interno")
 Rel(api, redis, "GET/SET/DEL, PUBLISH, SUBSCRIBE", "TCP interno")
```

O assinante usa conexão Redis própria no mesmo processo da API. Apenas o proxy publica porta do host.
