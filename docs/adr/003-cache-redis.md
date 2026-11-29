# ADR 003 - Cache Redis

Estado: aceito para implementação local.

## Contexto

O PRD exige uma central pequena e verificável academicamente.

## Decisão

Cache-aside de resumo com TTL 60 s e invalidação após commit.

## Alternativa

Sem cache ou materialização no banco.

## Consequências

Menor latência quente, com inconsistência eventual limitada em caso normal.
