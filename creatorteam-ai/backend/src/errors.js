// One error type for everything the API reports, so the app can show a clear
// message and know when a service still needs to be configured.
export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const notConfigured = (service, what) =>
  new ApiError(503, "service_not_configured", `${what} is not configured on the backend yet.`, { service });

export const badRequest = (message) => new ApiError(400, "bad_request", message);

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function errorMiddleware(log) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
    }
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: { code: "too_large", message: "The request is too large." } });
    }
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({ error: { code: "bad_json", message: "The request body is not valid JSON." } });
    }
    log.error?.(`Unhandled error on ${req.method} ${req.path}:`, err);
    res.status(500).json({ error: { code: "internal", message: "Something went wrong on the backend." } });
  };
}

/** Converts an error from an upstream provider into an ApiError with a readable message. */
export function upstreamError(service, err) {
  if (err instanceof ApiError) return err;
  const status = err?.status ?? err?.statusCode;
  const providerMessage =
    err?.error?.error?.message || err?.error?.message || err?.message || "Unknown error";
  if (status === 401 || status === 403) {
    return new ApiError(502, "upstream_auth", `${service} rejected the API key: ${providerMessage}`, { service });
  }
  if (status === 429) {
    return new ApiError(429, "upstream_rate_limited", `${service} is rate limiting requests or the account is out of credit: ${providerMessage}`, { service });
  }
  if (status === 400 || status === 404 || status === 422) {
    return new ApiError(400, "upstream_rejected", `${service} rejected the request: ${providerMessage}`, { service });
  }
  if (err?.name === "AbortError" || err?.code === "ETIMEDOUT") {
    return new ApiError(504, "upstream_timeout", `${service} took too long to respond.`, { service });
  }
  return new ApiError(502, "upstream_error", `${service} error: ${providerMessage}`, { service });
}
