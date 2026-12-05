## Context

O app já usa React Query, AsyncStorage, NetInfo e expo-file-system, e tem fila persistida de marcações (`features/offline`). Não há biblioteca de áudio.

## Goals / Non-Goals

**Goals:** música leve para o pacote do app; leitura offline opcional; evolução em duas etapas independentes.

**Non-Goals:** primeiro acesso offline; progressão calculada no aparelho.

## Decisions

- **Áudio com `expo-audio`**, alinhado ao SDK em uso (confirmar compatibilidade ao iniciar).
- **Baixar para arquivo e tocar local**, em vez de repetir pela rede: menos dados e emenda melhor.
- **Efeitos embutidos no app** (AAC mono, cerca de 65 KB no total) gerados por síntese própria; sem streaming.
- **Tema padrão dentro do pacote** (toca já na primeira abertura); as faixas das histórias por download.
- **Hospedagem:** arquivos estáticos por HTTPS na infraestrutura atual, ambientes de desenvolvimento e produção separados; o manifesto traz o endereço completo de cada faixa, para poder mudar de lugar sem publicar o app.
- **Compressão:** música em AAC estéreo a 96 kb/s (o tema caiu para cerca de 1,6 MB), sempre a partir do arquivo de maior qualidade.
- **Manifesto versionado** das faixas (nome, versão, tamanho, hash) para trocar músicas sem publicar o app e validar o download.
- **Persistir as consultas do React Query** apenas com a opção ativa, com chave por usuário.
- **Etapa 2 reaproveita a ideia de id gerado no aparelho** para envio idempotente; regra de conflito a decidir antes de começar.

## Direitos de uso (conferido em 05/12/2026)

- Músicas geradas no Google Flow Music com o plano Plus, cuja ajuda oficial lista direitos de uso comercial.
- Os termos do Google não reivindicam a propriedade do conteúdo gerado; a responsabilidade pelo uso é de quem gera, sem garantia de exclusividade.
- É proibido apresentar o conteúdo como criado só por pessoas: creditar como gerado por IA.
- A política de uso proibido de IA generativa muda em 05/01/2027: reler antes de publicar depois disso.
- Efeitos sonoros: síntese própria, sem material de terceiros.

## Risks / Trade-offs

- [Emenda audível no loop] → ajustar as faixas na produção e testar nos dois sistemas.
- [Direitos de uso das músicas] → confirmar os termos antes de incluir qualquer faixa.
- [Sessão expirada sem rede] → investigar o fluxo de abertura antes da etapa 1.
- [Dados antigos na tela] → aviso de offline e atualização ao reconectar.
- [Conflitos na etapa 2] → proposta própria de contrato antes de implementar.

## Migration Plan

Entrega em versão futura; "Usar offline" desligada por padrão e música ligada em volume baixo. Etapa 2 só depois da etapa 1 em uso.

## Open Questions

- Regra de conflito da etapa 2.
