import type { User, Word, WordStats, WordsResponse } from "./types";

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || "Request failed", response.status);
  }
  return data as T;
}

export const api = {
  health: () => request<{ status: string }>("/api/health"),

  me: () => request<{ user: User | null }>("/api/auth/me"),

  register: (username: string, password: string) =>
    request<User>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    request<User>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),

  getWords: (params: Record<string, string | number | boolean | undefined>) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        search.set(key, String(value));
      }
    });
    return request<WordsResponse>(`/api/words?${search.toString()}`);
  },

  getStats: () => request<WordStats>("/api/words/stats"),

  updateUserWord: (wordId: number, body: { memorized?: boolean; liked?: boolean }) =>
    request<Word>(`/api/user-words/${wordId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

export { ApiError };
