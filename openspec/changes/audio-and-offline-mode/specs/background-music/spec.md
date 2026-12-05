## ADDED Requirements

### Requirement: Música por contexto

O app SHALL tocar o tema do app fora das histórias e a faixa da história ativa dentro dela, em repetição contínua, com transição suave ao trocar de faixa.

#### Scenario: Troca de história

- **WHEN** a pessoa muda de história com a música ligada
- **THEN** a faixa atual diminui e a nova entra sem corte brusco

### Requirement: Controles e respeito ao aparelho

A música MUST começar ligada em volume baixo, ter ícone discreto de mudo na tela de entrada e ajuste na seção Som das Configurações, lembrar a escolha da pessoa, respeitar o modo silencioso, não interromper áudio de outro app e parar quando o app sair da tela.

#### Scenario: Escolha de desligar

- **WHEN** a pessoa desliga a música e abre o app de novo
- **THEN** a música continua desligada

#### Scenario: Outro áudio tocando

- **WHEN** a pessoa abre o app ouvindo música ou podcast de outro app
- **THEN** o app não interrompe esse áudio

### Requirement: Entrega sob demanda

O tema padrão SHALL fazer parte do pacote; as faixas das histórias MUST NOT, e SHALL ser baixadas quando necessárias e reutilizadas do aparelho.

#### Scenario: Sem rede e sem cache

- **WHEN** não há internet e a faixa nunca foi baixada
- **THEN** o app toca o tema padrão, sem mensagem de erro

#### Scenario: Consumo mínimo

- **WHEN** a pessoa usa um cenário com a música ligada
- **THEN** só a faixa desse cenário é baixada, uma vez; com a música desligada nada é baixado

#### Scenario: Arquivo adulterado

- **WHEN** o tamanho ou o hash não conferem com o manifesto
- **THEN** o arquivo é descartado
