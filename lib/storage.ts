import { SkySketchProject } from "@/types/project";
import { createDefaultKeyframes, DEFAULT_SETTINGS } from "./templates";

const PROJECTS_STORAGE_KEY = "skysketch_projects_v1";
const ACTIVE_PROJECT_KEY = "skysketch_active_project_v1";

export function createBlankProject(name = "Untitled Light Show"): SkySketchProject {
  const now = new Date().toISOString();
  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    description: "Custom 3D aerial drone light choreography",
    createdAt: now,
    updatedAt: now,
    settings: { ...DEFAULT_SETTINGS },
    keyframes: createDefaultKeyframes(),
  };
}

export function loadSavedProjects(): SkySketchProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectToStorage(project: SkySketchProject): SkySketchProject[] {
  if (typeof window === "undefined") return [];
  const existing = loadSavedProjects();
  const updated: SkySketchProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  const idx = existing.findIndex((p) => p.id === updated.id);
  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? updated : p))
      : [updated, ...existing];
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
    window.localStorage.setItem(ACTIVE_PROJECT_KEY, updated.id);
  } catch {
    // Ignore storage quota errors cleanly
  }
  return next;
}

export function deleteProjectFromStorage(projectId: string): SkySketchProject[] {
  if (typeof window === "undefined") return [];
  const next = loadSavedProjects().filter((p) => p.id !== projectId);
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function getProjectById(projectId: string): SkySketchProject | null {
  const all = loadSavedProjects();
  return all.find((p) => p.id === projectId) ?? null;
}

export function setActiveProjectId(projectId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  } catch {
    // Ignore
  }
}

export function getActiveProjectId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}
