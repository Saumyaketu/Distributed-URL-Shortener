import { trace, SpanStatusCode } from "@opentelemetry/api";

const tracer = trace.getTracer("distributed-url-shortener");

export const withSpan = async (name, attributesOrFn, maybeFn) => {
  const attributes = typeof attributesOrFn === "function" ? {} : (attributesOrFn || {});
  const fn = typeof attributesOrFn === "function" ? attributesOrFn : maybeFn;

  return tracer.startActiveSpan(name, { attributes }, async (span) => {
    try {
      const result = await fn(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.recordException(error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error?.message || "Span error",
      });
      throw error;
    } finally {
      span.end();
    }
  });
};
