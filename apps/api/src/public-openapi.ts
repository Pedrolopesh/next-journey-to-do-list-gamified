import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

import { SCOPES_EXTENSION } from './common/scopes.decorator.js';

const SECURITY_SCHEME = 'personal-token';
const ERROR_REF = { $ref: '#/components/schemas/Error' };

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: ERROR_REF } },
});

/**
 * The public OpenAPI specification: only the operations that declare token scopes (`@Scopes`),
 * with the scopes each one needs. Account, sessions, token management and authentication never
 * appear. Rules: docs/api/personal-access-tokens.md.
 */
export function buildPublicOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Next Journey API')
    .setDescription(
      'Public API of Next Journey, reachable with a personal access token. Send it as `Authorization: Bearer <token>`.',
    )
    .setVersion('1')
    .setOpenAPIVersion('3.1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', description: 'Personal access token (nj_pat_...)' },
      SECURITY_SCHEME,
    )
    .build();
  const full = SwaggerModule.createDocument(app, config);

  const paths: OpenAPIObject['paths'] = {};
  for (const path of Object.keys(full.paths).sort()) {
    const operations = full.paths[path] as Record<string, Record<string, unknown> | undefined>;
    const kept: Record<string, unknown> = {};
    for (const method of Object.keys(operations).sort()) {
      const operation = operations[method];
      const scopes = operation?.[SCOPES_EXTENSION];
      if (!operation || !Array.isArray(scopes)) continue;
      const rest: Record<string, unknown> = { ...operation };
      delete rest.operationId;
      delete rest.tags;
      kept[method] = {
        ...rest,
        security: [{ [SECURITY_SCHEME]: scopes }],
        responses: {
          ...(rest.responses as object),
          '401': errorResponse('Missing, invalid, expired or revoked token'),
          '403': errorResponse('The token does not hold the scope this route needs'),
          '429': errorResponse('More than 60 requests in a minute with this token'),
        },
      };
    }
    if (Object.keys(kept).length > 0) paths[path] = kept;
  }

  return {
    openapi: full.openapi,
    info: full.info,
    components: {
      securitySchemes: full.components?.securitySchemes ?? {},
      schemas: {
        Error: {
          type: 'object',
          required: ['code', 'message', 'requestId'],
          properties: {
            code: {
              type: 'string',
              description: 'Stable error code, for example INSUFFICIENT_SCOPE',
            },
            message: { type: 'string' },
            requestId: { type: 'string', description: 'Quote it when asking for support' },
          },
        },
      },
    },
    paths,
  };
}
