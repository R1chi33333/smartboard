import type { Project, Task, TaskCreate, TaskUpdate } from "../types";
import { api } from "./client";

export const projectsApi = {
  list: () => api.get<Project[]>("/projects"),
  create: (name: string, description?: string) =>
    api.post<Project>("/projects", { name, description }),
  get: (id: string) => api.get<Project>(`/projects/${id}`),
  update: (id: string, data: { name?: string; description?: string }) =>
    api.patch<Project>(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
};

export const tasksApi = {
  list: (projectId: string) =>
    api.get<Task[]>(`/projects/${projectId}/tasks`),
  create: (projectId: string, data: TaskCreate) =>
    api.post<Task>(`/projects/${projectId}/tasks`, data),
  update: (projectId: string, taskId: string, data: TaskUpdate) =>
    api.patch<Task>(`/projects/${projectId}/tasks/${taskId}`, data),
  move: (projectId: string, taskId: string, status: string, position: number) =>
    api.patch<Task>(`/projects/${projectId}/tasks/${taskId}/move`, { status, position }),
  delete: (projectId: string, taskId: string) =>
    api.delete(`/projects/${projectId}/tasks/${taskId}`),
};
