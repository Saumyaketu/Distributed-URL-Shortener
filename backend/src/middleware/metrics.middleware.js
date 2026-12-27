import {
  httpRequestDurationSeconds,
  httpRequestsTotal,
} from "../observability/metrics.js";

const IGNORED_PATHS = new Set(["/metrics"]);

export const metricsMiddleware = (req, res, next) => {
  const path = req.originalUrl?.split("?")[0] || req.path;
  if (IGNORED_PATHS.has(path)) {
    return next();
  }

  const startNs = process.hrtime.bigint();

  res.on("finish", () => {
    const durationSeconds = Number(process.hrtime.bigint() - startNs) / 1e9;
    const route = req.route?.path
      ? `${req.baseUrl || ""}${req.route.path}`
      : "unmatched";
    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode),
    };

    httpRequestDurationSeconds.observe(labels, durationSeconds);
    httpRequestsTotal.inc(labels);
  });

  next();
};
