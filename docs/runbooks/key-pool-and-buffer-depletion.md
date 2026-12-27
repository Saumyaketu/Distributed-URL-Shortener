# Runbook: Key Pool & Token Buffer Depletion

**Alerts**: `TokenBufferLow` (< 25 for 2m), `TokenBufferEmergencyFallbackTriggered`, `KgsKeyPoolLow` (< 1000 for 5m), `KgsKeyPoolCritical` (< 200 for 2m), `KgsWorkerTargetDown`

## Symptoms
- `token_buffer_depth` drops below the local low watermark (`50`) or `kgs_key_pool_depth` drops below `2000`.
- `token_buffer_emergency_fallbacks_total` increments, meaning `backend` is allocating 50-ID blocks directly from MongoDB.
- URL creation (`POST /api/urls`) latency increases or fails if MongoDB is also unreachable.

## Diagnosis
1. **Check KGS Worker Health**:
   - Check `GET http://localhost:9091/ready` and `up{job="url-shortener-kgs-worker"}`.
   - Inspect `kgs-worker` JSON logs for `kgs_worker_redis_disconnected`, `kgs_worker_cycle_error`, or `kgs_replenish_failed`.
2. **Check KGS Replenishment Metrics**:
   - Query `sum(rate(kgs_replenish_runs_total[5m])) by (status)` and `kgs_keys_generated_total`.
3. **Inspect Redis Key Pool Directly**:
   - Check `LLEN key_pool:available` in Redis.
4. **Check MongoDB Counter**:
   - Verify `Counter` collection (`key: "key_pool:range_counter"`) is writable via `allocateRangeBlock`.

## Mitigation
- **KGS Worker stopped/crashed**: Restart `kgs-worker` (`docker compose restart kgs-worker` or `npm run worker:kgs`).
- **High sustained write burst**: Lower `KGS_CHECK_INTERVAL_MS` (default `5000`) or raise `KGS_BATCH_SIZE` (default `5000`) and `KGS_LOW_WATERMARK` (default `2000`).
- **Redis offline**: Emergency fallback in `tokenBuffer.service.js` keeps URL creation operational using MongoDB; restore Redis to resume pooled buffering (see [redis-outage-fail-open.md](./redis-outage-fail-open.md)).
