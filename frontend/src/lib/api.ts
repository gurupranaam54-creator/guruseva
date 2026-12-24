import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { SiteConfig, User } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

function readError(body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map(({ loc, msg }: { loc: (string | number)[]; msg: string }) => {
        const field = String(loc.at(-1) ?? "").replaceAll("_", " ");
        return msg.startsWith("Value error, ")
          ? msg.slice("Value error, ".length)
          : `${field}: ${msg}`;
      })
      .join("\n");
  }
  return "Something went wrong. Please try again.";
}

export async function api<T>(path: string, method: Method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("We could not reach the website. Please check your connection.", 0);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(readError(data), response.status);
  return data as T;
}

/** Load data. The path doubles as the cache key. */
export function useApi<T>(path: string, enabled = true) {
  return useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled });
}

/** Change data, then refresh everything on screen so counts and lists agree. */
export function useAction<Input = void, Output = unknown>(
  run: (input: Input) => Promise<Output>,
  options: { success?: string; onSuccess?: (output: Output) => void } = {},
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async (output) => {
      if (options.success) toast.success(options.success);
      options.onSuccess?.(output);
      await client.invalidateQueries();
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useMe() {
  const query = useApi<User | null>("/auth/me");
  const user = query.data ?? null;
  const isMember = user?.status === "approved";
  return { ...query, user, isMember, isAdmin: isMember && user?.role === "admin" };
}

export const useSiteConfig = () => useApi<SiteConfig>("/config").data;
