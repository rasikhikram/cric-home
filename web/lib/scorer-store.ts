import type { MatchDoc } from "./cricket/types";

const KEY = "crichome-scorer";
const EVENT = "crichome-scorer";

export type ScorerStore = {
  current: MatchDoc | null;
  archive: MatchDoc[];
};

const empty: ScorerStore = { current: null, archive: [] };

export function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function readRaw() {
  return window.localStorage.getItem(KEY);
}

export function parseStore(raw: string | null): ScorerStore {
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw) as ScorerStore;
    return {
      current: parsed.current ?? null,
      archive: Array.isArray(parsed.archive) ? parsed.archive : [],
    };
  } catch {
    return empty;
  }
}

function read(): ScorerStore {
  if (typeof window === "undefined") return empty;
  return parseStore(window.localStorage.getItem(KEY));
}

function write(store: ScorerStore) {
  window.localStorage.setItem(KEY, JSON.stringify(store));
  window.dispatchEvent(new Event(EVENT));
}

function worthKeeping(doc: MatchDoc | null) {
  return Boolean(doc && (doc.events.length > 0 || doc.players.length > 0));
}

export function beginMatch(doc: MatchDoc) {
  const store = read();
  const archive =
    worthKeeping(store.current) && store.current
      ? [store.current, ...store.archive].slice(0, 12)
      : store.archive;
  write({ current: doc, archive });
}

export function updateCurrent(change: (doc: MatchDoc) => MatchDoc) {
  const store = read();
  if (!store.current) return;
  write({ ...store, current: change(store.current) });
}

export function discardCurrent() {
  const store = read();
  write({ ...store, current: null });
}

export function resumeArchived(id: string) {
  const store = read();
  const found = store.archive.find((match) => match.id === id);
  if (!found) return;
  const rest = store.archive.filter((match) => match.id !== id);
  const archive =
    worthKeeping(store.current) && store.current
      ? [store.current, ...rest].slice(0, 12)
      : rest;
  write({ current: found, archive });
}

export function removeArchived(id: string) {
  const store = read();
  write({
    ...store,
    archive: store.archive.filter((match) => match.id !== id),
  });
}
