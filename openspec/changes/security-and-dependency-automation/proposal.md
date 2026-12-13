## Why

O app está em produção nas duas lojas e as dependências envelhecem sozinhas. Hoje os PRs do Dependabot ficam parados semanas (três chegaram a ficar obsoletos), a varredura de vulnerabilidades é manual (`pnpm run security`) e ninguém revisa o código atual com foco em segurança de forma recorrente. Uma rotina agendada, que se vira sozinha quando é seguro e para quando não é, reduz o risco sem tomar o tempo da pessoa responsável.

## What Changes

- Uma rotina agendada (cron) em um servidor de automação abre uma sessão de um agente automatizado, que a pessoa responsável pela infraestrutura pode acompanhar pelo acompanhamento remoto.
- A sessão trata os PRs do Dependabot: rebase, verificação completa e merge quando tudo passa; PR aberto com explicação quando algo falha.
- A sessão varre vulnerabilidades nas dependências (`pnpm audit`, base GitHub Advisory, OSV, alertas do CodeQL) e abre um PR de correção como marco histórico.
- A sessão revisa o código atual com foco em segurança (`/code-review`) e registra achados como PR ou issue.
- Toda decisão fica registrada (PR, comentário e relatório da execução).
- Atualização que exige build de loja ou mexe no Expo SDK nunca é mergeada automaticamente.

## Capabilities

### New Capabilities

- `dependency-automation`: rotina agendada que atualiza dependências, corrige vulnerabilidades e revisa segurança, com merge automático só sob verificação completa e limites explícitos.

### Modified Capabilities

<!-- Nenhuma: não muda requisito de capacidade existente. -->

## Impact

- Novo script e documentação em `scripts/` e `docs/` (sem endereço, segredo ou nome de servidor, porque o repositório é público).
- `.github/dependabot.yml` pode ganhar regras novas (agrupamento e janela).
- Servidor de automação: um cron, o agente instalado e uma conta do GitHub com permissão mínima. A infraestrutura fica documentada fora do repositório.
- Nenhuma mudança na API, no app ou nos contratos.

## Segurança

- **Credencial:** token do GitHub de escopo mínimo (PRs e merge só neste repositório), guardado fora do repositório, nunca em log nem em PR.
- **Dados expostos:** o relatório da execução não pode conter segredos nem endereços de infraestrutura.
- **Autorização:** o merge automático respeita a proteção da branch `main`; a rotina nunca faz push direto nela.
- **Cadeia de suprimentos:** a rotina só aceita pacotes do registro oficial, não executa script de instalação de pacote novo sem revisão e trata qualquer dependência nova (não só atualização) como mudança que exige a pessoa responsável pela infraestrutura.

## Fora do escopo

- Observabilidade, PostHog e Expo Observe (mudança própria).
- Atualizar Expo SDK, React Native ou módulos nativos (continua planejado e manual).
- Atualização major de qualquer dependência.
- Publicar build ou versão nas lojas.
- Migração do servidor (tratada à parte pela pessoa responsável pela infraestrutura). Esta mudança só depende de existir um servidor com cron.
