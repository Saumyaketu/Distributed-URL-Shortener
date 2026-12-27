# Runbook: Redis Outage & Fail-Open Mode

**Alerts**: `RedisDisconnected` (`dependency_up{dependency="redis"} == 0`), `BloomFilterFailOpenActive`

## Symptoms
- `/ready` returns `"status": "degraded"` with `"redis": "down"`.
- Bloom filter fails open (`bloom_filter_checks_total{result="fail_open"}`), forwarding all redirect checks directly to MongoDB.
- Rate limiter falls back to per-process in-memory `Map` (`rate_limit_decisions_total{store="memory"}`).
- `TokenBuffer` cannot pop from `key_pool:available` and uses `emergencyFallbackKey()` via MongoDB once local RAM buffer empties.

## Diagnosis
1. **Check Backend & Worker Logs**:
   - Look for `redis_error`, `redis_connect_failed`, `bloom_check_fail_open`, or `rate_limit_redis_fallback` events.
2. **Verify Redis Container / Server**:
   - Run `docker compose ps redis` and `redis-cli ping`.
   - Check `REDIS_URI` configuration in `backend/.env` or `backend/.env.docker`.

## Mitigation
1. **Restore Redis**:
   - Restart Redis container (`docker compose restart redis`) or verify network/TLS connectivity to managed Redis.
2. **Re-Hydrate Bloom Filter After Outage**:
   - If Redis restarted without persistence (AOF/RDB), the `bloom:urls` bitmap is empty and valid short codes could be rejected if not re-hydrated!
   - **Important**: Restart `backend` (`docker compose restart backend`) after a blank Redis restart so `hydrateBloomFilter()` streams all active URLs from MongoDB back into `bloom:urls`, and `initTokenBuffer()` refills RAM from `key_pool:available`.
3. **Verify Recovery**:
   - Confirm `GET /ready` returns `"status": "ready"` (`redis: "up"`).
   - Confirm `bloom_filter_checks_total{result="fail_open"}` drops to `0` and `kgs_key_pool_depth` recovers above `2000`.
