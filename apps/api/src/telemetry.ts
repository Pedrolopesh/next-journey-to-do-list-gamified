import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { NestInstrumentation } from '@opentelemetry/instrumentation-nestjs-core';
import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';
import { PinoInstrumentation } from '@opentelemetry/instrumentation-pino';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { NodeSDK } from '@opentelemetry/sdk-node';

import { readTelemetryConfig } from './telemetry-config.js';

/**
 * OpenTelemetry (traces, metrics and logs). It must be the first import of the entry point so the
 * libraries are patched before they load. Off by default; the destination and the ingestion
 * headers come only from the environment (the standard OTEL_EXPORTER_OTLP_* variables).
 * Nothing here records request bodies, headers or SQL parameters.
 */
const config = readTelemetryConfig();

if (config) {
  const base = config.endpoint.replace(/\/+$/, '');
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      'service.name': config.serviceName,
      'deployment.environment': config.environment,
    }),
    traceExporter: new OTLPTraceExporter({ url: `${base}/v1/traces` }),
    metricReaders: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({ url: `${base}/v1/metrics` }),
        exportIntervalMillis: 60_000,
      }),
    ],
    logRecordProcessors: [
      new BatchLogRecordProcessor({ exporter: new OTLPLogExporter({ url: `${base}/v1/logs` }) }),
    ],
    instrumentations: [
      new HttpInstrumentation({
        // The health check runs every few seconds and would drown the real traces.
        ignoreIncomingRequestHook: (req) =>
          req.url === '/health' || req.url?.startsWith('/health?') === true,
      }),
      new ExpressInstrumentation(),
      new NestInstrumentation(),
      new PgInstrumentation(), // enhancedDatabaseReporting stays off: no query parameters
      new PinoInstrumentation(), // adds trace_id/span_id to the logs and forwards them
    ],
  });
  sdk.start();

  // Flushes what is pending before the process ends.
  const stop = (): void => {
    void sdk.shutdown().catch(() => undefined);
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}
