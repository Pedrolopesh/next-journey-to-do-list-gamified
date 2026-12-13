## ADDED Requirements

### Requirement: Execução agendada e acompanhável

O sistema SHALL executar a rotina de segurança e dependências em horário agendado, em uma sessão de um agente automatizado que a pessoa responsável pela infraestrutura consiga acompanhar remotamente, e SHALL encerrar sem ação quando não houver PR do Dependabot nem alerta novo.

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
- **THEN** o PR não é mergeado, fica aberto com a explicação da falha e a pessoa responsável pela infraestrutura é avisada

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
