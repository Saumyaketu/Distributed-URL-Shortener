# Runbook: High Request Latency

**Alerts**: `HighRedirectP95Latency` (p95 > 50ms for 5m), `CriticalApiP99Latency` (p99 > 250ms for 5m)

## Symptoms
- Redirects (`GET /:shortCode`) or API routes exceed latency SLOs.
- Grafana **Request Latency (p50 / p95 / p99)** panel shows sustained spikes.

## Diagnosis
1. **Isolate Route & Outcome**:
   - Check `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route))` in Prometheus.
   - Check `url_redirects_total` by `outcome`: high `cache_miss` or `not_found` indicates requests are bypassing Redis and hitting MongoDB.
2. **Check Redis & Bloom Filter**:
   - Verify `min(dependency_up{dependency="redis"}) == 1`.
   - If `bloom_filter_checks_total{result="fail_open"}` is elevated, non-existent short codes are hitting MongoDB (see [redis-outage-fail-open.md](./redis-outage-fail-open.md)).
3. **Inspect Jaeger Traces**:
   - Open Jaeger (`http://localhost:16686`), filter by `service=url-shortener-api` and `minDuration=50ms`.
   - Compare span durations for `bloom.check`, `cache.get_url`, `token_buffer.acquire_key`, and Mongoose queries.
4. **Check Node.js Event Loop / Memory**:
   - Check `nodejs_eventloop_lag_seconds` and `nodejs_heap_size_used_bytes` in Prometheus.

## Mitigation
- If caused by low cache hit ratio: follow [low-cache-hit-ratio.md](./low-cache-hit-ratio.md).
- If caused by MongoDB query slowness on `Url` or `Analytics` aggregations: check MongoDB indexes on `shortCode` and `urlId`, and verify MongoDB CPU/connections.
- If caused by single-process saturation: scale `backend` replicas horizontally behind a load balancer (each instance maintains its own `TokenBuffer`).
