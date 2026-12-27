import pino from "pino";
import { getRequestContext, getTraceContext } from "./context.js";

const buildTransport = () => {
  if (process.env.LOG_PRETTY === "true") {
    return {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
      },
    };
  }
  return undefined;
};

let serviceName = process.env.SERVICE_NAME || "url-shortener-api";

export const setServiceName = (name) => {
  if (name) serviceName = name;
};

export const createLogger = (defaultBindings = {}) => {
  return pino({
    level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
    base: {
      env: process.env.NODE_ENV || "development",
      ...defaultBindings,
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level(label) {
        return { level: label };
      },
    },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "*.password",
        "*.token",
        "*.jwt",
        "password",
        "token",
      ],
      censor: "[REDACTED]",
    },
    mixin() {
      const reqCtx = getRequestContext();
      const traceCtx = getTraceContext();
      const extra = {
        service: process.env.SERVICE_NAME || serviceName,
      };

      if (reqCtx.correlationId) extra.correlationId = reqCtx.correlationId;
      if (reqCtx.requestId) extra.requestId = reqCtx.requestId;
      if (traceCtx.traceId) extra.trace_id = traceCtx.traceId;
      if (traceCtx.spanId) extra.span_id = traceCtx.spanId;
      if (traceCtx.traceFlags !== undefined) extra.trace_flags = traceCtx.traceFlags;

      return extra;
    },
    transport: buildTransport(),
  });
};

const logger = createLogger();

export default logger;
