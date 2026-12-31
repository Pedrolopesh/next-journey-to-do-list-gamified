// Reads the public OpenAPI specification (apps/api/openapi/public.json) into what the documentation
// pages show: operations grouped by resource, the errors of each route and example requests and
// answers built from the schemas. Nothing here is written by hand per route.
import { PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE } from '@nextjourney/contracts';

export type Schema = {
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  const?: unknown;
  default?: unknown;
  description?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  oneOf?: Schema[];
  anyOf?: Schema[];
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  minLength?: number;
  maxLength?: number;
  $ref?: string;
};
export type Parameter = {
  name: string;
  in: string;
  required?: boolean;
  schema?: Schema;
  description?: string;
};
export type Operation = {
  summary?: string;
  'x-required-scopes'?: string[];
  parameters?: Parameter[];
  requestBody?: { content?: Record<string, { schema?: Schema }> };
  responses?: Record<
    string,
    { description?: string; content?: Record<string, { schema?: Schema }> }
  >;
};
export type OpenApiSpec = { paths: Record<string, Record<string, Operation>> };

/** Placeholder shown while the build has no `PUBLIC_API_URL`; never a real address. */
export const API_URL_PLACEHOLDER = 'https://ENDERECO-DA-API';

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

/** Resources in the order the pages list them; a path belongs to the first one whose test passes. */
const RESOURCES = [
  {
    id: 'items',
    name: 'Itens',
    text: 'Diárias, tarefas e hábitos: listar, criar, alterar, excluir, ordenar e marcar.',
    test: (p: string) => p.startsWith('/v1/items'),
  },
  {
    id: 'categories',
    name: 'Categorias',
    text: 'As categorias dos itens: listar, criar, alterar, excluir e ordenar.',
    test: (p: string) => p.startsWith('/v1/categories'),
  },
  {
    id: 'home',
    name: 'Início',
    text: 'O resumo da tela inicial: nível, itens do dia e história.',
    test: (p: string) => p.startsWith('/v1/home'),
  },
  {
    id: 'achievements',
    name: 'Conquistas',
    text: 'As conquistas e o progresso de cada uma.',
    test: (p: string) => p.startsWith('/v1/achievements'),
  },
  {
    id: 'stories',
    name: 'Histórias',
    text: 'As histórias, o progresso em cada uma e os capítulos.',
    test: (p: string) => p.startsWith('/v1/stories') || p.startsWith('/v1/me/story'),
  },
] as const;

export type Route = {
  method: string;
  path: string;
  slug: string;
  summary: string;
  scopes: string[];
  operation: Operation;
};
export type Resource = { id: string; name: string; text: string; routes: Route[] };

/** `post /v1/items/{id}/checks` → `post-items-id-checks`: the address of the route's page. */
export function routeSlug(method: string, path: string): string {
  const rest = path
    .replace(/^\/v1\//, '')
    .replace(/[{}]/g, '')
    .split('/')
    .filter(Boolean)
    .join('-');
  return `${method}-${rest}`.toLowerCase().replace(/[^a-z0-9-]/g, '');
}

/** Every operation of the specification, grouped by resource. Unknown paths go to "Outras rotas". */
export function resources(spec: OpenApiSpec): Resource[] {
  const groups: Resource[] = RESOURCES.map(({ id, name, text }) => ({
    id,
    name,
    text,
    routes: [],
  }));
  const others: Resource = {
    id: 'others',
    name: 'Outras rotas',
    text: 'Rotas que ainda não têm grupo.',
    routes: [],
  };
  for (const path of Object.keys(spec.paths).sort()) {
    const methods = spec.paths[path] ?? {};
    for (const method of METHODS) {
      const operation = methods[method];
      if (!operation) continue;
      const route: Route = {
        method,
        path,
        slug: routeSlug(method, path),
        summary: operation.summary ?? '',
        scopes: operation['x-required-scopes'] ?? [],
        operation,
      };
      const index = RESOURCES.findIndex((resource) => resource.test(path));
      (index >= 0 ? groups[index] : others)?.routes.push(route);
    }
  }
  return [...groups, others].filter((group) => group.routes.length > 0);
}

export const allRoutes = (spec: OpenApiSpec): Route[] =>
  resources(spec).flatMap((group) => group.routes);

/** The errors a route can answer, with what they mean for this route. */
export function routeErrors(route: Route): { status: string; code: string; text: string }[] {
  const out: { status: string; code: string; text: string }[] = [];
  const params = route.operation.parameters ?? [];
  const hasBody = Boolean(route.operation.requestBody);
  if (hasBody || params.some((param) => param.in === 'query')) {
    out.push({
      status: '400',
      code: 'VALIDATION_ERROR',
      text: 'Algum campo ou parâmetro está inválido.',
    });
  }
  const documented = Object.keys(route.operation.responses ?? {});
  if (documented.includes('401')) {
    out.push({
      status: '401',
      code: 'UNAUTHORIZED',
      text: 'Token ausente, inválido, expirado ou revogado.',
    });
  }
  if (documented.includes('403')) {
    out.push({
      status: '403',
      code: 'INSUFFICIENT_SCOPE',
      text: `O token não tem o escopo ${route.scopes.join(', ')}.`,
    });
  }
  if (params.some((param) => param.in === 'path')) {
    out.push({
      status: '404',
      code: 'NOT_FOUND',
      text: 'O registro do caminho não existe na sua conta.',
    });
  }
  if (documented.includes('429')) {
    out.push({
      status: '429',
      code: 'RATE_LIMITED',
      text: `Passou de ${PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE} chamadas por minuto com este token.`,
    });
  }
  return out;
}

const EXAMPLE_UUID = '6f1c2b3a-4d5e-4f60-8a7b-9c0d1e2f3a4b';

/** A sample value for a schema: the first option, an empty-looking text, the smallest number. */
export function exampleOf(schema: Schema | undefined, depth = 0): unknown {
  if (!schema || depth > 5) return null;
  if (schema.const !== undefined) return schema.const;
  if (schema.default !== undefined) return schema.default;
  if (schema.enum && schema.enum.length > 0) return schema.enum[0];
  const variants = schema.oneOf ?? schema.anyOf;
  if (variants && variants.length > 0) {
    const real = variants.find((variant) => variant.type !== 'null') ?? variants[0];
    return exampleOf(real, depth + 1);
  }
  const kind = Array.isArray(schema.type) ? schema.type.find((t) => t !== 'null') : schema.type;
  switch (kind) {
    case 'object': {
      const out: Record<string, unknown> = {};
      for (const [name, field] of Object.entries(schema.properties ?? {}))
        out[name] = exampleOf(field, depth + 1);
      return out;
    }
    case 'array':
      return schema.items ? [exampleOf(schema.items, depth + 1)] : [];
    case 'integer':
    case 'number':
      if (schema.exclusiveMinimum !== undefined)
        return Math.max(1, Math.floor(schema.exclusiveMinimum) + 1);
      return schema.minimum !== undefined && schema.minimum > -1e15 ? schema.minimum : 0;
    case 'boolean':
      return false;
    case 'string':
      if (schema.format === 'uuid') return EXAMPLE_UUID;
      if (schema.format === 'date-time') return '2027-01-04T10:00:00.000Z';
      if (schema.format === 'date') return '2027-01-04';
      return 'texto';
    default:
      return null;
  }
}

/** Placeholder written in the example path for a path parameter: `{id}` of an item → `ID_DO_ITEM`. */
function pathPlaceholder(route: Route, name: string): string {
  if (name === 'checkId') return 'ID_DA_MARCACAO';
  if (name === 'slug') return 'SLUG_DA_HISTORIA';
  if (name === 'id')
    return route.path.startsWith('/v1/categories') ? 'ID_DA_CATEGORIA' : 'ID_DO_ITEM';
  return name.toUpperCase();
}

/** A ready-to-run `curl` for the route, with the placeholders the reader replaces. */
export function curlExample(route: Route, base: string): string {
  const path = route.path.replace(/\{([^}]+)\}/g, (_, name: string) =>
    pathPlaceholder(route, name),
  );
  const method = route.method.toUpperCase();
  const lines = [
    method === 'GET' ? `curl ${base}${path} \\` : `curl -X ${method} ${base}${path} \\`,
  ];
  const body = route.operation.requestBody?.content?.['application/json']?.schema;
  lines.push(`  -H "Authorization: Bearer SEU_TOKEN"${body ? ' \\' : ''}`);
  if (body) {
    lines.push('  -H "Content-Type: application/json" \\');
    lines.push(`  -d '${JSON.stringify(exampleOf(body))}'`);
  }
  return lines.join('\n');
}

/** The success answer of the route: status and a sample body (none for 204). */
export function successExample(route: Route): { status: string; body: string | null } {
  const entry = Object.entries(route.operation.responses ?? {}).find(([status]) =>
    status.startsWith('2'),
  );
  if (!entry) return { status: '200', body: null };
  const [status, response] = entry;
  const schema = response.content?.['application/json']?.schema;
  return { status, body: schema ? JSON.stringify(exampleOf(schema), null, 2) : null };
}
