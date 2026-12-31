// The public API documentation of the site (/developers and its pages): start, authentication,
// route index, one page per route, errors and the specification. Everything about the routes comes
// from the public OpenAPI specification (spec.ts); the pages are static HTML. The only script
// (docs-client.ts, on the route pages) filters the index and copies examples; without it the
// pages still show everything. Nothing here sends a request to the API.
import {
  PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE,
  PERSONAL_TOKEN_SCOPES,
} from '@nextjourney/contracts';

import { escapeHtml } from '../../api/src/modules/legal/legal-page.js';
import { FRAME_ASSETS, siteFooter, siteHead } from '../public-page-frame';
import {
  allRoutes,
  API_URL_PLACEHOLDER,
  curlExample,
  type OpenApiSpec,
  type Parameter,
  type Resource,
  resources,
  type Route,
  routeErrors,
  type Schema,
  successExample,
} from './spec';

/** Path of the client script, written by the site build next to the pages. */
export const DOCS_SCRIPT = 'developers/docs.js';

const SCOPE_TEXT: Record<(typeof PERSONAL_TOKEN_SCOPES)[number], string> = {
  'items:read': 'Ler suas diárias, tarefas e hábitos.',
  'items:write': 'Criar, alterar, excluir, ordenar e marcar itens como feitos.',
  'categories:read': 'Ler suas categorias.',
  'categories:write': 'Criar, alterar, excluir e ordenar categorias.',
  'progress:read': 'Ler histórico, conquistas, resumo da tela inicial e progresso das histórias.',
};

/** Portuguese text of the parameters the specification describes in English. */
const PARAM_TEXT: Record<string, string> = {
  id: 'Identificador do registro.',
  checkId: 'Identificador da marcação, o mesmo enviado ao marcar.',
  slug: 'Identificador da história no catálogo.',
  type: 'daily, todo ou habit.',
  date: 'Dia local, no formato AAAA-MM-DD.',
  before: 'Cursor da página anterior: a data da última marcação recebida.',
  limit: 'Quantos registros por página.',
  moveTo: 'Categoria que recebe os itens da categoria excluída.',
};

const TABS = [
  { path: 'developers', label: 'Início' },
  { path: 'developers/authentication', label: 'Autenticação' },
  { path: 'developers/routes', label: 'Rotas' },
  { path: 'developers/errors', label: 'Erros' },
  { path: 'developers/specification', label: 'Especificação' },
] as const;

const code = (text: string): string => `<code>${escapeHtml(text)}</code>`;
const chip = (scope: string): string => `<span class="scope">${escapeHtml(scope)}</span>`;
const method = (name: string): string =>
  `<span class="method ${name === 'get' ? 'read' : 'write'}">${escapeHtml(name.toUpperCase())}</span>`;
const card = (title: string, body: string): string =>
  `<div class="card"><h3>${title}</h3>${body}</div>`;
const buttons = (...links: [string, string, boolean?][]): string =>
  `<p class="actions">${links
    .map(
      ([href, label, primary]) =>
        `<a class="button${primary ? '' : ' outline'}" href="/${href}">${label}</a>`,
    )
    .join('')}</p>`;
const copyable = (id: string, text: string): string =>
  `<pre id="${id}"><code>${escapeHtml(text)}</code></pre>` +
  `<p class="copy" hidden><button type="button" class="button outline" data-copy="${id}">Copiar exemplo</button><span class="copied" role="status"></span></p>`;

function typeOf(schema: Schema): string {
  if (schema.const !== undefined) return `valor fixo ${JSON.stringify(schema.const)}`;
  if (schema.enum) return `um de ${schema.enum.map((value) => JSON.stringify(value)).join(', ')}`;
  const variants = schema.oneOf ?? schema.anyOf;
  if (variants) return variants.map(typeOf).join(' ou ');
  const kind = Array.isArray(schema.type) ? schema.type.join(' ou ') : (schema.type ?? 'valor');
  if (kind === 'array') return `lista de ${schema.items ? typeOf(schema.items) : 'valores'}`;
  const named: Record<string, string> = {
    string: 'texto',
    integer: 'número inteiro',
    number: 'número',
    boolean: 'verdadeiro/falso',
    object: 'objeto',
    null: 'nulo',
  };
  const base = named[kind] ?? kind;
  return schema.format && kind === 'string' ? `${base} (${schema.format})` : base;
}

function limits(schema: Schema): string {
  const parts: string[] = [];
  if (schema.minLength !== undefined) parts.push(`mín. ${schema.minLength} caracteres`);
  if (schema.maxLength !== undefined) parts.push(`máx. ${schema.maxLength} caracteres`);
  if (schema.minimum !== undefined && schema.minimum > -1e15) parts.push(`mín. ${schema.minimum}`);
  if (schema.maximum !== undefined && schema.maximum < 1e15) parts.push(`máx. ${schema.maximum}`);
  if (schema.default !== undefined) parts.push(`padrão ${JSON.stringify(schema.default)}`);
  return parts.length ? `, ${parts.join(', ')}` : '';
}

/** A readable list of the fields of a schema, three levels deep at most. */
function describe(schema: Schema, depth = 0): string {
  const variants = schema.oneOf ?? schema.anyOf;
  const real = variants?.filter((variant) => variant.type !== 'null') ?? [];
  if (variants && real.length === 1 && real[0]) return describe(real[0], depth);
  if (variants && variants.length > 0) {
    return `<p>Uma destas formas:</p><ul>${variants.map((variant) => `<li>${describe(variant, depth + 1)}</li>`).join('')}</ul>`;
  }
  if (schema.type === 'array' && schema.items?.type === 'object') {
    return `<p>Lista de objetos com:</p>${describe(schema.items, depth + 1)}`;
  }
  if (schema.type !== 'object' || !schema.properties) return `<p>${escapeHtml(typeOf(schema))}</p>`;
  const required = new Set(schema.required ?? []);
  const rows = Object.entries(schema.properties).map(([name, field]) => {
    const expandable =
      field.type === 'object' ||
      (field.oneOf ?? field.anyOf)?.some((variant) => variant.type === 'object') ||
      (field.type === 'array' && field.items?.type === 'object');
    const nested = depth < 2 && expandable ? describe(field, depth + 1) : '';
    const flag = required.has(name) ? 'obrigatório' : 'opcional';
    return `<li>${code(name)}: ${escapeHtml(typeOf(field))}${escapeHtml(limits(field))} (${flag})${nested}</li>`;
  });
  return `<ul class="fields">${rows.join('')}</ul>`;
}

function table(head: string[], rows: string[][]): string {
  const th = head.map((cell) => `<th scope="col">${cell}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="table"><table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function routeRow(route: Route): string {
  const words =
    `${route.method} ${route.path} ${route.scopes.join(' ')} ${route.summary}`.toLowerCase();
  return [
    `<li data-route="${escapeHtml(words)}"><a class="route" href="/developers/routes/${route.slug}">`,
    method(route.method),
    `<span class="path">${escapeHtml(route.path)}</span>`,
    route.scopes.map(chip).join(''),
    `<span class="summary">${escapeHtml(route.summary)}</span>`,
    '</a></li>',
  ].join('');
}

const plural = (count: number): string => `${count} ${count === 1 ? 'rota' : 'rotas'}`;

type Page = { path: string; title: string; tab: string; body: string; script?: boolean };

function startPage(spec: OpenApiSpec, base: string): Page {
  const groups = resources(spec);
  const resourceCards = groups
    .map((group) => {
      const scopes = [...new Set(group.routes.flatMap((route) => route.scopes))];
      const first = group.routes[0];
      return `<a class="card link" href="/developers/routes#${group.id}"><h3>${escapeHtml(group.name)} · ${plural(group.routes.length)}</h3><p>${escapeHtml(group.text)}</p><p>Escopos: ${scopes.map(chip).join(' ')}</p>${first ? `<p class="muted">${escapeHtml(`${first.method.toUpperCase()} ${first.path}`)}</p>` : ''}</a>`;
    })
    .join('');
  return {
    path: 'developers',
    title: 'Documentação da API',
    tab: 'developers',
    body: [
      '<h1>Documentação da API pública</h1>',
      '<p class="lead">Use o token pessoal para ler e atualizar suas tarefas, hábitos e progresso fora do app, em scripts e ferramentas suas. Comece pelo token: ele é a porta de entrada de todas as chamadas.</p>',
      buttons(
        ['developers/authentication', 'Começar pelo token', true],
        ['developers/routes', 'Ver as rotas'],
      ),
      '<div class="grid three">',
      card(
        'Base das chamadas',
        `<pre><code>${escapeHtml(base)}/v1</code></pre><p>Todas as rotas desta documentação começam por esta base.</p>`,
      ),
      card(
        'Especificação',
        `<p>A página nasce de ${code('/v1/openapi.json')}, não da documentação interna. Se a especificação muda, a página muda junto.</p><p><a href="/developers/specification">Abrir especificação</a></p>`,
      ),
      card(
        'O que você encontra',
        '<p>Rotas agrupadas por recurso, o escopo de cada rota, exemplos de requisição e resposta e a lista de erros.</p>',
      ),
      '</div>',
      '<h2>Como navegar</h2>',
      '<div class="grid two">',
      card(
        '1 · Índice de rotas',
        '<p>Busque pelo nome da rota ou pelo recurso e veja o escopo que cada uma exige.</p>',
      ),
      card(
        '2 · Detalhe da rota',
        '<p>Abra uma rota para ver parâmetros, exemplos de requisição e resposta e os erros dela.</p>',
      ),
      '</div>',
      '<h2>Rotas por recurso</h2>',
      `<div class="grid resources">${resourceCards}</div>`,
    ].join(''),
  };
}

function authenticationPage(spec: OpenApiSpec, base: string): Page {
  const home = allRoutes(spec).find((route) => route.method === 'get' && route.path === '/v1/home');
  const example = home ?? allRoutes(spec)[0];
  const scopeRows = PERSONAL_TOKEN_SCOPES.map((scope) => [
    chip(scope),
    escapeHtml(SCOPE_TEXT[scope]),
  ]);
  return {
    path: 'developers/authentication',
    title: 'Autenticação e token pessoal',
    tab: 'developers/authentication',
    body: [
      '<h1>Autenticação e token pessoal</h1>',
      '<p class="lead">Gere o token no app e envie em toda chamada. Sem token, a API responde com erro 401.</p>',
      '<div class="grid three">',
      card(
        '1 · Gere no app',
        '<p>No app, abra Configurações e escolha Tokens de acesso. Dê um nome, escolha os escopos e a validade e copie o token na hora: ele aparece uma única vez.</p><p class="muted">A tela de tokens chega na próxima versão do app nas lojas.</p>',
      ),
      card(
        '2 · Guarde como senha',
        '<p>O token dá acesso aos seus dados. Não compartilhe, não coloque em código versionado e crie um token por ferramenta. Se vazar, revogue no app: ele para de funcionar na hora.</p>',
      ),
      card(
        '3 · Envie no cabeçalho',
        `<p>Em toda chamada, envie o cabeçalho ${code('Authorization')} com o prefixo ${code('Bearer')} e o token.</p><p>${code('Authorization: Bearer nj_pat_...')}</p>`,
      ),
      '</div>',
      example
        ? `<h2>Exemplo de requisição · ${escapeHtml(`${example.method.toUpperCase()} ${example.path}`)}</h2><p>Escopo: ${example.scopes.map(chip).join(' ')}</p>${copyable('auth-example', curlExample(example, base))}`
        : '',
      '<h2>Escopos</h2>',
      '<p>Um token só acessa o que os escopos dele permitem. Escrever não inclui ler: peça os dois quando precisar dos dois.</p>',
      table(['Escopo', 'O que permite'], scopeRows),
      '<h2>Limites e validade</h2>',
      '<ul>',
      `<li>${PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE} chamadas por minuto por token. Passou disso, a resposta é ${code('429')} com ${code('RATE_LIMITED')}.</li>`,
      '<li>Validade de 30, 90 (padrão) ou 365 dias. Não existe token sem validade.</li>',
      '<li>Até 10 tokens ativos por conta.</li>',
      '<li>Conta, sessões, criação e revogação de tokens e o login não aceitam token: só o app faz isso.</li>',
      '</ul>',
      buttons(
        [`developers/routes/${example?.slug ?? ''}`, 'Ver uma rota com exemplo', true],
        ['developers', 'Voltar ao início'],
      ),
    ].join(''),
    script: true,
  };
}

function routesPage(spec: OpenApiSpec): Page {
  const groups = resources(spec);
  const total = groups.reduce((sum, group) => sum + group.routes.length, 0);
  const popular = ['get /v1/items', 'get /v1/home', 'get /v1/categories', 'get /v1/stories'];
  const popularRows = allRoutes(spec)
    .filter((route) => popular.includes(`${route.method} ${route.path}`))
    .map(routeRow)
    .join('');
  return {
    path: 'developers/routes',
    title: 'Índice de rotas',
    tab: 'developers/routes',
    body: [
      '<h1>Índice de rotas</h1>',
      '<p class="lead">Busque pelo nome da rota ou pelo recurso. Cada rota mostra o escopo que o token precisa ter.</p>',
      '<form class="search" role="search" hidden>',
      '<label for="route-search">Buscar rota</label>',
      '<div class="search-row"><input id="route-search" name="q" type="search" autocomplete="off" aria-describedby="route-search-hint"><button class="button" type="submit">Buscar</button></div>',
      '<p id="route-search-hint" class="muted">Busca em rotas, escopos e descrições.</p>',
      '</form>',
      `<h2 id="routes-count" data-total="${total}">Todas as rotas (${total}) · por recurso</h2>`,
      '<div class="empty" hidden>',
      '<p>Nenhuma rota encontrada para <strong class="term"></strong>. Confira a grafia ou limpe a busca para ver todas as rotas.</p>',
      '<p class="actions"><button type="button" class="button" data-clear>Limpar busca</button></p>',
      `<h3>Rotas mais buscadas</h3><ul class="routes">${popularRows}</ul>`,
      '</div>',
      ...groups.map(
        (group) =>
          `<section class="group" id="${group.id}"><h3>${escapeHtml(group.name)} · ${plural(group.routes.length)}</h3><ul class="routes">${group.routes.map(routeRow).join('')}</ul></section>`,
      ),
    ].join(''),
    script: true,
  };
}

function parameterRows(params: Parameter[]): string[][] {
  return params.map((param) => [
    code(param.name),
    param.in === 'path' ? 'caminho' : 'consulta',
    escapeHtml(param.schema ? `${typeOf(param.schema)}${limits(param.schema)}` : 'texto'),
    param.required ? 'sim' : 'não',
    escapeHtml(PARAM_TEXT[param.name] ?? param.description ?? ''),
  ]);
}

function routePage(route: Route, group: Resource, base: string): Page {
  const params = route.operation.parameters ?? [];
  const body = route.operation.requestBody?.content?.['application/json']?.schema;
  const success = successExample(route);
  const errors = routeErrors(route).map((error) => [
    code(error.status),
    code(error.code),
    escapeHtml(error.text),
  ]);
  const label = `${route.method.toUpperCase()} ${route.path}`;
  return {
    path: `developers/routes/${route.slug}`,
    title: label,
    tab: 'developers/routes',
    body: [
      `<nav class="crumbs" aria-label="Você está em"><a href="/developers/routes">Rotas</a> › <a href="/developers/routes#${group.id}">${escapeHtml(group.name)}</a></nav>`,
      `<h1 class="route-title">${method(route.method)}<span>${escapeHtml(route.path)}</span>${route.scopes.map(chip).join('')}</h1>`,
      `<p class="lead">${escapeHtml(route.summary)}.</p>`,
      '<div class="grid two align-top">',
      `<div><h2>Parâmetros</h2>${params.length ? table(['Parâmetro', 'Onde', 'Tipo', 'Obrigatório', 'Descrição'], parameterRows(params)) : '<p class="muted">Esta rota não tem parâmetros.</p>'}${body ? `<h2>Corpo (JSON)</h2>${describe(body)}` : ''}</div>`,
      `<div><h2>Erros desta rota</h2>${table(['Status', 'Código', 'Significado'], errors)}</div>`,
      '</div>',
      '<div class="grid two align-top">',
      `<div><h2>Exemplo de requisição</h2>${copyable('request-example', curlExample(route, base))}</div>`,
      `<div><h2>Exemplo de resposta · ${escapeHtml(success.status)}</h2>${success.body ? copyable('response-example', success.body) : '<p class="muted">Resposta sem corpo.</p>'}</div>`,
      '</div>',
      '<p class="muted">Os valores dos exemplos são ilustrativos: troque SEU_TOKEN e os identificadores em maiúsculas pelos seus.</p>',
      buttons(
        ['developers/errors', 'Ver todos os erros'],
        ['developers/routes', 'Voltar ao índice de rotas'],
      ),
    ].join(''),
    script: true,
  };
}

function errorsPage(): Page {
  const rows = [
    [
      '400',
      'VALIDATION_ERROR',
      'Pedido malformado: algum campo ou parâmetro está inválido.',
      'Confira os campos e tente de novo.',
    ],
    [
      '401',
      'UNAUTHORIZED',
      'Token ausente, inválido, expirado ou revogado.',
      'Gere um token novo no app.',
    ],
    [
      '403',
      'INSUFFICIENT_SCOPE',
      'O token não tem o escopo que a rota exige.',
      'Use um token com o escopo da rota.',
    ],
    [
      '404',
      'NOT_FOUND',
      'O item ou a categoria não existe na sua conta.',
      'Confira o identificador do caminho.',
    ],
    [
      '429',
      'RATE_LIMITED',
      `Passou de ${PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE} chamadas por minuto com o token.`,
      'Espere um minuto e tente de novo.',
    ],
    [
      '500',
      'INTERNAL_ERROR',
      'Falha inesperada do servidor.',
      'Tente de novo; se continuar, fale com o suporte informando o requestId.',
    ],
  ].map(([status, errorCode, meaning, action]) => [
    code(status ?? ''),
    code(errorCode ?? ''),
    escapeHtml(meaning ?? ''),
    escapeHtml(action ?? ''),
  ]);
  return {
    path: 'developers/errors',
    title: 'Erros da API',
    tab: 'developers/errors',
    body: [
      '<h1>Erros da API</h1>',
      '<p class="lead">Toda resposta de erro usa o mesmo formato: um código estável, uma mensagem curta e o identificador do pedido.</p>',
      '<h2>Formato da resposta de erro</h2>',
      `<pre><code>${escapeHtml(JSON.stringify({ code: 'INSUFFICIENT_SCOPE', message: 'Escopo insuficiente', requestId: 'b1f0c2d4-...' }, null, 2))}</code></pre>`,
      `<p>Ao pedir ajuda, informe o ${code('requestId')}: com ele dá para achar o seu pedido.</p>`,
      '<h2>Códigos</h2>',
      table(['Status', 'Código', 'Significado', 'O que fazer'], rows),
      buttons(
        ['developers/routes', 'Voltar ao índice de rotas', true],
        ['developers/authentication', 'Ver autenticação'],
      ),
    ].join(''),
  };
}

function specificationPage(spec: OpenApiSpec, base: string): Page {
  const routes = allRoutes(spec);
  const scopes = [...new Set(routes.flatMap((route) => route.scopes))];
  const url = `${base}/v1/openapi.json`;
  return {
    path: 'developers/specification',
    title: 'Especificação pública',
    tab: 'developers/specification',
    body: [
      '<h1>Especificação pública</h1>',
      `<p class="lead">A documentação nasce de ${code('/v1/openapi.json')}, a fonte única. Se a especificação muda, as páginas mudam junto.</p>`,
      '<div class="grid three">',
      card(
        'Fonte única',
        `<p>Toda rota, escopo e exemplo destas páginas vem da especificação OpenAPI pública, que a API serve sem autenticação.</p><p><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`,
      ),
      card(
        'O que a especificação mostra',
        `<p>${routes.length} operações em ${resources(spec).length} recursos e ${scopes.length} escopos: ${scopes.map(chip).join(' ')}</p>`,
      ),
      card(
        'O que fica fora',
        '<p>Rotas que não aceitam token (conta, sessões, tokens e login) e a documentação interna. Só entra aqui o que o token pessoal pode usar.</p>',
      ),
      '</div>',
      '<p>Use o arquivo para gerar um cliente ou importar a API em ferramentas como Bruno, Insomnia ou Postman.</p>',
      buttons(['developers/routes', 'Ver as rotas', true], ['developers', 'Voltar ao início']),
    ].join(''),
  };
}

/** Styles of the documentation pages, on top of the shared tokens of the site. */
const DOCS_STYLE = `
.docs-top{border-bottom:2px solid rgb(124 58 237/.45);background:#0f2d52}
.docs-top .wrap{width:min(1360px,100% - 32px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:12px 0}
.docs-top .brand span small{display:block;color:var(--muted);font:400 13px system-ui,sans-serif}
.tabs{display:flex;flex-wrap:wrap;gap:6px}
.tabs a{border:2px solid transparent;border-radius:8px;padding:6px 14px;color:var(--muted);font:500 15px/1.35 var(--pixel);text-decoration:none}
.tabs a:hover{color:var(--text);background:rgb(124 58 237/.18)}
.tabs a[aria-current]{border-color:var(--primary-light);background:#2e1f5e;color:var(--text)}
.docs{display:grid;grid-template-columns:240px minmax(0,1fr);gap:20px;align-items:start;width:min(1360px,100% - 32px);margin:24px auto 48px}
.docs>*{min-width:0}
.panel{border:2px solid var(--primary);border-radius:10px;background:var(--surface);box-shadow:4px 4px 0 var(--primary-dark)}
.side{padding:16px;position:sticky;top:16px}
.side h2{margin:4px 0 10px;font:700 15px var(--pixel)}
.side nav{display:flex;flex-direction:column;gap:6px}
.side nav a{border:2px solid transparent;border-radius:8px;padding:8px 12px;color:var(--muted);font:500 15px var(--pixel);text-decoration:none}
.side nav a:hover{color:var(--text)}
.side nav a[aria-current]{border-color:var(--primary-light);background:#2e1f5e;color:var(--text);box-shadow:3px 3px 0 var(--primary-dark)}
.note{margin-top:14px;border:2px solid var(--primary);border-radius:8px;padding:12px;box-shadow:3px 3px 0 var(--primary-dark)}
.note h3{margin:0 0 6px;font:700 14px/1.4 var(--pixel)}
.note p{margin:0;color:var(--muted);font-size:14px}
.content{padding:24px clamp(16px,3vw,28px)}
.content h1{margin:0 0 8px;color:var(--gold);font:700 clamp(24px,3vw,30px)/1.25 var(--pixel)}
.content h2{margin:24px 0 10px;font:700 16px/1.4 var(--pixel)}
.content h3{margin:0 0 6px;font:700 15px/1.4 var(--pixel)}
.lead{margin:0 0 16px;color:var(--muted)}
.muted{color:var(--muted);font-size:14px}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin:18px 0 6px}
.grid{display:grid;gap:16px;margin:16px 0}
.grid>*{min-width:0}
.grid.three{grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))}
.grid.two{grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))}
.grid.resources{grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))}
.grid.align-top{grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr));align-items:start}
.grid.align-top h2:first-child{margin-top:0}
.card{border:2px solid var(--primary);border-radius:8px;background:var(--surface);box-shadow:3px 3px 0 var(--primary-dark);padding:14px 16px}
.card p{margin:6px 0;color:var(--muted)}
.card.link{color:inherit;text-decoration:none}
.card.link:hover{border-color:var(--primary-light)}
.content pre{overflow-x:auto;margin:0;border:2px solid var(--primary);border-radius:8px;background:var(--sunken);box-shadow:3px 3px 0 var(--primary-dark);padding:12px 14px;font-size:14px;line-height:1.5}
.content code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em;overflow-wrap:anywhere}
.content pre code{overflow-wrap:normal;white-space:pre}
.scope{display:inline-block;margin:2px 4px 2px 0;border-radius:999px;background:#2e1f5e;padding:2px 10px;color:var(--primary-light);font:500 13px/1.5 var(--pixel);white-space:nowrap}
.method{display:inline-block;min-width:58px;border:2px solid var(--primary-light);border-radius:6px;box-shadow:2px 2px 0 var(--primary-dark);padding:1px 8px;color:var(--text);font:700 13px/1.6 var(--pixel);text-align:center}
.method.read{border-color:#22c55e;background:#123327;box-shadow:2px 2px 0 #14532d}
.routes{margin:0 0 12px;padding:0;list-style:none}
.routes li{margin:0 0 10px}
.route{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border:2px solid var(--primary);border-radius:8px;background:var(--surface);box-shadow:0 4px 0 var(--primary-dark);padding:10px 14px;color:var(--text);text-decoration:none}
.route:hover,.route:focus-visible{border-color:var(--primary-light)}
.route .summary{color:var(--muted);font-size:15px}
.route-title{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.route-title span:not(.method):not(.scope){overflow-wrap:anywhere}
.crumbs{margin-bottom:8px;color:var(--muted);font-size:14px}
.crumbs a{color:var(--muted)}
.table{overflow-x:auto;border:2px solid var(--primary);border-radius:8px}
.table table{width:100%;border-collapse:collapse;font-size:15px}
.table th{background:var(--sunken);color:var(--muted);font-weight:500;text-align:left}
.table th,.table td{padding:10px 14px;vertical-align:top}
.table tr+tr td{border-top:1px solid var(--line)}
.table code{overflow-wrap:normal;white-space:nowrap}
.fields{padding-left:20px}
.fields li{margin:6px 0}
.search label{display:block;margin-bottom:8px;font:700 15px var(--pixel)}
.search-row{display:flex;gap:12px}
.search input{flex:1;min-width:0;border:2px solid var(--primary);border-radius:8px;background:var(--sunken);padding:10px 14px;color:var(--text);font:16px system-ui,sans-serif}
.search input:focus-visible{outline:2px solid var(--primary-light);outline-offset:2px}
.copy{display:flex;align-items:center;gap:12px;margin:12px 0 0}
.copied{color:#22c55e;font:500 14px var(--pixel)}
.copied.error{color:var(--danger)}
@media (max-width:900px){.docs{grid-template-columns:minmax(0,1fr)}.side{position:static;order:2}.side>h2,.side>nav{display:none}.note{margin-top:0}}
@media (max-width:560px){.search-row{flex-direction:column}.docs-top .tabs{width:100%}}
`;

function renderDocsPage(page: Page, contactEmail: string): string {
  const tabs = TABS.map(
    (tab) =>
      `<a href="/${tab.path}"${tab.path === page.tab ? ' aria-current="page"' : ''}>${tab.label}</a>`,
  ).join('');
  return [
    siteHead(page.title, DOCS_STYLE),
    '<body>',
    '<header class="docs-top"><div class="wrap">',
    `<a class="brand" href="/"><img src="/${FRAME_ASSETS.logo}" alt="" width="36" height="36"><span>Next Journey<small>Documentação da API</small></span></a>`,
    `<nav class="tabs" aria-label="Documentação">${tabs}</nav>`,
    '</div></header>',
    '<div class="docs">',
    '<aside class="panel side">',
    `<h2>Documentação</h2><nav aria-label="Seções">${tabs}</nav>`,
    '<div class="note"><h3>Só rotas com escopo de token</h3><p>Esta documentação mostra apenas as rotas que aceitam o token pessoal. As demais ficam fora daqui.</p></div>',
    '</aside>',
    `<main class="panel content">${page.body}</main>`,
    '</div>',
    siteFooter('developers', contactEmail),
    page.script ? `<script src="/${DOCS_SCRIPT}" defer></script>` : '',
    '</body>',
    '</html>',
  ].join('');
}

/** Every page of the documentation, by path, ready to be written as `<path>/index.html`. */
export function apiDocsPages(
  spec: OpenApiSpec,
  contactEmail: string,
  apiUrl: string = API_URL_PLACEHOLDER,
): Record<string, string> {
  const base = apiUrl.replace(/\/+$/, '').replace(/\/v1$/, '');
  const groups = resources(spec);
  const pages: Page[] = [
    startPage(spec, base),
    authenticationPage(spec, base),
    routesPage(spec),
    ...groups.flatMap((group) => group.routes.map((route) => routePage(route, group, base))),
    errorsPage(),
    specificationPage(spec, base),
  ];
  return Object.fromEntries(pages.map((page) => [page.path, renderDocsPage(page, contactEmail)]));
}
