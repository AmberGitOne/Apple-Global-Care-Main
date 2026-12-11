import { API_BASE_URL } from "./config";
import { getAccessToken, getRefreshToken, setAccessToken, setRefreshToken, clearSession } from "./token-store";

// Mirrors the backend's TransformInterceptor envelope exactly (see
// backend/src/common/interceptors/transform.interceptor.ts).
export interface ApiEnvelope<T> {
  data: T;
  meta?: { total?: number; page?: number; pageSize?: number } & Record<string, unknown>;
}

// Mirrors the backend's AllExceptionsFilter error shape exactly (see
// backend/src/common/filters/all-exceptions.filter.ts).
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

export class ApiError extends Error {
  statusCode: number;
  error: string;
  path: string;

  constructor(body: ApiErrorBody) {
    super(Array.isArray(body.message) ? body.message.join(", ") : body.message);
    this.name = "ApiError";
    this.statusCode = body.statusCode;
    this.error = body.error;
    this.path = body.path;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /** Skip attaching the Authorization header (login/register/refresh/public routes). */
  skipAuth?: boolean;
  /** Skip the automatic refresh-and-retry-once behaviour on a 401. */
  skipRefreshRetry?: boolean;
};

let refreshPromise: Promise<boolean> | null = null;

/** Calls POST /auth/refresh with the stored refresh token; updates the stored
 *  access/refresh tokens on success. De-duplicated so concurrent 401s only
 *  trigger one refresh call. */
async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearSession();
        return false;
      }
      const json = (await res.json()) as ApiEnvelope<{ accessToken: string; refreshToken: string }>;
      setAccessToken(json.data.accessToken);
      setRefreshToken(json.data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Typed fetch wrapper for the NestJS backend. Automatically:
 *  - prefixes API_BASE_URL and serialises a JSON body
 *  - attaches `Authorization: Bearer <accessToken>` unless skipAuth
 *  - on a 401, tries exactly one silent refresh + retry before giving up
 *  - unwraps the backend's { data, meta } envelope and throws ApiError on failure
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth, skipRefreshRetry, headers, ...rest } = options;

  // FormData bodies (file uploads — see api.postForm below) must NOT be
  // JSON.stringify'd or given an explicit Content-Type: the browser sets its
  // own `multipart/form-data; boundary=...` header automatically only when
  // the fetch body is a real FormData instance and Content-Type is left
  // unset. Setting it manually (or stringifying the FormData, which turns it
  // into "[object FormData]") silently breaks the upload with no clear error.
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const doFetch = async (): Promise<Response> => {
    const finalHeaders: HeadersInit = {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...headers,
    };
    if (!skipAuth) {
      const token = getAccessToken();
      if (token) (finalHeaders as Record<string, string>).Authorization = `Bearer ${token}`;
    }
    return fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let res = await doFetch();

  if (res.status === 401 && !skipAuth && !skipRefreshRetry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await doFetch();
    }
  }

  if (!res.ok) {
    let errorBody: ApiErrorBody;
    try {
      errorBody = await res.json();
    } catch {
      errorBody = {
        statusCode: res.status,
        error: res.statusText,
        message: res.statusText,
        path,
        timestamp: new Date().toISOString(),
      };
    }
    throw new ApiError(errorBody);
  }

  // 204 No Content or an empty body: nothing to unwrap.
  const text = await res.text();
  if (!text) return undefined as T;

  const json = JSON.parse(text) as ApiEnvelope<unknown>;

  // Paginated list endpoints: the backend's TransformInterceptor (see
  // backend/src/common/interceptors/transform.interceptor.ts) special-cases
  // { items, total, page, pageSize } results by sending `data` as the bare
  // items array and moving total/page/pageSize into `meta`. Every resource
  // client (tickets.ts, suppliers.ts, ...) types these calls as
  // Paginated<T> = { items, total, page, pageSize }, so reconstruct that
  // exact shape here — once, for every caller — rather than returning the
  // bare array and leaving every call site to guess/break on `res.items`
  // being undefined.
  if (json.meta && typeof json.meta.total === "number" && Array.isArray(json.data)) {
    return {
      items: json.data,
      total: json.meta.total,
      page: json.meta.page,
      pageSize: json.meta.pageSize,
    } as T;
  }

  return json.data as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "PATCH", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};
