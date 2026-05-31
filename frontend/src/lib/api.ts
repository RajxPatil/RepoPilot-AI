export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1";

export type User = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
};

export type Repository = {
  id: string;
  url: string;
  provider: string;
  owner: string;
  name: string;
  default_branch: string | null;
  status: string;
  file_count: number;
  total_bytes: number;
  language_summary: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type HealthResponse = {
  status: string;
  service: string;
  database: string;
  redis: string;
};

export type LoginResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("repopilot_token");
}

export function setToken(token: string): void {
  window.localStorage.setItem("repopilot_token", token);
}

export function clearToken(): void {
  window.localStorage.removeItem("repopilot_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const body = await response.json();
      message = body.detail ?? message;
    } catch {
      // keep default message
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function getCurrentUser(): Promise<User> {
  return request<User>("/auth/me");
}

export async function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/health");
}

export async function listRepositories(): Promise<Repository[]> {
  const response = await request<{ repositories: Repository[] }>("/repositories");
  return response.repositories;
}

export async function createRepository(url: string): Promise<Repository> {
  return request<Repository>("/repositories", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}
