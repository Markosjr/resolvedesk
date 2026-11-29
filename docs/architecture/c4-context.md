# C4 Nível 1 - Contexto

```mermaid
C4Context
 title ResolveDesk - contexto
 Person(usuario, "Atendente ou solicitante", "Registra e acompanha chamados internos")
 System(resolvedesk, "ResolveDesk", "Central acadêmica de chamados e notificações")
 Rel(usuario, resolvedesk, "Cria, consulta e atualiza chamados", "HTTPS em publicação; HTTP loopback local")
```

Uma organização fictícia, sem sistema de identidade ou integrações externas. O avaliador acessa a demonstração local; publicação depende de proteção e HTTPS.
