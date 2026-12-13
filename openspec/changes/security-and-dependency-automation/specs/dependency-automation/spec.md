## ADDED Requirements

### Requirement: Execução agendada e acompanhável

O sistema SHALL executar a rotina de segurança e dependências em horário agendado, em uma sessão de um agente automatizado que possa ser acompanhada remotamente, e SHALL encerrar sem ação quando não houver PR do Dependabot nem alerta novo.

#### Scenario: Nada para fazer

- **WHEN** a rotina roda e não há PR de dependência aberto nem alerta de vulnerabilidade novo
- **THEN** ela registra um relatório curto e termina sem abrir PR nem fazer merge

#### Scenario: Acompanhamento remoto

- **WHEN** a rotina está em execução
- **THEN** a sessão fica disponível para acompanhamento por acompanhamento remoto

### Requirement: Varredura de vulnerabilidades em mais de uma fonte

O sistema SHALL consultar vulnerabilidades das dependências em pelo menos o `pnpm audit` (GitHub Advisory), no OSV e nos alertas do CodeQL, e SHALL deduplicar os achados por pacote e identificador.

#### Scenario: Vulnerabilidade só em uma fonte

- **WHEN** o OSV aponta uma vulnerabilidade que o `pnpm audit` não aponta
- **THEN** o achado entra no relatório e gera PR de correção ou aviso

#### Scenario: Achado repetido

- **WHEN** a mesma vulnerabilidade aparece em duas fontes
- **THEN** ela é registrada uma única vez

### Requirement: Revisão de segurança do código atual

O sistema SHALL revisar o código do repositório com foco em segurança a cada rodada semanal e SHALL registrar cada achado como PR de correção ou issue, sem alterar a `main` diretamente.

#### Scenario: Achado de segurança no código

- **WHEN** a revisão encontra um problema real
- **THEN** abre-se um PR de correção ou uma issue com o achado e a evidência

### Requirement: Portão de merge automático

O sistema SHALL fazer merge automático de uma atualização somente quando `pnpm run verify`, a CI do PR, `scripts/check-hygiene.sh` e a verificação de funcionamento (build, testes e abertura do app sem erro) passarem, e SHALL respeitar a proteção da branch `main`.

#### Scenario: Tudo verde

- **WHEN** uma atualização de patch ou minor fora da lista de bloqueio passa em todas as verificações
- **THEN** o PR é mergeado e o resultado fica comentado no PR

#### Scenario: Verificação falha

- **WHEN** qualquer verificação falha
- **THEN** o PR não é mergeado, fica aberto com a explicação da falha e a manutenção é avisada pelo próprio PR

### Requirement: Lista de bloqueio

O sistema SHALL nunca fazer merge automático de dependência nova, atualização major, Expo SDK e pacotes `expo-*`, `react-native*` ou módulos nativos, nem de mudança que exija build de loja.

#### Scenario: Atualização de módulo nativo

- **WHEN** o Dependabot propõe uma atualização de `react-native-*`
- **THEN** a rotina apenas verifica e comenta o PR, sem mergear

### Requirement: Rastro de cada decisão

O sistema SHALL registrar cada atualização em um PR próprio no padrão do repositório e SHALL guardar um relatório da execução sem segredos nem endereços de infraestrutura.

#### Scenario: Relatório da execução

- **WHEN** a rotina termina
- **THEN** existe um relatório com o que foi verificado, o que foi mergeado, o que ficou pendente e o que não foi verificado

### Requirement: Credencial de mínimo privilégio

O sistema SHALL usar um token do GitHub restrito a este repositório, guardado fora do repositório, e SHALL nunca escrever o token em log, relatório ou PR.

#### Scenario: Token nos registros

- **WHEN** a rotina grava log, relatório ou comentário de PR
- **THEN** o conteúdo não contém o token nem outro segredo

### Requirement: Limite de ação por rodada

O sistema SHALL limitar a quantidade de merges por rodada e SHALL repetir a verificação completa entre merges que tocam o mesmo workspace.

#### Scenario: Limite atingido

- **WHEN** a rotina já fez o número máximo de merges da rodada
- **THEN** os PRs restantes ficam para a próxima rodada

### Requirement: Escopo do PR e integridade do portão

O sistema SHALL recusar o merge automático de um PR que altere algo além de `package.json`, `pnpm-lock.yaml` e `pnpm-workspace.yaml`, para que o portão, a política e os testes não sejam alterados pelo PR que eles avaliam.

#### Scenario: PR que mexe no portão

- **WHEN** um PR de dependência também altera `scripts/automation/`
- **THEN** o portão falha na primeira etapa e o PR fica para revisão humana

### Requirement: Fonte indisponível não é resultado limpo

O sistema SHALL tratar a falha de qualquer fonte de vulnerabilidades como resultado desconhecido e SHALL NOT relatar o repositório como limpo.

#### Scenario: Rede fora do ar

- **WHEN** nenhuma das fontes pode ser consultada
- **THEN** a varredura termina com código de saída 2 e o relatório marca `complete` como falso

### Requirement: Texto escrito para o projeto

O sistema SHALL escrever PRs, comentários, issues, commits e relatórios em voz neutra sobre o projeto, sem citar pessoas, conversas, sessões nem decisões tomadas em conversa, e SHALL rodar `scripts/check-hygiene.sh` antes de cada commit.

#### Scenario: Texto com referência pessoal

- **WHEN** uma linha nova cita o nome de uma pessoa ou uma conversa
- **THEN** a checagem de higiene falha e a rotina corrige o texto antes do commit
