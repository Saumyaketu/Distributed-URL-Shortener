import dotenv from "dotenv";
dotenv.config({ quiet: true });

import { trace } from "@opentelemetry/api";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  ATTR_SERVICE_NAME,
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
} from "@opentelemetry/semantic-conventions";
import { registerTraceContextProvider } from "./context.js";

const PROBE_PATHS = new Set(["/health", "/ready", "/metrics"]);

let sdk = null;
let initialized = false;

const resolveOtlpTraceUrl = () => {
  const raw = process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT || process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  return trimmed.endsWith("/v1/traces") ? trimmed : `${trimmed}/v1/traces`;
};

const noopSpanProcessor = {
  onStart() {},
  onEnd() {},
  async shutdown() {},
  async forceFlush() {},
};

export const initTracing = () => {
  if (initialized) return sdk;
  initialized = true;

  registerTraceContextProvider(() => {
    const activeSpan = trace.getActiveSpan();
    if (!activeSpan) return {};
    const ctx = activeSpan.spanContext();
    if (!ctx || !ctx.traceId || ctx.traceId === "00000000000000000000000000000000") {
      return {};
    }
    return {
      traceId: ctx.traceId,
      spanId: ctx.spanId,
      traceFlags: ctx.traceFlags,
    };
  });

  if (process.env.OTEL_ENABLED === "false") {
    return null;
  }

  const otlpUrl = resolveOtlpTraceUrl();
  const serviceName = process.env.OTEL_SERVICE_NAME || process.env.SERVICE_NAME || "url-shortener-api";

  const resource = resourceFromAttributes({
    [ATTR_SERVICE_NAME]: serviceName,
    [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: process.env.NODE_ENV || "development",
  });

  const instrumentations = [
    getNodeAutoInstrumentations({
      "@opentelemetry/instrumentation-fs": { enabled: false },
      "@opentelemetry/instrumentation-http": {
        ignoreIncomingRequestHook: (request) => {
          const path = request.url?.split("?")[0];
          return PROBE_PATHS.has(path);
        },
      },
    }),
  ];

  const sdkConfig = otlpUrl
    ? {
        resource,
        traceExporter: new OTLPTraceExporter({ url: otlpUrl }),
        instrumentations,
      }
    : {
        resource,
        spanProcessors: [noopSpanProcessor],
        instrumentations,
      };

  sdk = new NodeSDK(sdkConfig);
  sdk.start();
  return sdk;
};

export const shutdownTracing = async () => {
  if (sdk) {
    await sdk.shutdown();
  }
};

initTracing();
