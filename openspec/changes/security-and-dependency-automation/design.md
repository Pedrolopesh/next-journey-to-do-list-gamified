## Context

O repositório é público, usa pnpm + Turborepo, tem CI (`ci.yml`, CodeQL, `scan`) e o Dependabot semanal já agrupa minor e patch e ignora major. O comando `pnpm run verify` roda commits, lint, tipos, testes, build, e2e da API, OpenSpec, duplicação e `security:full`. Falta quem tome a decisão de merge e quem confira que o app continua funcionando depois da atualização. O servidor de automação pode mudar, então a rotina precisa ser portátil: um script e um cron, sem depender de um host específico.

## Goals / Non-Goals

**Goals:**

- Atualizar dependências e corrigir vulnerabilidades sem depender de ação manual quando é seguro.
- Provar o funcionamento antes de qualquer merge, não só a CI.
- Deixar rastro: um PR por mudança e um relatório por execução.
- Permitir acompanhamento ao vivo pelo acompanhamento remoto.

**Non-Goals:**

- Substituir a revisão humana de mudanças que afetam loja, nativo ou contrato.
- Observabilidade (mudança separada).

## Decisions

1. **Cron + script + sessão de um agente automatizado, não GitHub Actions.** Roda no servidor de automação, onde o agente e o acompanhamento remoto já existem. Alternativa descartada: Action no CI, porque não dá sessão acompanhável e consome minutos de CI.
2. **Fontes de vulnerabilidade:** `pnpm audit` (GitHub Advisory), consulta ao OSV pelo arquivo de lock e alertas do CodeQL. Mais de uma fonte reduz falso negativo. Alternativa: só `pnpm audit`, que é simples mas cobre menos.
3. **Portão de merge (todos obrigatórios):** `pnpm run verify` verde, CI do PR verde, `scripts/check-hygiene.sh` ok, e verificação de funcionamento: build da API e do banner, testes do app e exportação do bundle do app para iOS e Android (o servidor não tem simulador; o bundle prova que o Metro resolve todas as dependências). O e2e da API roda na CI do PR, que também precisa estar verde. Qualquer falha impede o merge e abre ou atualiza o PR com a explicação.
4. **Lista de bloqueio (nunca automático):** dependência nova, atualização major, Expo SDK e `expo-*`, `react-native*`, módulos nativos, mudança em `package.json` de `apps/mobile` que altere código nativo. Nesses casos a rotina só abre o PR e avisa.
5. **Correção de segurança que quebra o funcionamento:** a rotina não força. Abre o PR de rascunho com o resultado dos testes e a lista do que falhou, e fica aguardando a revisão de quem mantém o projeto.
6. **Rastro histórico:** um PR por atualização ou grupo (título `chore(deps): ...` ou `fix(security): ...`), descrição no padrão do repositório, sem atribuição a ferramenta. O relatório da execução vai como comentário no PR e em um arquivo fora do repositório.
7. **Limite de ação por execução:** no máximo N merges por rodada (valor inicial 3) e nunca dois merges de grupos que tocam o mesmo workspace sem rodar a verificação de novo entre eles.
8. **Conta e permissão:** conta de serviço do GitHub com token de escopo mínimo; o merge passa pela proteção da `main` (checks obrigatórios). Sem permissão de push direto.

## Risks / Trade-offs

- [Merge automático quebra algo que os testes não cobrem] → portão com o bundle do app para iOS e Android, lista de bloqueio e limite por rodada; reverter é um `git revert` de um PR pequeno.
- [Token vaza] → escopo mínimo, fora do repositório, rotação periódica, nunca impresso em log.
- [Sessão do agente automatizado executa algo vindo de um pacote ou texto de advisory] → texto de advisory e de changelog é dado, não instrução; scripts de instalação de pacotes novos ficam bloqueados.
- [PR malicioso executa código na máquina da rotina (scripts de instalação, `package.json`, arquivos em `scripts/`)] → o portão recusa qualquer PR que mude algo além de `package.json`, `pnpm-lock.yaml` e `pnpm-workspace.yaml`; scripts de dependências ficam bloqueados por padrão no pnpm; a conta usa token mínimo e a máquina não guarda outros segredos. Rodar o portão em contêiner descartável é um reforço futuro.
- [Falso sentimento de segurança] → o relatório sempre diz o que não foi verificado.
- [Custo de uso do agente por rodada] → frequência semanal e saída antecipada quando não há PR nem alerta novo.

## Migration Plan

1. Rodar o script manualmente em modo simulado (sem merge) em uma máquina de desenvolvimento ou no próprio servidor atual.
2. Rodar no servidor em modo simulado por duas semanas e revisar os relatórios.
3. Habilitar o merge automático só para atualizações de patch e minor fora da lista de bloqueio; depois, se estiver estável, ampliar.
4. Reversão: desligar o cron e remover o token.

## Open Questions

- Qual servidor e qual usuário rodam a rotina (depende de o servidor de automação estar definido).
- Frequência final (semanal x diária para alertas críticos).
- A proteção da `main` exige revisão humana hoje? Se exigir, o merge automático precisa de uma exceção para a conta de serviço.
