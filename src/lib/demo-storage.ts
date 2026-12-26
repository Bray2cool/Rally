import { createDemoChallenges, parseStoredChallenges, type Challenge } from "./challenges.ts";

export const STORAGE_KEY = "rally.demo.challenges.v1";

interface DemoSnapshot {
  challenges: Challenge[];
  storageWarning: string | null;
}

let snapshot: DemoSnapshot | null = null;
const listeners = new Set<() => void>();

// React needs a stable snapshot reference between changes. This store also lets
// the server render a loading state before browser-only storage is available.
export function readDemoSnapshot(): DemoSnapshot {
  if (snapshot) return snapshot;

  let challenges: Challenge[];
  let storageWarning: string | null = null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    challenges = saved === null ? createDemoChallenges() : parseStoredChallenges(saved);
  } catch {
    challenges = createDemoChallenges();
    storageWarning = "Saved demo data could not be read. Showing a fresh demo; new changes will try to save again.";
  }
  snapshot = { challenges, storageWarning };
  return snapshot;
}

export function readServerSnapshot(): null {
  return null;
}

export function saveDemoChallenges(challenges: Challenge[]): void {
  let storageWarning: string | null = null;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, challenges }));
  } catch {
    storageWarning = "Your browser could not save this change. It will last until you reload this tab.";
  }
  snapshot = { challenges, storageWarning };
  listeners.forEach((listener) => listener());
}

export function subscribeToDemo(listener: () => void): () => void {
  listeners.add(listener);
  function syncOtherTab(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      snapshot = null;
      listener();
    }
  }
  window.addEventListener("storage", syncOtherTab);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", syncOtherTab);
  };
}
