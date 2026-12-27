## Why

Hoje a única forma de acessar a API é o login de quem usa o app (código por e-mail, Apple ou Google), que devolve uma sessão de aparelho. Pessoas técnicas que querem automatizar a própria conta (importar tarefas, integrar com outra ferramenta, montar um painel) não têm um jeito suportado de fazer isso, e a documentação da API só aparece fora de produção. Um token pessoal com escopos, mais uma documentação pública, permite essa integração sem expor a sessão do app nem a senha de ninguém.

## What Changes

- Token pessoal de API (PAT): a pessoa cria, lista e revoga tokens em uma tela do app. Cada token tem nome, escopos, validade e é mostrado uma única vez.
- A API aceita o token no cabeçalho `Authorization: Bearer`, mas só nas rotas que declaram escopo. Rota sem escopo declarado recusa token (negar por padrão).
- Limite de uso por token, registro do último uso e eventos de segurança na criação e na revogação.
- Especificação OpenAPI pública em produção, só com as rotas acessíveis por token, e uma página de documentação para desenvolvedores no site, com guia de autenticação, escopos, limites, erros e exemplos.
- Documento técnico em `docs/api/` sobre o mecanismo.

## Capabilities

### New Capabilities

- `personal-api-tokens`: criação, escopos, validade, revogação, autenticação e limites dos tokens pessoais.
- `developer-docs`: especificação OpenAPI pública e página de documentação para quem integra.

### Modified Capabilities

<!-- Nenhuma capacidade existente muda de requisito: sessões de aparelho e login continuam como estão. -->

## Impact

- API (`apps/api`): novo módulo de tokens, ajuste no guard de autenticação, decorador de escopo nas rotas liberadas, migração no banco, exportação da especificação.
- Contratos (`packages/contracts`): schemas de criação, listagem e escopos.
- App (`apps/mobile`): tela em Ajustes para gerenciar tokens e textos em pt-BR.
- Site (`apps/web`): página de documentação para desenvolvedores.
- Documentação (`docs/api`, ADR) e testes (unitários, e2e da API).

## Segurança

- **Credencial:** o token tem prefixo identificável (`nj_pat_`) para que varredores de segredos o reconheçam; só o hash `sha256` do segredo fica no banco; o valor completo aparece uma vez, na criação, e nunca em log.
- **Autorização:** escopos mínimos (`leitura` e `escrita` por área). Rotas de conta, sessões, autenticação, exclusão de conta, dados legais e gestão de tokens nunca aceitam token. A gestão de tokens exige a sessão do app, para que um token vazado não crie outro.
- **Dados expostos:** a resposta de listagem nunca traz o segredo, só prefixo curto, nome, escopos, datas e último uso. A especificação pública lista apenas as rotas liberadas.
- **Abuso:** validade obrigatória (padrão 90 dias, máximo 365), limite de tokens ativos por conta, limite de requisições por token e revogação imediata (no próximo pedido).
- **Privacidade:** token apagado junto com a conta; exportação de dados da conta inclui a lista de tokens (sem segredo).

## Fora do escopo

- Servidor MCP e qualquer cliente de IA (mudança futura, depende deste mecanismo).
- OAuth para terceiros e aplicativos de terceiros com tela de consentimento.
- Escopos de administração, de conta e de sessões.
- Painel de gerenciamento na web (a gestão fica no app nesta mudança).
- Webhooks e eventos enviados pela API.
