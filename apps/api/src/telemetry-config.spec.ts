import { describe, expect, it } from 'vitest';

import { readTelemetryConfig } from './telemetry-config.js';

describe('readTelemetryConfig', () => {
  it('is off without the flag, even with a destination', () => {
    expect(
      readTelemetryConfig({ OTEL_EXPORTER_OTLP_ENDPOINT: 'https://c.example.com' }),
    ).toBeNull();
  });

  it('is off when turned on without a destination', () => {
    expect(readTelemetryConfig({ OTEL_ENABLED: 'true' })).toBeNull();
    expect(
      readTelemetryConfig({ OTEL_ENABLED: 'true', OTEL_EXPORTER_OTLP_ENDPOINT: ' ' }),
    ).toBeNull();
  });

  it('uses the defaults for the service name and the environment', () => {
    expect(
      readTelemetryConfig({
        OTEL_ENABLED: 'true',
        OTEL_EXPORTER_OTLP_ENDPOINT: 'https://c.example.com',
        NODE_ENV: 'production',
      }),
    ).toEqual({
      serviceName: 'nextjourney-api',
      environment: 'production',
      endpoint: 'https://c.example.com',
    });
  });

  it('takes the service name and the environment from the variables', () => {
    expect(
      readTelemetryConfig({
        OTEL_ENABLED: 'true',
        OTEL_EXPORTER_OTLP_ENDPOINT: 'https://c.example.com',
        OTEL_SERVICE_NAME: 'api-x',
        OTEL_DEPLOYMENT_ENVIRONMENT: 'dev',
      }),
    ).toMatchObject({ serviceName: 'api-x', environment: 'dev' });
  });
});
