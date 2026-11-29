# ADR 001 - Monólito modular

Estado: aceito para implementação local.

## Contexto

O PRD exige uma central pequena e verificável academicamente.

## Decisão

NestJS modular em processo único, com fronteiras Atendimento e Notificações.

## Alternativa

Microsserviços.

## Consequências

Implantação simples e transação local; escalabilidade por processo inteiro.
