## Why

O app não tem som, e sem internet quase só a marcação de itens sobrevive (fila local). Músicas por história dão identidade à jornada, e uma opção "Usar offline" deixa a pessoa levar o app para onde não há rede.

## What Changes

- Música tema do app e uma música por história, instrumentais, em repetição, com transição suave.
- Efeitos sonoros curtos nas ações que marcam a jornada (entrar, concluir, subir de nível, capítulo, conquista e outras), dentro do pacote do app e comprimidos.
- Faixas de música entregues por download sob demanda (streaming com cache), fora do pacote do app.
- Música ligada em volume baixo por padrão, com ícone discreto de mudo apenas na tela de entrada; ajustes de música e efeitos na seção Som das Configurações; e opção "Usar offline", desligada por padrão.
- Etapa 1 do offline: músicas guardadas e leitura de itens, progresso, perfil e conquistas sem internet.
- Etapa 2 do offline: criar e editar itens sem internet, com envio posterior e resolução de conflitos.
- A fila de marcações sem internet que já existe continua valendo para todos, com ou sem a opção.

## Fora do escopo

- Entrar na conta pela primeira vez sem internet.
- Cálculo de EXP, nível ou recompensas no aparelho (o servidor decide).
- Som em navegação, rolagem, digitação e botões comuns; música escolhida pela pessoa e versão web.
- Produção das músicas (feita fora do repositório; aqui só os requisitos de entrega).

## Capabilities

### New Capabilities

- `background-music`: reprodução, repetição, transição, controles e entrega das faixas.
- `sound-effects`: quando cada efeito toca, ajuste próprio e entrega.
- `offline-mode`: opção "Usar offline", conteúdo guardado, espaço usado, sincronização e limpeza.

### Modified Capabilities

Nenhuma.

## Impact

- App: player de áudio (dependência nova), cache de arquivos, persistência de consultas, telas de Configurações.
- Entrega de arquivos estáticos das faixas por HTTPS (detalhes de infraestrutura ficam fora do repositório).
- Etapa 2 pode exigir mudança de contrato em `packages/contracts` e na API.
- Política de privacidade e fichas das lojas: revisar antes de publicar.

## Segurança

- Dados no aparelho: apenas os da própria conta; apagados ao sair, excluir a conta ou trocar de usuário. Tokens continuam só no armazenamento seguro.
- Faixas são públicas, sem dado pessoal; o endereço é configuração, sem segredos no app.
- Etapa 2: toda alteração enviada depois passa pela mesma autorização e validação da API.
