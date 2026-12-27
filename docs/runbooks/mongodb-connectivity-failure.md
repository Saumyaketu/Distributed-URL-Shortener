# Runbook: MongoDB Connectivity Failure

**Alert**: `MongoDbDisconnected` (`dependency_up{dependency="mongodb"} == 0` for 1m)

## Symptoms
- `GET /ready` returns HTTP `503` (`"status": "not_ready"`, `"mongodb": "down"`).
- URL creation (`POST /api/urls`), auth (`/api/auth/*`), analytics, and cold cache misses fail with `500`.
- Cached redirects (`outcome="cache_hit"` / `"tombstone_hit"`) continue working while keys remain in Redis, though async `recordClick` calls log `analytics_record_failed`.

## Diagnosis
1. **Verify MongoDB Process & Network**:
   - Check `docker compose ps mongodb` or MongoDB Atlas cluster status.
   - Inspect `backend` and `kgs-worker` logs for `mongodb_connection_error` or Mongoose timeout errors.
2. **Check Configuration & Disk Space**:
   - Verify `MONGO_URI` in `backend/.env` / `backend/.env.docker`.
   - Check host/volume disk usage on `mongo_data`.

## Mitigation
1. **Restore MongoDB**:
   - Restart MongoDB (`docker compose restart mongodb`) or resolve Atlas network/IP allowlist issues.
   - If `backend` exited during startup due to initial `connectDB()` failure, restart `backend` and `kgs-worker` once MongoDB is reachable.
2. **Verify Recovery**:
   - Confirm `GET /ready` returns `200` with `"mongodb": "up"`.
   - Confirm `dependency_up{dependency="mongodb"} == 1` in Prometheus and `HighApi5xxErrorRate` clears.
