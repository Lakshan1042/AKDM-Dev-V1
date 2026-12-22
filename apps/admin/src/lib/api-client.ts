import type { ApiResponse } from '@akdm/shared-types';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/admin/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { skipAuthRefresh?: boolean },
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const { skipAuthRefresh, ...fetchInit } = init ?? {};

  const doFetch = () =>
    fetch(url, {
      ...fetchInit,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...fetchInit.headers,
      },
    });

  let response = await doFetch();

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !path.includes('/admin/auth/login') &&
    !path.includes('/admin/auth/refresh')
  ) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await doFetch();
    }
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  if (!response.ok || (body && !body.success)) {
    throw new ApiClientError(
      body?.error?.message ?? `API request failed with status ${response.status}`,
      response.status,
      body?.error?.code,
      body?.error?.details,
    );
  }

  if (!body) {
    throw new ApiClientError('Empty response from server', response.status);
  }

  return body;
}
