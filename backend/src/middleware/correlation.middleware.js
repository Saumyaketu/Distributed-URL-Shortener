import crypto from "node:crypto";
import logger from "../observability/logger.js";
import { runWithRequestContext } from "../observability/context.js";

const INTERNAL_PROBE_PATHS = new Set(["/health", "/ready", "/metrics"]);

export const correlationMiddleware = (req, res, next) => {
  const incomingCorrelationId =
    req.headers["x-correlation-id"] || req.headers["x-request-id"];
  const correlationId =
    typeof incomingCorrelationId === "string" && incomingCorrelationId.trim()
      ? incomingCorrelationId.trim()
      : crypto.randomUUID();
  const requestId = crypto.randomUUID();

  req.correlationId = correlationId;
  req.requestId = requestId;
  res.setHeader("X-Correlation-Id", correlationId);
  res.setHeader("X-Request-Id", requestId);

  const startNs = process.hrtime.bigint();

  runWithRequestContext({ correlationId, requestId }, () => {
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      const statusCode = res.statusCode;
      const logPayload = {
        event: "http_request",
        method: req.method,
        path: req.originalUrl?.split("?")[0] || req.path,
        route: req.baseUrl
          ? `${req.baseUrl}${req.route?.path || ""}`
          : req.route?.path || undefined,
        statusCode,
        durationMs: Number(durationMs.toFixed(3)),
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      };

      if (INTERNAL_PROBE_PATHS.has(logPayload.path) && statusCode < 400) {
        logger.debug(logPayload, "Internal probe completed");
      } else if (statusCode >= 500) {
        logger.error(logPayload, "HTTP request failed");
      } else if (statusCode >= 400) {
        logger.warn(logPayload, "HTTP request client error");
      } else {
        logger.info(logPayload, "HTTP request completed");
      }
    });

    next();
  });
};
