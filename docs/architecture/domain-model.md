# Modelo de domínio

Chamado é a raiz do agregado Atendimento. Contém ID, título, descrição, solicitante, categoria, prioridade, status e responsável. Histórico é append-only e nasce na mesma transação de criação ou alteração. `StatusVO` define o grafo de transições; `PrioridadeVO` define os valores aceitos. Cancelado é terminal. Mesmo status não gera histórico. A atualização usa `version` otimista no `updateMany`; conflito retorna 409.

Notificação é a raiz do contexto de apoio. `eventId` único impede duplicação. A criação da notificação não participa da transação de Chamado; Pub/Sub não garante entrega.
