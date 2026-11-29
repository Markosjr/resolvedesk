# ADR 007 - Dependências estáveis e validação reproduzível

Estado: aceito na implementação local de 29/11/2026.

## Contexto

O PRD exige versões estáveis compatíveis, lockfile e evidências reais.
O marcador `latest` do Prisma apontava para uma versão candidata, e as versões estáveis inicialmente selecionadas apresentavam alertas transitivos.
Não se deve resolver esse problema com versão RC, downgrade automático incompatível ou supressão da auditoria.

## Decisão

- Fixar Prisma CLI, Client e adapter PostgreSQL em 7.10.1 estável, com `prisma.config.ts` e cliente gerado pelo comando oficial.
- Aplicar override limitado à dependência `effect` de `@prisma/config`, versão 3.22.5 da mesma major, corrigida para o alerta de ReDoS da versão anterior.
- Utilizar Jest 29.7.0, tipos 29.5.14 e ts-jest 29.4.5 compatíveis, evitando misturar árvores Jest 29 e 30.
- Atualizar typescript-eslint para 8.74.0, compatível com o TypeScript e ESLint escolhidos.
- Gerar o lockfile pelo npm, deduplicar e confirmar com instalação limpa, geração Prisma, migration, build e testes reais.
- Executar auditoria completa no CI com limiar moderado, sem ignorar alertas altos.
- Fixar imagens por digest e manter teste de navegador com sandbox Chromium explicitamente habilitado.

## Alternativas

- Atualizar indiscriminadamente tudo para `latest`: rejeitado por incluir pré-release e alterações sem justificativa.
- `npm audit fix --force`: rejeitado por alterar contratos e versões maiores automaticamente.
- Ignorar dependências de desenvolvimento: insuficiente para a qualidade da cadeia de build e testes.
- Remover migrations do ambiente: rejeitado por prejudicar reprodutibilidade.

## Consequências

A auditoria final consultada indicou zero vulnerabilidades conhecidas, inclusive nas dependências de desenvolvimento.
Isso não constitui garantia permanente de segurança; a consulta deve ser repetida nas próximas alterações.
O override é explícito e deve ser removido quando a configuração do Prisma incorporar uma versão corrigida compatível.
Resultados e limitações estão em `docs/evidence/implementation-report.md`.
