import { AsyncLocalStorage } from "node:async_hooks";

const requestStorage = new AsyncLocalStorage();
let traceContextProvider = null;

export const runWithRequestContext = (context, fn) => {
  return requestStorage.run(context, fn);
};

export const getRequestContext = () => {
  return requestStorage.getStore() || {};
};

export const getCorrelationId = () => {
  return requestStorage.getStore()?.correlationId || null;
};

export const registerTraceContextProvider = (providerFn) => {
  traceContextProvider = typeof providerFn === "function" ? providerFn : null;
};

export const getTraceContext = () => {
  if (!traceContextProvider) return {};
  try {
    return traceContextProvider() || {};
  } catch {
    return {};
  }
};
