## Context

A API autentica com JWT de acesso (900 s) e refresh por família de aparelho (`docs/api/authentication-and-sessions.md`). O `JwtAuthGuard` global protege tudo, exceto rotas marcadas como públicas. O Swagger fica em `/docs` apenas fora de produção. Contratos entre API, app e site vivem em `packages/contracts`.

## Goals / Non-Goals

**Goals:**

- Permitir que a própria pessoa integre ferramentas à conta dela com credencial revogável e de escopo mínimo.
- Publicar a especificação e um guia sem abrir a interface interativa em produção.

**Non-Goals:**

- Acesso de terceiros em nome de outras pessoas (OAuth), cliente MCP, webhooks.

## Decisions

1. **Token pessoal opaco, não JWT.** Formato `nj_pat_<id>.<segredo>`, segredo aleatório de 32 bytes. Só o `sha256` do segredo é guardado, comparado em tempo constante. Opaco permite revogar na hora e consultar último uso. Alternativa descartada: JWT de longa duração, que não se revoga sem lista de bloqueio.
2. **Negar por padrão.** O guard reconhece o prefixo `nj_pat_`, carrega o token e só deixa passar quando a rota tem o decorador `@Scopes(...)` com todos os escopos exigidos presentes no token. Rota sem decorador responde `403` para token. Assim, rota nova nunca fica exposta por esquecimento.
3. **Escopos iniciais:** `items:read`, `items:write`, `categories:read`, `categories:write`, `progress:read` (histórico, conquistas, home e progresso de histórias). Escrita não implica leitura; quem precisa dos dois pede os dois.
4. **Gestão só com sessão do app.** Criar, listar e revogar tokens exige JWT de sessão, nunca PAT. Limite de 10 tokens ativos por conta.
5. **Validade obrigatória.** 30, 90 (padrão) ou 365 dias; sem token eterno. Expirado se comporta como revogado.
6. **Limite por token:** 60 requisições por minuto por token (mesmo mecanismo de limite já usado, com chave pelo id do token), além do limite por IP existente. Excesso responde `429`.
7. **Último uso:** atualizado no máximo uma vez por minuto por token, para não escrever no banco a cada requisição.
8. **Eventos de segurança:** criação, revogação e uso recusado por escopo entram no serviço de eventos de segurança já existente, sem registrar o segredo.
9. **Especificação pública:** o documento OpenAPI gerado pelo Nest é filtrado para as rotas com `@Scopes` e servido em produção em uma rota pública de só leitura. A interface interativa do Swagger continua desligada em produção.
10. **Documentação:** página `/developers` no site, com texto estático e link para a especificação; guia técnico em `docs/api/` e um ADR registrando as decisões 1, 2 e 4.

## Risks / Trade-offs

- **Token de longa duração é um alvo novo.** Mitigações: hash no banco, validade, escopos mínimos, prefixo detectável por varredores, revogação imediata e limite por token.
- **Esquecer o decorador numa rota nova** continua seguro (recusa), mas um teste percorre todas as rotas e falha se uma rota sensível (conta, sessões, autenticação) ganhar escopo.
- **Contrato público** passa a ter compatibilidade a manter; mudanças incompatíveis exigem nova versão (`/v2`).
- **Escrita do último uso** pode atrasar sob carga; é tolerável por ser informativo.

## Migration Plan

1. Migração aditiva (tabela nova), sem alterar tabelas existentes.
2. Publicar API com o guard novo e nenhuma rota liberada; confirmar que nada muda para o app.
3. Liberar rotas por escopo, uma área por vez, com teste e2e por rota.
4. Publicar tela no app e página de documentação.

Reversão: remover o prefixo do guard e revogar todos os tokens; a tabela fica sem uso e pode ser removida depois.

## Open Questions

- Mostrar o último IP de uso do token? Hoje a API não guarda IP em claro; a proposta é não guardar.
