# Distributed URL Shortener

A high-performance, distributed URL shortening service built with modern cloud architecture. It combines layered in-memory token buffering, atomic range block leasing, probabilistic Bloom filtering, and Redis caching to deliver sub-millisecond redirection latency, high write throughput, and zero key collisions.

---

## Features

- **Distributed Key Generation Service (KGS)**: Dedicated background daemon worker that monitors the centralized Redis key pool (`key_pool:available`) and pre-generates unique Base-62 short codes ahead of time without blocking client traffic.
- **In-Memory Token Buffering**: Express API instances maintain a local RAM buffer of short codes (`TokenBuffer`), delivering **$\sim 0\text{ ms}$ key acquisition latency** on URL creation with zero network roundtrips.
- **Centralized Range Block Allocator**: Uses an atomic persistent `Counter` in MongoDB to lease numeric ranges ($5,000$ IDs per batch). This eliminates lock contention on individual writes and guarantees monotonic, collision-free short codes across restarts and outages.
- **Redis Bloom Filter (Cache Penetration & DDoS Defense)**: Gateway probabilistic filter utilizing Kirsch-Mitzenmacher multi-hashing ($k=5$) to detect non-existent or malicious short codes in sub-millisecond time with **0 database reads**.
- **High-Performance Caching & Fast Redirections**:
  - **Active URLs**: Served from Redis RAM cache in $\sim 0.5\text{ ms}$.
  - **Cold Misses**: Retrieved directly from the indexed MongoDB `urls` collection and cached for subsequent requests.
  - **Negative Tombstones**: Expired URLs store a 24-hour tombstone in Redis (`{"isExpired": true}`), redirecting to `/expired` with 0 database queries.
- **Multi-Tier Fault Tolerance**:
  - Resilient 3-tier key acquisition: Local RAM Buffer $\to$ Centralized Redis Pool $\to$ Emergency Direct Range Allocator.
  - If Redis is offline, API servers automatically lease discrete blocks directly from MongoDB and buffer them in RAM, maintaining continuous service.
- **API Rate Limiting**: Built-in sliding-window rate limiters protecting authentication and URL creation endpoints against abuse.
- **Analytics & Click Tracking**: Asynchronously tracks user visits, device categories (mobile, tablet, desktop via `ua-parser-js`), referrers, and daily click distributions.
- **Full-Stack Observability**: Structured JSON logging with Pino and `X-Correlation-Id` / `X-Request-Id` propagation, Prometheus metrics & alerting rules, OpenTelemetry distributed tracing exported to Jaeger, a pre-provisioned Grafana overview dashboard, health/readiness probes, and incident runbooks.
- **Modern User Interface**: Responsive dashboard built with React 19, TypeScript, and Tailwind CSS, featuring Recharts visual analytics and QR code generation.

---

## Tech Stack

### Frontend
- React 19 (TypeScript)
- Vite
- Tailwind CSS
- React Router DOM
- Recharts
- React Query

### Backend
- Node.js (ES6 Modules)
- Express 5
- MongoDB / Mongoose (Primary Data Store & Range Counter)
- Redis (Key Pool, Bloom Filter, RAM Cache)
- Sqids (Base-62 Bijective Encoding)
- TokenBuffer (In-Memory Ring Buffer)

### Observability
- Pino (`pino-pretty` for local development) — Structured JSON logging with secret redaction & `AsyncLocalStorage` context
- Prometheus (`prom-client`) — Custom application & Node.js runtime metrics + alert rules
- OpenTelemetry (`@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node`, OTLP/HTTP exporter) — Distributed tracing
- Jaeger — Trace visualization & OTLP collector
- Grafana — Pre-provisioned monitoring dashboards

---

## System Architecture

```mermaid
flowchart TD
    subgraph STORAGE ["PERSISTENCE & COORDINATION"]
        MongoCounter[(MongoDB: Counter Collection\nAtomic Range Allocator)]
        MongoUrl[(MongoDB: Urls Collection\nPermanent Indexed URL Records)]
    end

    subgraph CACHE ["REDIS IN-MEMORY LAYER"]
        KGSWorker[KGS Background Worker] -->|Lease 5,000 IDs| MongoCounter
        KGSWorker -->|Pre-generate Keys| RedisPool[(Redis: key_pool:available)]
        BloomFilter[(Redis: bloom:urls\nProbabilistic Filter)]
        RedisCache[(Redis: url:shortCode\nRAM Cache)]
    end

    subgraph WRITE_PATH ["WRITE PATH: URL Creation"]
        ClientWrite([Client: POST /api/urls]) --> ExpressWrite[Express API Server]
        ExpressWrite -->|1. Acquire Key 0ms| TokenBuffer[Local RAM TokenBuffer]
        TokenBuffer -.->|Batch Refill| RedisPool
        TokenBuffer -.->|Emergency Fallback| MongoCounter
        ExpressWrite -->|2. Save Document| MongoUrl
        ExpressWrite -->|3. Register ShortCode| BloomFilter
    end

    subgraph READ_PATH ["READ PATH: Redirection"]
        ClientRead([Client: GET /:shortCode]) --> ExpressRead[Express API Server]
        ExpressRead -->|1. Gateway Check| BloomFilter
        
        BloomFilter -->|Bit = 0: 100% Non-Existent| Fast404[404 Not Found\n0 DB Reads]
        BloomFilter -->|Bit = 1: Probable Match| CacheCheck{2. Check Redis Cache}
        
        CacheCheck -->|Cache Hit: Active| SuccessRedirect1[Redirect to Original URL\n0 DB Reads]
        CacheCheck -->|Cache Hit: Tombstone| ExpiredPage1[Redirect to /expired\n0 DB Reads]
        
        CacheCheck -->|Cache Miss| MongoRead[(3. MongoDB Url.findOne)]
        MongoRead -->|Not Found| Normal404[404 Not Found]
        MongoRead -->|Found Expired| SetTombstone[Write 24h Tombstone to Redis] --> ExpiredPage2[Redirect to /expired]
        MongoRead -->|Found Active| SetCache[Write Cache to Redis with TTL] --> SuccessRedirect2[Redirect to Original URL]
    end
```

---

## Observability & Monitoring

The backend API (`url-shortener-api`) and KGS worker (`url-shortener-kgs-worker`) are instrumented with structured logs, metrics, health probes, and distributed traces.

### 1. Health, Readiness & Metrics Endpoints

| Service | Endpoint | Purpose |
|---|---|---|
| Backend API (`:5000`) | `GET /health` | Liveness check returning service name, status, uptime, and timestamp |
| Backend API (`:5000`) | `GET /ready` | Dependency check for MongoDB and Redis (`200` when ready/degraded, `503` when down; set `READY_REQUIRE_REDIS=true` to require Redis for readiness) |
| Backend API (`:5000`) | `GET /metrics` | Prometheus metrics exposition (supports optional `METRICS_TOKEN` via `Authorization: Bearer <token>` or `x-metrics-token` header) |
| KGS Worker (`:9091`) | `GET /health`, `GET /ready`, `GET /metrics` | Standalone HTTP server on `WORKER_METRICS_PORT` (default `9091`; `/ready` requires both MongoDB and Redis) |

### 2. Structured Logging & Correlation
- **Pino JSON Logs**: Logs are emitted as structured JSON (set `LOG_PRETTY=true` for formatted console output) and automatically redact sensitive fields (`req.headers.authorization`, `req.headers.cookie`, `password`, `token`, `jwt`).
- **Request Correlation**: `correlationMiddleware` reads incoming `x-correlation-id` / `x-request-id` headers (or generates UUIDs), echoes `X-Correlation-Id` and `X-Request-Id` on every response, and propagates them via `AsyncLocalStorage`.
- **Log-to-Trace Linking**: Every log record automatically includes `service`, `correlationId`, `requestId`, `trace_id`, `span_id`, and `trace_flags` when an OpenTelemetry span is active.

### 3. Prometheus Metrics & Alerting
Custom metrics registered in [`backend/src/observability/metrics.js`](backend/src/observability/metrics.js) alongside default `prom-client` process/Node.js metrics:
- **HTTP**: `http_request_duration_seconds`, `http_requests_total` (labeled by `method`, `route`, `status_code`)
- **Redirects & Cache**: `url_redirects_total` (`outcome`), `redis_cache_operations_total` (`operation`, `result`), `bloom_filter_checks_total` (`result`)
- **KGS & Token Buffer**: `token_buffer_depth`, `token_buffer_refills_total` (`source`, `status`), `token_buffer_emergency_fallbacks_total`, `kgs_key_pool_depth`, `kgs_replenish_runs_total` (`status`), `kgs_keys_generated_total`
- **Rate Limiting, Analytics & Dependencies**: `rate_limit_decisions_total` (`limiter`, `store`, `decision`), `analytics_write_errors_total`, `dependency_up` (`dependency`)

Prometheus scrape configuration and alert rules live in [`observability/prometheus/prometheus.yml`](observability/prometheus/prometheus.yml) and [`observability/prometheus/alerts.yml`](observability/prometheus/alerts.yml).

### 4. Distributed Tracing (OpenTelemetry + Jaeger)
- Loaded at startup via `--import ./src/observability/tracing.js` for both the API server and KGS worker (auto-instrumenting HTTP/Express/MongoDB/Redis while ignoring `/health`, `/ready`, and `/metrics` probe noise).
- Custom spans instrument critical paths: `bloom.add`, `bloom.check`, `cache.get_url`, `cache.set_url`, `token_buffer.acquire_key`, `kgs.allocate_range_block`, `kgs.replenish_key_pool`, and `kgs.worker.cycle`.
- Configure `OTEL_EXPORTER_OTLP_ENDPOINT` (e.g., `http://localhost:4318` locally or `http://jaeger:4318` in Docker Compose) to export traces via OTLP/HTTP to Jaeger, or set `OTEL_ENABLED=false` to disable tracing.

### 5. Grafana Dashboard & Operational Runbooks
- **Grafana Dashboard**: Auto-provisioned from [`observability/grafana/dashboards/url-shortener-overview.json`](observability/grafana/dashboards/url-shortener-overview.json) (*Distributed URL Shortener - Observability Overview*) with Prometheus and Jaeger datasources configured in [`observability/grafana/provisioning/`](observability/grafana/provisioning/).
- **Runbooks**: Alert rules map 1-to-1 to incident playbooks in [`docs/runbooks/README.md`](docs/runbooks/README.md):
  - [High Latency](docs/runbooks/high-latency.md) (`HighRedirectP95Latency`, `CriticalApiP99Latency`)
  - [High Error Rate](docs/runbooks/high-error-rate.md) (`HighApi5xxErrorRate`, `ElevatedClientErrorRate`)
  - [Low Cache Hit Ratio](docs/runbooks/low-cache-hit-ratio.md) (`LowRedisCacheHitRatio`)
  - [Key Pool & Buffer Depletion](docs/runbooks/key-pool-and-buffer-depletion.md) (`TokenBufferLow`, `TokenBufferEmergencyFallbackTriggered`, `KgsKeyPoolLow`, `KgsKeyPoolCritical`, `KgsWorkerTargetDown`)
  - [Redis Outage & Fail-Open](docs/runbooks/redis-outage-fail-open.md) (`BloomFilterFailOpenActive`, `RedisDisconnected`)
  - [MongoDB Connectivity Failure](docs/runbooks/mongodb-connectivity-failure.md) (`MongoDbDisconnected`)

### 6. Observability Environment Variables

| Variable | Default | Description |
|---|---|---|
| `LOG_LEVEL` | `info` (`silent` in `test`) | Pino log level (`fatal`, `error`, `warn`, `info`, `debug`, `trace`) |
| `LOG_PRETTY` | `false` | Enables `pino-pretty` formatted console logs |
| `SERVICE_NAME` | `url-shortener-api` | Service name attached to logs and `/health` (`url-shortener-kgs-worker` for KGS worker) |
| `WORKER_METRICS_PORT` | `9091` | HTTP port for KGS worker `/health`, `/ready`, and `/metrics` |
| `OTEL_ENABLED` | `true` | Set to `false` to disable OpenTelemetry SDK initialization |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | _(empty)_ | OTLP HTTP base URL for trace export (e.g., `http://jaeger:4318`) |
| `METRICS_TOKEN` | _(empty)_ | Optional bearer / `x-metrics-token` secret protecting `GET /metrics` |
| `READY_REQUIRE_REDIS` | `false` | When `true`, `GET /ready` returns `503` if Redis is disconnected |

---

## Getting Started

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) (v22+ recommended for running outside containers)

---

### Running via Docker Compose

Docker starts the React Frontend, Node.js Backend API, KGS Background Worker, MongoDB, and Redis in isolated containers:

1. **Clone the repository**
   ```bash
   git clone https://github.com/saumyaketu/distributed-url-shortener.git
   cd Distributed-URL-Shortener
   ```
2. **Configure Environment Variables**
   ```bash
   cp frontend/.env.sample frontend/.env
   cp backend/.env.sample backend/.env
   ```
3. **Build and Run the Containers**
   ```bash
   docker-compose up --build
   ```
   To also start the **Observability Stack** (Prometheus, Grafana, and Jaeger) using the `observability` Docker Compose profile:
   ```bash
   # Optional: export OTLP traces from backend and kgs-worker to Jaeger
   OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318 docker-compose --profile observability up --build
   ```

#### Access the Apps
* **Frontend:** `http://localhost:5173`
* **Backend API Server:** `http://localhost:5000` (Health: `/health`, Readiness: `/ready`, Metrics: `/metrics`)
* **KGS Worker Observability:** `http://localhost:9091` (Health: `/health`, Readiness: `/ready`, Metrics: `/metrics`)
* **Prometheus** *(with `--profile observability`)*: `http://localhost:9090`
* **Grafana** *(with `--profile observability`)*: `http://localhost:3000` (default credentials: `admin` / `admin`)
* **Jaeger UI** *(with `--profile observability`)*: `http://localhost:16686`

To stop containers:
```bash
docker-compose --profile observability down
```

---

### Running Manually for Development

1. **Start Backend API Server**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   *Runs server at `http://localhost:5000`*

2. **Start KGS Worker Daemon (Optional / Standalone)**
   ```bash
   cd backend
   npm run worker:kgs:dev
   ```
   *Continuously monitors and refills the Redis key pool in the background and exposes `/health`, `/ready`, and `/metrics` on port `9091`.*

3. **Start Frontend**
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```
   *Runs Vite hot-reloading server at `http://localhost:5173`*

---

## Testing Suite

The project includes an automated test suite verifying Key Generation, TokenBuffer concurrency, Redis pool replenishment, Bloom Filter DDoS defense, failover resilience, and observability instrumentation.

Run the core test suite:
```bash
cd backend
npm test
```

Run the observability test suite (or `npm run test:all` to run every suite):
```bash
cd backend
npm run test:observability
```

### Verified Test Cases:

#### 1. Key Generation Service (KGS) & TokenBuffer Tests (`npm run test:kgs`)
* **Test 1: Base-62 Range Generation & Uniqueness** (Generates 2,000+ keys with 0 collisions).
* **Test 2: Atomic Range Block Allocation** (Ensures discrete, non-overlapping numeric ranges leased from MongoDB).
* **Test 3: Redis Key Pool Replenishment** (Verifies centralized Redis list management).
* **Test 4: In-Memory Token Buffer & 0ms Fast Path** (Verifies sub-millisecond RAM retrieval).
* **Test 5: High-Concurrency Burst** (Simulates 300+ parallel requests with 100% uniqueness).

#### 2. Redis Bloom Filter Tests (`npm run test:bloom`)
* **Test 1: Hash Function Offsets** (Verifies uniform Kirsch-Mitzenmacher 32-bit hash distribution).
* **Test 2: Positive Lookup Guarantee** (100% detection on known short codes with 0 false negatives).
* **Test 3: Cache Penetration Rejection** (Rejects >99.9% of random bogus/malicious short codes).
* **Test 4: Sub-Millisecond Speed Benchmark** (Pipelined `client.multi()` execution).
* **Test 5: Streaming Cursor MongoDB Hydration** (Streams records in chunks via cursor, preventing Node.js Heap OOM).
* **Test 6: Distributed Fail-Open Resilience** (Guarantees zero split-brain false 404s and zero in-memory RAM leaks).

#### 3. Negative Tombstone Caching Tests (`npm run test:tombstone`)
* Verifies that expired URLs write a 24-hour negative tombstone into Redis, ensuring all subsequent requests serve `/expired` with 0 database reads.

#### 4. Observability Verification Tests (`npm run test:observability`)
* **Test 1: Health & Correlation ID Generation**: Verifies `/health` returns `200` and generates an `X-Correlation-Id` response header.
* **Test 2: Correlation ID Propagation**: Verifies incoming `x-correlation-id` headers are preserved and echoed back.
* **Test 3: Readiness Dependency Check**: Verifies `/ready` reports `mongodb` and `redis` dependency states.
* **Test 4: Prometheus Metrics Exposition**: Verifies `/metrics` exposes HTTP histograms/counters, redirect/cache/Bloom metrics, `token_buffer_depth`, `kgs_key_pool_depth`, and `dependency_up` with normalized route labels.
* **Test 5: OpenTelemetry Span & ALS Context**: Verifies active 32-char `traceId`, 16-char `spanId`, and `AsyncLocalStorage` correlation context inside `withSpan`.
