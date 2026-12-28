/**
 * Reads the telemetry settings from the environment. Telemetry is off unless it is turned on
 * explicitly AND a destination is set, so tests and development never export anything.
 */
export interface TelemetryConfig {
  serviceName: string;
  environment: string;
  endpoint: string;
}

export function readTelemetryConfig(
  source: NodeJS.ProcessEnv = process.env,
): TelemetryConfig | null {
  if (source['OTEL_ENABLED'] !== 'true') return null;
  const endpoint = source['OTEL_EXPORTER_OTLP_ENDPOINT']?.trim();
  if (!endpoint) return null;
  return {
    serviceName: source['OTEL_SERVICE_NAME']?.trim() || 'nextjourney-api',
    environment:
      source['OTEL_DEPLOYMENT_ENVIRONMENT']?.trim() || source['NODE_ENV']?.trim() || 'development',
    endpoint,
  };
}
