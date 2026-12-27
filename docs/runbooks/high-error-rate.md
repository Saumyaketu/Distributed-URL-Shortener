# Runbook: High Error Rate (5xx / 4xx)

**Alerts**: `HighApi5xxErrorRate` (> 1% for 5m), `ElevatedClientErrorRate` (> 15% on non-redirect API routes for 10m)

## Symptoms
- Users or clients receive HTTP `500`/`503` responses, or unexpected spikes in `400`/`401`/`429`.

## Diagnosis
1. **Identify Failing Routes & Status Codes**:
   - Query Prometheus: `sum(rate(http_requests_total{status_code=~"5.."}[5m])) by (route, status_code)`.
2. **Inspect Structured JSON Logs**:
   - Filter backend logs for `"level":"error"` or `"event":"unhandled_request_error"`.
   - Use `correlationId` from the log or client error response (`{"success":false,"correlationId":"..."}`) to pull all logs for that request, and `trace_id` to open the full trace in Jaeger.
3. **Check Readiness & Dependencies**:
   - Call `GET /ready`. If `mongodb` is `down`, follow [mongodb-connectivity-failure.md](./mongodb-connectivity-failure.md).
4. **Check Rate Limiter Blocks (429)**:
   - Query `sum(rate(rate_limit_decisions_total{decision="blocked"}[5m])) by (limiter, store)` to distinguish abusive traffic from misconfigured proxy IPs (`trust proxy`).

## Mitigation
- **5xx from DB/Redis failure**: Restore dependency connectivity (see dependency runbooks).
- **5xx from code regression**: Roll back the latest deployment or inspect stack traces in Pino `err` fields.
- **4xx spike from rate limiting**: Verify `X-Forwarded-For` / `trust proxy` settings so all users aren't sharing a single client IP bucket.
