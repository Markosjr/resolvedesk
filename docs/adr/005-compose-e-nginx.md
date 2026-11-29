# ADR 005 - Compose e Nginx

Estado: aceito para implementação local.

## Contexto

O PRD exige uma central pequena e verificável academicamente.

## Decisão

Cinco serviços Compose, só Nginx publicado em loopback.

## Alternativa

Orquestrador externo.

## Consequências

Ambiente reproduzível local; produção requer HTTPS e proteção.
