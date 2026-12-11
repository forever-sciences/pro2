"use client";

import { useCallback, useEffect, useState } from "react";

export function useApi<T>(url: string, intervalMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(payload.message ?? `请求失败 (${res.status})`);
        }
        const json = (await res.json()) as T;
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "网络异常");
        }
      } finally {
        if (!cancelled && intervalMs > 0) {
          timer = setTimeout(load, intervalMs);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [url, intervalMs, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return { data, error, reload };
}

export async function postJson<T>(
  url: string,
  body: unknown = {},
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) {
    throw new Error(json.message ?? `操作失败 (${res.status})`);
  }
  return json;
}
