# Runbook: Low Redis Cache Hit Ratio

**Alert**: `LowRedisCacheHitRatio` (hit ratio < 80% over 10m while cache traffic > 0.1 ops/s)

## Symptoms
- Redirects fall back to MongoDB (`url_redirects_total{outcome="cache_miss"}` rises).
- Downstream MongoDB read load and p95 redirect latency increase.

## Diagnosis
1. **Verify Redis Connectivity**:
   - Check `min(dependency_up{dependency="redis"})`. If `0`, follow [redis-outage-fail-open.md](./redis-outage-fail-open.md).
2. **Check Cache Operations Breakdown**:
   - Query `sum(rate(redis_cache_operations_total[5m])) by (operation, result)`.
   - Look for `result="error"` or `result="skipped"` alongside `result="miss"`.
3. **Check Redis Memory & Evictions**:
   - Run `redis-cli INFO memory` and `redis-cli INFO stats` (check `evicted_keys`, `used_memory_human`, `maxmemory`).
4. **Check Negative Tombstone & Expiration Patterns**:
   - Verify whether a burst of newly created or expired links (`outcome="expired"`) is causing initial cold misses, or whether `updateUserUrl`/`deleteUserUrl` invalidations spiked.

## Mitigation
- **Memory eviction**: Increase Redis `maxmemory` or configure `maxmemory-policy allkeys-lru`.
- **Cold cache after Redis restart**: Expect gradual warm-up as active URLs are accessed; verify Bloom filter was re-hydrated (`bloom_hydration_completed` in backend logs) or restart `backend` to run `hydrateBloomFilter()`.
- **High 404 probe traffic**: Verify `url_redirects_total{outcome="bloom_reject"}` is absorbing invalid short codes before `cache.get_url`.
