import type { AuthResponse } from "../types";
import { api } from "./client";

export const authApi = {
  register: (email: string, name: string, password: string) =>
    api.post<AuthResponse>("/auth/register", { email, name, password }),

  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }),

  me: () => api.get<AuthResponse["user"]>("/auth/me"),
};
