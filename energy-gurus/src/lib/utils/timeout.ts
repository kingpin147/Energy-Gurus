/**
 * Races an external API promise against a timeout so stuck upstream requests
 * cannot pile up and exhaust server workers.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number = 10000,
  label: string = "External request"
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const TRANSIENT_ERROR_RE =
  /\b(429|502|503|504|ETIMEDOUT|ECONNRESET|EAI_AGAIN|RESOURCE_EXHAUSTED|UNAVAILABLE)\b|fetch failed|rate limit/i;

export function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const anyErr = err as { status?: number; code?: string | number; message?: string };
  if (typeof anyErr.status === "number" && [429, 502, 503, 504].includes(anyErr.status)) {
    return true;
  }
  const combined = `${anyErr.code ?? ""} ${anyErr.message ?? ""}`;
  return TRANSIENT_ERROR_RE.test(combined);
}

/**
 * Retries transient upstream failures with short jittered exponential backoff,
 * bounded overall by `withTimeout` so serverless routes never hang.
 */
export async function withBackoff<T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    baseDelayMs?: number;
    timeoutMs?: number;
    label?: string;
  } = {}
): Promise<T> {
  const {
    retries = 2,
    baseDelayMs = 250,
    timeoutMs = 12000,
    label = "External request",
  } = options;

  const run = async (): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastError = err;
        if (attempt === retries || !isTransientError(err)) {
          throw err;
        }
        const jitter = Math.floor(Math.random() * 100);
        const delay = baseDelayMs * 2 ** attempt + jitter;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    throw lastError;
  };

  return withTimeout(run(), timeoutMs, label);
}
