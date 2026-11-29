# Context Map

```mermaid
flowchart LR
 A[Atendimento - upstream\nChamado, Histórico, Status, Prioridade] -->|evento v1: chamado.criado / atualizado / resolvido| N[Notificações - downstream\nNotificação, eventId]
 A --> D[Dashboard - leitura de Atendimento]
```

Atendimento é o subdomínio principal. Notificações não importa entidades de Atendimento e consome somente o envelope. As tabelas compartilham um PostgreSQL físico, com propriedade lógica separada. Dashboard é projeção de leitura, não contexto autônomo.
