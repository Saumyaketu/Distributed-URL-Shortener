import assert from "node:assert/strict";
import app from "../src/app.js";
import { getRequestContext, getTraceContext, runWithRequestContext } from "../src/observability/context.js";
import { registerMetricCollectors } from "../src/observability/metrics.js";
import { withSpan } from "../src/observability/tracer.js";
import { shutdownTracing } from "../src/observability/tracing.js";

const run = async () => {
  console.log("\n========================================================");
  console.log(" DISTRIBUTED URL SHORTENER - OBSERVABILITY TEST SUITE");
  console.log("========================================================\n");

  registerMetricCollectors({
    getBufferDepth: () => 42,
    getPoolDepth: async () => 1500,
    isMongoConnected: () => true,
    isRedisConnected: () => true,
  });

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, () => resolve(srv));
  });

  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health endpoint & correlation ID generation
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    assert.ok(healthRes.headers.get("x-correlation-id"), "Expected generated X-Correlation-Id header");
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, "ok");
    console.log("Test 1 (/health + generated X-Correlation-Id): PASSED");

    // 2. Correlation ID propagation
    const customCorrelationId = "corr-verify-12345";
    const rootRes = await fetch(`${baseUrl}/`, {
      headers: { "x-correlation-id": customCorrelationId },
    });
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.headers.get("x-correlation-id"), customCorrelationId);
    console.log("Test 2 (X-Correlation-Id propagation): PASSED");

    // 3. Readiness endpoint
    const readyRes = await fetch(`${baseUrl}/ready`);
    const readyJson = await readyRes.json();
    assert.ok(readyRes.status === 200 || readyRes.status === 503);
    assert.ok(readyJson.dependencies?.mongodb);
    assert.ok(readyJson.dependencies?.redis);
    console.log("Test 3 (/ready dependency check): PASSED");

    // 4. Prometheus metrics endpoint & expected metric families
    const metricsRes = await fetch(`${baseUrl}/metrics`);
    assert.equal(metricsRes.status, 200);
    const metricsText = await metricsRes.text();

    const expectedMetrics = [
      "http_request_duration_seconds_bucket",
      "http_requests_total",
      "url_redirects_total",
      "redis_cache_operations_total",
      "bloom_filter_checks_total",
      'token_buffer_depth{app="distributed-url-shortener"} 42',
      'kgs_key_pool_depth{app="distributed-url-shortener"} 1500',
      "dependency_up",
    ];
    for (const metric of expectedMetrics) {
      assert.ok(metricsText.includes(metric), `Missing metric in /metrics output: ${metric}`);
    }
    assert.ok(metricsText.includes('route="/"'), "Expected normalized route label on HTTP metrics");
    console.log("Test 4 (/metrics exposition & collectors): PASSED");

    // 5. OpenTelemetry active span + AsyncLocalStorage correlation context
    await runWithRequestContext({ correlationId: "span-corr-1", requestId: "span-req-1" }, async () => {
      await withSpan("test.observability.span", { "test.attr": "ok" }, async () => {
        const reqCtx = getRequestContext();
        const traceCtx = getTraceContext();
        assert.equal(reqCtx.correlationId, "span-corr-1");
        assert.ok(traceCtx.traceId && traceCtx.traceId.length === 32, "Expected active 32-char OTel traceId");
        assert.ok(traceCtx.spanId && traceCtx.spanId.length === 16, "Expected active 16-char OTel spanId");
      });
    });
    console.log("Test 5 (OpenTelemetry span + ALS trace/correlation context): PASSED");

    console.log("\nALL OBSERVABILITY TESTS PASSED!");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await shutdownTracing().catch(() => {});
  }
};

run().catch((err) => {
  console.error("Observability test suite failed:", err);
  process.exit(1);
});
