# Privacidade: mapa de dados coletados

Base para preencher as _Privacy Nutrition Labels_ (App Store) e o _Data Safety_ (Google Play).
Revisar a cada funcionalidade nova que colete dado. O repositório é público: aqui ficam só as regras, nunca dados reais nem detalhes de servidor.

| Dado                                                                      | Para quê                                                                           | Ligado à identidade                                | Compartilhado com terceiros            |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------- |
| Nome, e-mail                                                              | Conta e entrada por código                                                         | Sim                                                | Resend (envio dos e-mails de código)   |
| ID de login Google/Apple                                                  | Login social                                                                       | Sim                                                | Google/Apple, só na validação do login |
| Fuso horário                                                              | Virada do dia                                                                      | Sim                                                | Não                                    |
| Itens, checks, EXP, nível, conquistas, personagem                         | Funcionamento do jogo                                                              | Sim                                                | Não                                    |
| Horário do lembrete                                                       | Notificação local                                                                  | Sim                                                | Não (agendada no aparelho)             |
| Aparelhos conectados (nome do aparelho, datas de entrada e de último uso) | Lista de sessões da conta                                                          | Sim                                                | Não                                    |
| Meta, faixa etária e gênero (opcionais) e a escolha de receber lembretes  | Personalizar a experiência e estatísticas de uso; a pessoa pode pular as perguntas | Sim                                                | Não                                    |
| Aceite dos Termos (data e versão)                                         | Registro de consentimento                                                          | Sim                                                | Não                                    |
| Código de confirmação do e-mail                                           | Provar a posse do e-mail                                                           | Sim (guardado só como hash)                        | Não                                    |
| Contadores de tentativas (pedido e confirmação do código)                 | Frear abuso                                                                        | Não (só hash do e-mail)                            | Não                                    |
| Registros técnicos (requestId, erros, eventos de segurança)               | Diagnóstico e detecção de abuso                                                    | Sem e-mail ou token; IP com o último número oculto | Não                                    |
| Registro de erros do servidor web (IP completo, apagado em até 7 dias)    | Segurança                                                                          | Não                                                | Não                                    |

## O que o app **não** coleta

Localização, contatos, fotos, identificador de publicidade, rastreamento entre apps e anúncios.

## Seus direitos (LGPD)

- **Acesso e portabilidade:** Configurações › "Exportar meus dados" entrega um arquivo com tudo o que a conta guarda sobre a pessoa (perfil, itens, checks, progresso, conquistas), sem tokens. Até 3 pedidos por hora.
- **Exclusão:** Configurações › "Excluir conta" (veja abaixo).
- **Correção:** nome, fuso e lembrete podem ser alterados no app.
- **Sessões:** Configurações › "Aparelhos conectados" mostra onde a conta está aberta e permite encerrar uma ou todas.

## Exclusão de conta

`DELETE /v1/me` (Configurações › Excluir conta): pede o código recebido por e-mail (ou um novo login com Google/Apple). Nome, e-mail e identidades sociais são
apagados na hora, as sessões são encerradas e o restante é removido de vez em até 30 dias.
A página web pública de pedido de exclusão (a URL que as lojas pedem) é `/delete-account`, publicada no site do produto e também servida pela API (`GET /delete-account`): explica o caminho pelo app e, para quem está sem ele, o pedido por e-mail ao `LEGAL_CONTACT_EMAIL`. Pedido que chega por e-mail é atendido manualmente: confirmar que veio do e-mail da conta antes de excluir. Se um prazo ou um dado apagado mudar, a página muda junto (`apps/api/src/modules/legal/legal-page.ts`).

## Prazos de retenção

| Situação                                        | Prazo                                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| Conta excluída                                  | Dados pessoais na hora; o restante em até 30 dias                                  |
| Cadastro que nunca confirmou o e-mail           | Apagado em 7 dias                                                                  |
| Refresh token e código de confirmação expirados | Apagados 7 dias depois de expirar                                                  |
| Contadores de limite de tentativas              | Até 1 dia                                                                          |
| Backup do banco e do cofre de segredos          | Cópias criptografadas, mantidas por 7 dias e apagadas automaticamente até o 8º dia |
| Registro de erros do servidor com IP completo   | Apagado em até 7 dias                                                              |

## Incidente de segurança

Se houver incidente com dados pessoais, o responsável avisa as pessoas afetadas e a ANPD em prazo razoável, conforme a LGPD. O passo a passo interno fica fora do repositório.

## Onde os textos ficam

Os Termos de Uso e a Política de Privacidade são servidos pela própria API, em português: `GET /v1/legal/documents/:slug` (texto estruturado, que o app mostra) e `GET /legal/terms` e `GET /legal/privacy` (páginas HTML públicas; a segunda é a URL da política que as lojas pedem) e `GET /support` (página pública de suporte, a URL de suporte das lojas; o e-mail vem de `LEGAL_CONTACT_EMAIL`). O código dos textos está em `apps/api/src/modules/legal/`; mudou o texto, sobe `LEGAL_VERSION` em `packages/contracts`.

O site do produto publica as mesmas páginas (`/delete-account`, `/support`, `/legal/privacy` e `/legal/terms`) como arquivos estáticos gerados no build, a partir do mesmo código (`apps/web/legal-pages.ts`). Mudou o texto, o site é publicado de novo.

A faixa etária informada no app é um dado estatístico e opcional: a classificação etária de uso é a configurada na loja de aplicativos.

## Pendente antes das lojas

- Definir `LEGAL_CONTACT_EMAIL` nos ambientes hospedados (a seção de contato dos textos só aparece com ele) e conferir os textos com quem responde pelo produto.
