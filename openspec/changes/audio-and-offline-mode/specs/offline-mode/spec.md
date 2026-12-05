## ADDED Requirements

### Requirement: Opção Usar offline

O app SHALL oferecer a opção "Usar offline" nas Configurações, desligada por padrão, com download apenas no Wi-Fi por padrão, espaço ocupado visível e botão para apagar o que foi baixado.

#### Scenario: Ativação

- **WHEN** a pessoa ativa a opção em uma rede Wi-Fi
- **THEN** o app baixa as músicas aplicáveis e guarda os dados de leitura

### Requirement: Leitura sem internet (etapa 1)

Com a opção ativa, o app SHALL mostrar itens, progresso, perfil, conquistas e a história ativa a partir do último estado salvo, avisando que está sem internet.

#### Scenario: Abrir sem rede

- **WHEN** a pessoa já conectada abre o app sem internet
- **THEN** vê o último estado salvo e o aviso de que está offline

### Requirement: Fila de marcações preservada

A marcação sem internet MUST continuar funcionando para todos os usuários, e o app SHALL indicar o que aguarda envio.

#### Scenario: Volta da conexão

- **WHEN** a conexão volta com marcações pendentes
- **THEN** elas são enviadas uma única vez e os valores do servidor prevalecem

### Requirement: Criar e editar sem internet (etapa 2)

Com a opção ativa, o app SHALL permitir criar e editar itens sem internet, enviar depois sem duplicar e informar quando uma alteração não puder ser aplicada.

#### Scenario: Conflito entre aparelhos

- **WHEN** o item foi alterado em outro aparelho antes do envio
- **THEN** o app aplica a regra de conflito definida e avisa a pessoa

### Requirement: Limpeza dos dados locais

O app MUST apagar os dados guardados ao sair, excluir a conta ou trocar de usuário.

#### Scenario: Sair

- **WHEN** a pessoa sai da conta
- **THEN** nenhum dado da conta permanece no aparelho
