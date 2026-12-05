## ADDED Requirements

### Requirement: Efeitos nas ações da jornada

O app SHALL tocar um efeito curto ao entrar, marcar e desmarcar item, criar item, confirmar história ou personagem, abrir a linha do tempo, subir de nível, concluir capítulo, desbloquear conquista e mostrar erro. Navegação, rolagem, digitação e botões comuns MUST NOT tocar som.

#### Scenario: Subir de nível

- **WHEN** o aviso de novo nível aparece
- **THEN** o efeito de nível toca e a música diminui enquanto ele dura

### Requirement: Controle próprio

Os efeitos MUST ter ajuste separado do da música, começar ligados, respeitar o modo silencioso e nunca impedir a ação que os disparou.

#### Scenario: Efeitos desligados

- **WHEN** a pessoa desliga os efeitos e marca um item
- **THEN** o item é marcado sem som

### Requirement: Entrega no pacote

Os efeitos SHALL fazer parte do pacote do app, comprimidos, para tocar sem atraso e sem internet.

#### Scenario: Sem rede

- **WHEN** não há internet
- **THEN** os efeitos tocam normalmente
