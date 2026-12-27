import {
  PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE,
  PERSONAL_TOKEN_SCOPES,
} from '@nextjourney/contracts';

import { escapeHtml, type PublicPage } from '../api/src/modules/legal/legal-page.js';

type Schema = {
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  const?: unknown;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  oneOf?: Schema[];
  anyOf?: Schema[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
};
type Operation = {
  summary?: string;
  'x-required-scopes'?: string[];
  parameters?: {
    name: string;
    in: string;
    required?: boolean;
    schema?: Schema;
    description?: string;
  }[];
  requestBody?: { content?: Record<string, { schema?: Schema }> };
  responses?: Record<
    string,
    { description?: string; content?: Record<string, { schema?: Schema }> }
  >;
};
export type OpenApiSpec = { paths: Record<string, Record<string, Operation>> };

/** Placeholder shown while the build has no `PUBLIC_API_URL`; never a real address. */
export const API_URL_PLACEHOLDER = 'https://ENDERECO-DA-API';

const SCOPE_TEXT: Record<(typeof PERSONAL_TOKEN_SCOPES)[number], string> = {
  'items:read': 'Ler suas tarefas, hábitos e diárias.',
  'items:write': 'Criar, alterar, excluir, ordenar e marcar itens como feitos.',
  'categories:read': 'Ler suas categorias.',
  'categories:write': 'Criar, alterar, excluir e ordenar categorias.',
  'progress:read': 'Ler histórico, conquistas, resumo da tela inicial e progresso das histórias.',
};

const code = (text: string): string => `<code>${escapeHtml(text)}</code>`;
const pre = (text: string): string => `<pre><code>${escapeHtml(text)}</code></pre>`;

function typeOf(schema: Schema): string {
  if (schema.const !== undefined) return `valor fixo ${JSON.stringify(schema.const)}`;
  if (schema.enum) return `um de ${schema.enum.map((value) => JSON.stringify(value)).join(', ')}`;
  const kind = Array.isArray(schema.type) ? schema.type.join(' ou ') : (schema.type ?? 'valor');
  if (kind === 'array') return `lista de ${schema.items ? typeOf(schema.items) : 'valores'}`;
  const named: Record<string, string> = {
    string: 'texto',
    integer: 'número inteiro',
    number: 'número',
    boolean: 'verdadeiro/falso',
    object: 'objeto',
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
  return parts.length ? `, ${parts.join(', ')}` : '';
}

/** A readable list of the fields of a schema, three levels deep at most. */
function describe(schema: Schema, depth = 0): string {
  const variants = schema.oneOf ?? schema.anyOf;
  if (variants && variants.length > 0) {
    const items = variants.map((variant) => `<li>${describe(variant, depth + 1)}</li>`).join('');
    return `<p>Uma destas formas:</p><ul>${items}</ul>`;
  }
  if (schema.type === 'array' && schema.items && schema.items.type === 'object') {
    return `<p>Lista de objetos com:</p>${describe(schema.items, depth + 1)}`;
  }
  if (schema.type !== 'object' || !schema.properties) return `<p>${escapeHtml(typeOf(schema))}</p>`;
  const required = new Set(schema.required ?? []);
  const rows = Object.entries(schema.properties).map(([name, field]) => {
    const expandable =
      field.type === 'object' ||
      field.oneOf !== undefined ||
      field.anyOf !== undefined ||
      (field.type === 'array' && field.items?.type === 'object');
    const nested = depth < 2 && expandable ? describe(field, depth + 1) : '';
    const flag = required.has(name) ? 'obrigatório' : 'opcional';
    return `<li>${code(name)}: ${escapeHtml(typeOf(field))}${escapeHtml(limits(field))} (${flag})${nested}</li>`;
  });
  return `<ul>${rows.join('')}</ul>`;
}

function operationHtml(method: string, path: string, operation: Operation): string {
  const scopes = (operation['x-required-scopes'] ?? []).map(code).join(', ');
  const parts = [
    `<h3>${code(`${method.toUpperCase()} ${path}`)}</h3>`,
    `<p>${escapeHtml(operation.summary ?? '')}</p>`,
    `<p>Escopo necessário: ${scopes}</p>`,
  ];
  const params = operation.parameters ?? [];
  if (params.length > 0) {
    const rows = params.map((param) => {
      const where = param.in === 'path' ? 'no caminho' : 'na consulta';
      const flag = param.required ? 'obrigatório' : 'opcional';
      const note = param.description ? ` — ${escapeHtml(param.description)}` : '';
      const type = param.schema ? `: ${escapeHtml(typeOf(param.schema))}` : '';
      return `<li>${code(param.name)}${type} (${where}, ${flag})${note}</li>`;
    });
    parts.push(`<p><strong>Parâmetros</strong></p><ul>${rows.join('')}</ul>`);
  }
  const body = operation.requestBody?.content?.['application/json']?.schema;
  if (body) parts.push(`<p><strong>Corpo (JSON)</strong></p>${describe(body)}`);
  const success = Object.entries(operation.responses ?? {}).find(([status]) =>
    status.startsWith('2'),
  );
  if (success) {
    const [status, response] = success;
    const schema = response.content?.['application/json']?.schema;
    parts.push(
      `<p><strong>Resposta ${escapeHtml(status)}</strong>${schema ? '' : ' (sem corpo)'}</p>`,
    );
    if (schema) parts.push(describe(schema));
  }
  return `<section class="route">${parts.join('')}</section>`;
}

/** The endpoint reference, one entry per operation of the public specification. */
export function referenceHtml(spec: OpenApiSpec): string {
  const order = ['get', 'post', 'put', 'patch', 'delete'];
  const entries: string[] = [];
  for (const path of Object.keys(spec.paths).sort()) {
    const methods = spec.paths[path] ?? {};
    for (const method of order.filter((candidate) => methods[candidate])) {
      entries.push(operationHtml(method, path, methods[method] as Operation));
    }
  }
  return entries.join('');
}

/**
 * The public developer page: how to get a token and call the API, with the reference generated
 * from the public OpenAPI specification. Plain HTML with no script: nothing here sends a request
 * to the API.
 */
export function developersPage(
  spec: OpenApiSpec,
  apiUrl: string = API_URL_PLACEHOLDER,
): PublicPage {
  const base = apiUrl.replace(/\/+$/, '').replace(/\/v1$/, '');
  const scopes = PERSONAL_TOKEN_SCOPES.map(
    (scope) => `<li>${code(scope)}: ${escapeHtml(SCOPE_TEXT[scope])}</li>`,
  ).join('');
  const read = `curl -H "Authorization: Bearer SEU_TOKEN" \\\n  ${base}/v1/items`;
  const write = [
    `curl -X POST ${base}/v1/items \\`,
    '  -H "Authorization: Bearer SEU_TOKEN" \\',
    '  -H "Content-Type: application/json" \\',
    `  -d '{"categoryId":"ID_DE_UMA_CATEGORIA","type":"todo","title":"Pagar a conta de luz","difficulty":"easy"}'`,
  ].join('\n');
  return {
    title: 'API para desenvolvedores',
    body: [
      '<h1>API do Next Journey</h1>',
      '<p class="meta">Para quem quer ler e atualizar os próprios dados do Next Journey em scripts e ferramentas.</p>',
      '<p><strong>Atenção:</strong> a tela de criação de tokens ainda não está disponível no aplicativo, então ainda não dá para obter um token. A API e esta documentação já estão prontas; a criação pelo aplicativo chega em uma próxima versão.</p>',
      '<h2>Como começar</h2>',
      '<ol>',
      '<li>Entre na sua conta no aplicativo do Next Journey.</li>',
      '<li>Crie um token de acesso pessoal, escolhendo os escopos e a validade.</li>',
      '<li>Copie o token na hora: ele aparece uma única vez e não dá para ver de novo.</li>',
      '<li>Envie o token no cabeçalho <code>Authorization: Bearer</code> em cada chamada.</li>',
      '<li>Se o token vazar ou não for mais necessário, revogue-o no aplicativo: ele para de funcionar na hora.</li>',
      '</ol>',
      '<h2>Primeira chamada</h2>',
      '<p>Ler os seus itens:</p>',
      pre(read),
      '<p>Criar um item (a lista de categorias vem de <code>GET /v1/categories</code>):</p>',
      pre(write),
      '<p>Trate o token como uma senha: não o publique, não o coloque em código versionado e crie um token por ferramenta.</p>',
      '<h2>Escopos</h2>',
      '<p>Um token só acessa o que os escopos dele permitem. Escrever não inclui ler: peça os dois quando precisar dos dois.</p>',
      `<ul>${scopes}</ul>`,
      '<p>Conta, sessões, criação e revogação de tokens e o login não aceitam token: só o aplicativo faz isso.</p>',
      '<h2>Limites e validade</h2>',
      '<ul>',
      `<li>${PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE} chamadas por minuto por token. Passou disso, a resposta é <code>429</code> com <code>RATE_LIMITED</code>.</li>`,
      '<li>Validade de 30, 90 (padrão) ou 365 dias. Não existe token sem validade.</li>',
      '<li>Até 10 tokens ativos por conta.</li>',
      '</ul>',
      '<h2>Erros</h2>',
      '<p>Todo erro vem neste formato:</p>',
      pre('{ "code": "INSUFFICIENT_SCOPE", "message": "...", "requestId": "..." }'),
      '<ul>',
      '<li><code>400</code> <code>VALIDATION_ERROR</code>: algum campo está inválido.</li>',
      '<li><code>401</code> <code>UNAUTHORIZED</code>: token ausente, inválido, expirado ou revogado.</li>',
      '<li><code>403</code> <code>INSUFFICIENT_SCOPE</code>: o token não tem o escopo que a rota exige.</li>',
      '<li><code>404</code> <code>NOT_FOUND</code>: o item ou a categoria não existe na sua conta.</li>',
      '<li><code>429</code> <code>RATE_LIMITED</code>: limite de chamadas por minuto.</li>',
      '</ul>',
      '<p>Ao pedir ajuda, informe o <code>requestId</code>.</p>',
      '<h2>Referência dos endpoints</h2>',
      `<p>Gerada da especificação OpenAPI pública: <a href="${escapeHtml(base)}/v1/openapi.json">${escapeHtml(base)}/v1/openapi.json</a>. Todos os caminhos começam em ${code(base)}.</p>`,
      referenceHtml(spec),
    ].join(''),
  };
}
