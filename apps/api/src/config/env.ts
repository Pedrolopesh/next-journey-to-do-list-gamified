import { z } from 'zod';

/** An optional variable left empty (`KEY=` in .env) counts as absent. */
const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

/** Environment variables. The API does not start if any is missing or invalid. */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().positive().default(3000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    DATABASE_URL: z.string().min(1),
    JWT_ACCESS_SECRET: z.string().min(32, 'precisa ter pelo menos 32 caracteres'),
    /**
     * Issuer and audience of the access token: a token from another service or environment is not
     * valid here.
     */
    JWT_ISSUER: z.string().min(1).default('nextjourney-api'),
    JWT_AUDIENCE: z.string().min(1).default('nextjourney-app'),
    /**
     * Identifier (kid) of the current key. While the secret is being changed, the previous one
     * stays valid until its token ends.
     */
    JWT_KEY_ID: z.string().min(1).default('k1'),
    JWT_ACCESS_SECRET_PREVIOUS: z.preprocess(
      emptyToUndefined,
      z.string().min(32, 'precisa ter pelo menos 32 caracteres').optional(),
    ),
    JWT_PREVIOUS_KEY_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(365),
    // Transactional email (Resend). Without a key, nothing is sent (development).
    RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    MAIL_FROM: z.string().default('Next Journey <no-reply@example.com>'),
    /** Contact for data requests, shown in the legal texts. The "Contact" section only exists when it is set. */
    LEGAL_CONTACT_EMAIL: z.preprocess(emptyToUndefined, z.string().email().optional()),
    // Social login: public client ids (not secrets). Empty means the feature is unavailable.
    GOOGLE_CLIENT_IDS: z.string().default(''),
    APPLE_CLIENT_ID: z.string().default(''),
    // Allowed web origins (CORS), comma separated. Empty means CORS off (the native app does not
    // need it).
    CORS_ORIGINS: z.string().default(''),
    /** Turn on behind a reverse proxy (nginx) so the rate limit sees the real IP. */
    TRUST_PROXY: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    /** Create the starter items when an account becomes valid. Off in the API e2e suite. */
    SEED_STARTER_ITEMS: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    /**
     * Optional alert on an abnormal count of security events (POST with short text, no personal
     * data).
     */
    SECURITY_ALERT_WEBHOOK_URL: z.preprocess(
      emptyToUndefined,
      z
        .url()
        .refine((value) => value.startsWith('https://'), 'precisa ser https')
        .optional(),
    ),
    /**
     * OpenTelemetry. Off by default; when on, it needs a destination. The ingestion headers, if
     * any, go in OTEL_EXPORTER_OTLP_HEADERS (environment only, never the repository).
     */
    OTEL_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    OTEL_EXPORTER_OTLP_ENDPOINT: z.preprocess(emptyToUndefined, z.url().optional()),
    OTEL_SERVICE_NAME: z.string().min(1).default('nextjourney-api'),
    OTEL_DEPLOYMENT_ENVIRONMENT: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    /** Requests per minute per IP, overall and on the authentication routes. */
    THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),
    THROTTLE_AUTH_LIMIT: z.coerce.number().int().positive().default(10),
    /**
     * Minimum response time (ms) of the account routes that answer the same whether the email
     * exists or not.
     */
    AUTH_MIN_RESPONSE_MS: z.coerce.number().int().min(0).max(5000).default(250),
    /** Days until the final removal of the data of a deleted account. */
    ACCOUNT_PURGE_DAYS: z.coerce.number().int().positive().default(30),
    /**
     * Store review account: for this one email the sign-in code is the fixed value below, and no
     * email is sent. Both or neither. Values come from the environment, never from the repository.
     */
    REVIEW_ACCOUNT_EMAIL: z.preprocess(emptyToUndefined, z.string().email().optional()),
    REVIEW_ACCOUNT_CODE: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .regex(/^\d{6}$/, 'precisa ter 6 dígitos')
        .optional(),
    ),
  })
  .refine((env) => Boolean(env.REVIEW_ACCOUNT_EMAIL) === Boolean(env.REVIEW_ACCOUNT_CODE), {
    path: ['REVIEW_ACCOUNT_CODE'],
    message: 'o e-mail e o código da conta de revisão precisam ser definidos juntos',
  })
  .refine((env) => Boolean(env.JWT_ACCESS_SECRET_PREVIOUS) === Boolean(env.JWT_PREVIOUS_KEY_ID), {
    path: ['JWT_ACCESS_SECRET_PREVIOUS'],
    message: 'a chave anterior precisa do segredo e do identificador juntos',
  })
  .refine((env) => env.JWT_ACCESS_SECRET_PREVIOUS !== env.JWT_ACCESS_SECRET, {
    path: ['JWT_ACCESS_SECRET_PREVIOUS'],
    message: 'o segredo anterior precisa ser diferente do atual',
  })
  .refine((env) => env.JWT_PREVIOUS_KEY_ID !== env.JWT_KEY_ID, {
    path: ['JWT_PREVIOUS_KEY_ID'],
    message: 'o identificador da chave anterior precisa ser diferente do atual',
  })
  .refine((env) => !env.OTEL_ENABLED || Boolean(env.OTEL_EXPORTER_OTLP_ENDPOINT), {
    path: ['OTEL_EXPORTER_OTLP_ENDPOINT'],
    message: 'com a telemetria ligada o destino é obrigatório',
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.AUTH_MIN_RESPONSE_MS > 0, {
    path: ['AUTH_MIN_RESPONSE_MS'],
    message: 'em produção o tempo mínimo de resposta não pode ser 0',
  });

export type Env = z.infer<typeof envSchema>;

export const ENV = Symbol('ENV');

/** Validates the environment. The error message lists only the variable NAMES, never the values. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Ambiente inválido: ${problems}`);
  }
  return result.data;
}
