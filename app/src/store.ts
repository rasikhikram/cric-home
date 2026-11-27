import AsyncStorage from "@react-native-async-storage/async-storage";
import type { MatchDoc } from "./lib/cricket/types";

const KEY = "crichome-scorer";

export type ScorerStore = {
  current: MatchDoc | null;
  archive: MatchDoc[];
};

const empty: ScorerStore = { current: null, archive: [] };
const listeners = new Set<() => void>();
let raw: string | null = null;

export function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function getRaw() {
  return raw;
}

function emit() {
  listeners.forEach((listener) => listener());
}

export async function hydrateStore() {
  raw = await AsyncStorage.getItem(KEY);
  emit();
}

export function parseStore(value: string | null): ScorerStore {
  if (!value) return empty;
  try {
    const parsed = JSON.parse(value) as ScorerStore;
    return {
      current: parsed.current ?? null,
      archive: Array.isArray(parsed.archive) ? parsed.archive : [],
    };
  } catch {
    return empty;
  }
}

function read() {
  return parseStore(raw);
}

function write(store: ScorerStore) {
  raw = JSON.stringify(store);
  emit();
  void AsyncStorage.setItem(KEY, raw);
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
    current: store.current?.id === id ? null : store.current,
    archive: store.archive.filter((match) => match.id !== id),
  });
}

export function exportStore() {
  return raw ?? JSON.stringify(empty);
}

export function importStore(text: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return false;
  }
  if (!parsed || typeof parsed !== "object") return false;
  const body = parsed as Partial<ScorerStore>;
  if (!("current" in body) && !("archive" in body)) return false;
  write({
    current: body.current ?? null,
    archive: Array.isArray(body.archive) ? body.archive : [],
  });
  return true;
}
