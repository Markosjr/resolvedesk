# ADR 004 - Redis Pub/Sub

Estado: aceito para implementação local.

## Contexto

Notificações são auxiliares e o PRD não exige entrega garantida.

## Decisão

Publicar eventos após commit. Assinante no mesmo backend usa conexão dedicada e persiste `eventId` único.

## Alternativas

Fila durável e outbox adicionariam garantias e complexidade fora do escopo aprovado.

## Consequências

Pub/Sub pode perder eventos durante falhas e desconexões. Não há replay, confirmação ou entrega garantida.
