## ADDED Requirements

### Requirement: Criar token pessoal

O sistema SHALL permitir que a pessoa autenticada pela sessão do app crie um token pessoal com nome, escopos e validade (30, 90 ou 365 dias), exibir o valor completo somente na resposta da criação e guardar apenas o hash do segredo.

#### Scenario: Criação bem-sucedida

- **WHEN** a pessoa cria um token com nome, escopos válidos e validade de 90 dias
- **THEN** a resposta traz o valor completo uma única vez, com o prefixo `nj_pat_`, e o banco guarda só o hash

#### Scenario: Limite de tokens ativos

- **WHEN** a conta já tem 10 tokens ativos e tenta criar mais um
- **THEN** a criação é recusada com erro de validação e nenhum token é criado

#### Scenario: Escopo desconhecido

- **WHEN** o pedido traz um escopo que não existe
- **THEN** a criação é recusada

#### Scenario: Criar com token

- **WHEN** a requisição de criação vem autenticada por um token pessoal
- **THEN** a resposta é `403` e nada é criado

### Requirement: Listar e revogar tokens

O sistema SHALL listar apenas os tokens da própria conta, sem o segredo, com nome, prefixo curto, escopos, datas e último uso, e SHALL revogar um token na hora, tratando repetir o pedido como sucesso e respondendo `404` para id inexistente ou de outra conta.

#### Scenario: Lista sem segredo

- **WHEN** a pessoa lista os tokens
- **THEN** nenhum item traz o segredo nem o hash

#### Scenario: Token de outra conta

- **WHEN** a pessoa tenta revogar um token de outra conta
- **THEN** a resposta é `404`

#### Scenario: Revogação imediata

- **WHEN** um token é revogado e usado em seguida
- **THEN** a requisição é recusada com `401`

### Requirement: Autenticar com token e escopos

O sistema SHALL aceitar o token no cabeçalho `Authorization: Bearer` somente em rotas que declaram escopo, SHALL exigir que o token tenha todos os escopos da rota e SHALL recusar token em qualquer rota sem escopo declarado.

#### Scenario: Escopo suficiente

- **WHEN** um token com `items:read` consulta a lista de itens
- **THEN** a resposta traz apenas os itens da conta dona do token

#### Scenario: Escopo insuficiente

- **WHEN** um token só com `items:read` tenta criar um item
- **THEN** a resposta é `403`

#### Scenario: Rota sem escopo declarado

- **WHEN** um token tenta acessar sessões, exclusão de conta, autenticação ou dados legais
- **THEN** a resposta é `403`

#### Scenario: Token expirado

- **WHEN** um token passou da validade
- **THEN** a resposta é `401`, igual à de token revogado

### Requirement: Limite de uso por token

O sistema SHALL limitar as requisições por token a 60 por minuto, responder `429` ao exceder e SHALL registrar o último uso no máximo uma vez por minuto.

#### Scenario: Excesso

- **WHEN** um token faz mais de 60 requisições em um minuto
- **THEN** as excedentes recebem `429`

### Requirement: Ciclo de vida e privacidade

O sistema SHALL apagar os tokens da conta ao excluí-la, SHALL incluir a lista de tokens (sem segredo) na exportação de dados e SHALL registrar eventos de segurança de criação, revogação e recusa por escopo, sem o segredo.

#### Scenario: Exclusão de conta

- **WHEN** a conta é excluída
- **THEN** todos os tokens dela deixam de funcionar e são removidos
