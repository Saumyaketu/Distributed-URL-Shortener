# Operational Runbooks — Distributed URL Shortener

These runbooks map 1-to-1 to the Prometheus alert rules defined in [alerts.yml](../../observability/prometheus/alerts.yml).

## Alert Index

| Alert(s) | Severity | Runbook |
|---|---|---|
| `HighRedirectP95Latency`, `CriticalApiP99Latency` | Warning / Critical | [high-latency.md](./high-latency.md) |
| `HighApi5xxErrorRate`, `ElevatedClientErrorRate` | Critical / Warning | [high-error-rate.md](./high-error-rate.md) |
| `LowRedisCacheHitRatio` | Warning | [low-cache-hit-ratio.md](./low-cache-hit-ratio.md) |
| `TokenBufferLow`, `TokenBufferEmergencyFallbackTriggered`, `KgsKeyPoolLow`, `KgsKeyPoolCritical`, `KgsWorkerTargetDown` | Warning / Critical | [key-pool-and-buffer-depletion.md](./key-pool-and-buffer-depletion.md) |
| `BloomFilterFailOpenActive`, `RedisDisconnected` | Warning | [redis-outage-fail-open.md](./redis-outage-fail-open.md) |
| `MongoDbDisconnected` | Critical | [mongodb-connectivity-failure.md](./mongodb-connectivity-failure.md) |

## Standard Triage Workflow

1. **Check Service Health & Readiness**:
   - API liveness: `GET http://localhost:5000/health`
   - API readiness: `GET http://localhost:5000/ready`
   - KGS Worker readiness: `GET http://localhost:9091/ready`
2. **Inspect Grafana & Prometheus**:
   - Grafana: `http://localhost:3000` (Dashboard: *Distributed URL Shortener - Observability Overview*)
   - Prometheus Alerts: `http://localhost:9090/alerts`
3. **Correlate Logs & Distributed Traces**:
   - Every HTTP response returns `X-Correlation-Id` and `X-Request-Id`.
   - Every Pino JSON log entry includes `correlationId`, `requestId`, `trace_id`, and `span_id`.
   - Search Jaeger (`http://localhost:16686`) by `trace_id` to inspect slow or failing child spans (`bloom.check`, `cache.get_url`, `token_buffer.acquire_key`, `kgs.allocate_range_block`, MongoDB/Redis calls).
