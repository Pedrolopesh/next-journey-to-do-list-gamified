import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  type ApiResponseSchemaHost,
} from '@nestjs/swagger';

type SchemaObject = ApiResponseSchemaHost['schema'];
import { z, type ZodType } from 'zod';

/** Query string: its schema gives the type, the allowed values and which parameters are required. */
type QueryDoc = { schema: ZodType; descriptions?: Record<string, string> };

export type ApiDocOptions = {
  /** One line, in the language of the public reference (pt-BR). */
  summary: string;
  /** Request body: its contract schema becomes the documented body. */
  body?: ZodType;
  /** Success answer: status and the contract schema of the body (none for 204). */
  response?: { status: number; schema?: ZodType };
  query?: QueryDoc;
};

const jsonSchema = (schema: ZodType, io: 'input' | 'output'): SchemaObject => {
  const converted: Record<string, unknown> = {
    ...z.toJSONSchema(schema, { io, unrepresentable: 'throw' }),
  };
  delete converted.$schema;
  return converted;
};

/**
 * Documents a route for the public OpenAPI specification from the same contract schemas the
 * route validates with, so the reference follows the code. Rules: docs/api/personal-access-tokens.md.
 */
export const ApiDoc = (options: ApiDocOptions): MethodDecorator => {
  const decorators: MethodDecorator[] = [ApiOperation({ summary: options.summary })];
  if (options.body) decorators.push(ApiBody({ schema: jsonSchema(options.body, 'input') }));
  if (options.query) {
    const object = jsonSchema(options.query.schema, 'input') as {
      properties?: Record<string, SchemaObject>;
      required?: string[];
    };
    for (const [name, schema] of Object.entries(object.properties ?? {})) {
      decorators.push(
        ApiQuery({
          name,
          required: object.required?.includes(name) ?? false,
          schema,
          ...(options.query.descriptions?.[name]
            ? { description: options.query.descriptions[name] }
            : {}),
        }),
      );
    }
  }
  if (options.response) {
    const { status, schema } = options.response;
    decorators.push(
      ApiResponse({
        status,
        description: 'Success',
        ...(schema ? { schema: jsonSchema(schema, 'output') } : {}),
      }),
    );
  }
  return applyDecorators(...decorators);
};
