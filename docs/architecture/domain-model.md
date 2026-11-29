# Modelo de domínio

`Chamado` é a raiz do agregado de Atendimento. O construtor valida título, descrição, solicitante, categoria, prioridade, status, responsável e versão, independentemente dos DTOs. `StatusVO` define o grafo de transições e `PrioridadeVO` aceita somente os valores do PRD. `CANCELADO` é terminal; repetir um valor não gera `HistoricoChamado`. O agregado calcula as mudanças antes da persistência.

`PrismaChamadoRepository` persiste Chamado e Histórico na mesma transação, com `version` otimista em `updateMany`. Um conflito retorna 409 e desfaz a transação. O dashboard pertence ao serviço de Atendimento. Leituras estão nas interfaces de repositório específicas do contexto, sem repositório genérico.

O contrato versionado `Envelope` está em `events.ts` e contém somente dados necessários ao consumidor. `Notificacao` valida o envelope e compõe a mensagem. `NotificacaoConsumer` pertence a Notificações e usa `PrismaNotificacaoRepository`; não importa a entidade Chamado. A restrição única de `eventId` impede duplicação. Chamado e Notificação não compartilham transação; Pub/Sub não garante entrega.
