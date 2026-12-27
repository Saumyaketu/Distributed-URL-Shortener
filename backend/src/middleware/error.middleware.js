import logger from "../observability/logger.js";

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  logger.error(
    {
      event: "unhandled_request_error",
      statusCode,
      method: req.method,
      path: req.originalUrl?.split("?")[0] || req.path,
      err,
    },
    err.message || "Internal Server Error",
  );

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    correlationId: req.correlationId,
  });
};
