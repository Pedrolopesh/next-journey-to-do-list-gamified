## ADDED Requirements

### Requirement: Especificação OpenAPI pública

O sistema SHALL servir em produção, em rota pública de leitura, a especificação OpenAPI contendo somente as rotas acessíveis por token, e SHALL manter a interface interativa desligada em produção.

#### Scenario: Especificação em produção

- **WHEN** alguém consulta a especificação sem autenticar
- **THEN** recebe o documento com as rotas liberadas por escopo e sem rotas de conta, sessões ou autenticação

#### Scenario: Interface interativa

- **WHEN** alguém acessa `/docs` em produção
- **THEN** a interface interativa não existe

### Requirement: Página de documentação para desenvolvedores

O site SHALL ter uma página pública para quem integra, com como criar um token, autenticação, escopos, limites, formato de erro, exemplos de chamada e link para a especificação.

#### Scenario: Conteúdo mínimo

- **WHEN** a página é aberta
- **THEN** ela traz os escopos disponíveis, o limite por token, a validade e ao menos um exemplo de leitura e um de escrita

#### Scenario: Sem dados sensíveis

- **WHEN** a página e os exemplos são lidos
- **THEN** nenhum token real, endereço interno ou dado de pessoa aparece

### Requirement: Consistência com o código

O sistema SHALL ter um teste que compara os escopos e rotas documentados com os declarados no código e falha quando divergem.

#### Scenario: Rota nova sem documentação

- **WHEN** uma rota ganha escopo e não aparece na especificação
- **THEN** o teste falha
