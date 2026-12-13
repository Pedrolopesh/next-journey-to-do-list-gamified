## 1. Base e decisões

- [ ] 1.1 Confirmar com a pessoa responsável pela infraestrutura o usuário da rotina e a frequência (o servidor atual serve)
- [ ] 1.2 Verificar se a proteção da `main` exige revisão humana e definir a exceção para a conta de serviço
- [ ] 1.3 Criar a conta de serviço e o token de escopo mínimo, guardados fora do repositório

## 2. Varredura de vulnerabilidades

- [x] 2.1 Criar `scripts/automation/scan-vulnerabilities.mjs` com `pnpm audit`, consulta ao OSV e alertas do CodeQL, com saída deduplicada e teste com fixture
- [x] 2.2 Documentar as fontes e a deduplicação em `docs/`

## 3. Portão de verificação

- [x] 3.1 Criar `scripts/automation/verify-before-merge.sh` que roda instalação, testes, lint, tipos, build, bundles do app, higiene e auditoria
- [x] 3.2 Provar o app no portão exportando o bundle de iOS e Android (o servidor não tem simulador), em vez de abrir o app
- [x] 3.3 Criar a lista de bloqueio em arquivo de configuração e teste que confirma que `expo-*`, `react-native*`, major e dependência nova são bloqueados

## 4. Rotina

- [x] 4.1 Criar o roteiro da sessão de um agente automatizado (prompt versionado) com as regras de merge, limite por rodada e relatório
- [x] 4.2 Criar o script de disparo e o modo simulado (sem merge) e testar com um launcher de teste
- [ ] 4.3 Instalar o cron no servidor em modo simulado e revisar dois relatórios
- [ ] 4.4 Habilitar o merge automático para patch e minor fora da lista de bloqueio

## 5. Documentação e fechamento

- [x] 5.1 Documentar a rotina em `docs/` e na seção de dependências do CONTRIBUTING, sem endereço nem segredo
- [ ] 5.2 Adicionar a lição aprendida e a checagem em `docs/LESSONS-LEARNED.md` se algo novo aparecer
- [ ] 5.3 Passar `pnpm run verify` e `/code-review` antes do PR
