## 1. Contratos e banco

- [ ] 1.1 Criar schemas Zod de criação, listagem e escopos em `packages/contracts`, com teste
- [ ] 1.2 Criar a tabela de tokens pessoais (migração aditiva) e atualizar o cliente do banco

## 2. API: tokens

- [ ] 2.1 Criar o módulo com criação, listagem e revogação (somente sessão do app), limite de 10 ativos e teste
- [ ] 2.2 Gerar o token `nj_pat_<id>.<segredo>`, guardar só o `sha256` e comparar em tempo constante, com teste
- [ ] 2.3 Registrar eventos de segurança de criação, revogação e recusa por escopo, com teste
- [ ] 2.4 Apagar os tokens na exclusão de conta e incluir a lista na exportação, com teste

## 3. API: autenticação por token

- [ ] 3.1 Estender o `JwtAuthGuard` para reconhecer o prefixo, validar validade e revogação e exigir escopos, com teste
- [ ] 3.2 Criar o decorador `@Scopes` e negar por padrão toda rota sem ele, com teste
- [ ] 3.3 Limite de 60 requisições por minuto por token e atualização do último uso no máximo por minuto, com teste
- [ ] 3.4 Liberar `items`, `categories` e `progress` por escopo, uma área por vez, com teste e2e por rota
- [ ] 3.5 Teste que percorre todas as rotas e falha se conta, sessões ou autenticação aceitarem token

## 4. Documentação

- [ ] 4.1 Servir a especificação OpenAPI filtrada em produção e manter `/docs` desligado, com teste
- [ ] 4.2 Criar a página para desenvolvedores no site, com exemplos e sem dados sensíveis
- [ ] 4.3 Teste de consistência entre escopos documentados e declarados
- [ ] 4.4 Escrever `docs/api/personal-access-tokens.md` e o ADR das decisões de formato, negar por padrão e gestão só por sessão

## 5. App

- [ ] 5.1 Tela em Ajustes para criar, listar e revogar tokens, com feedback de carregamento, sucesso e erro e textos em pt-BR
- [ ] 5.2 Mostrar o valor uma única vez, com botão de copiar e aviso claro

## 6. Verificação

- [ ] 6.1 `pnpm run lint`, `typecheck`, `test`, `build` e `security` verdes
- [ ] 6.2 Revisar o checklist de segurança do CONTRIBUTING.md e registrar o resultado no PR
