import { decode, isGraphFile, type Community } from "./data";

// One validated, public graph per origin. A map keeps the same member indexes
// for its whole lifetime: revalidation only prepares the next visit.
const KEY = "/community/graph.json";
const HOUR = 3_600_000;
const MAX_AGE = 36 * HOUR;
const MAX_WAIT = 8000;
const SECOND_TRY = 2200;

type Snapshot = { text: string; community: Community };

function read(text: string): Snapshot | null {
  const json: unknown = JSON.parse(text);
  if (!isGraphFile(json) || !Number.isFinite(Date.parse(json.generatedAt)))
    return null;
  return { text, community: decode(json) };
}

type Saved = { text: string; savedAt: number; generatedAt: number };

// IndexedDB keeps the public snapshot across WebKit reloads. Never save
// private fields, searches, selected profiles or the visitor's position.
async function snapshot(write?: Snapshot) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("city-graph", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("snapshots");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  try {
    return await new Promise<Saved | undefined>((resolve, reject) => {
      const tx = db.transaction("snapshots", "readwrite");
      const store = tx.objectStore("snapshots");
      const result = store.get("current");
      let saved: Saved | undefined;
      result.onsuccess = () => {
        saved = result.result;
        const now = Date.now();
        if (
          saved &&
          (!Number.isFinite(saved.savedAt) ||
            saved.savedAt > now ||
            now - saved.savedAt > MAX_AGE)
        ) {
          store.delete("current");
          saved = undefined;
        }
        if (write) {
          // A slow tab must not roll back a newer snapshot from another tab.
          const generatedAt = Date.parse(write.community.generatedAt);
          if (
            !saved ||
            !Number.isFinite(saved.generatedAt) ||
            saved.generatedAt <= generatedAt
          ) {
            store.put(
              { text: write.text, savedAt: now, generatedAt },
              "current"
            );
          }
        }
      };
      tx.oncomplete = () => resolve(saved);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function lastGood() {
  try {
    const saved = await snapshot();
    if (!saved) return null;
    const data = read(saved.text);
    return data && { ...data, age: Date.now() - saved.savedAt };
  } catch {
    // Private mode, disabled storage and corrupt entries still work online.
    return null;
  }
}

function store(data: Snapshot) {
  void snapshot(data).catch(() => undefined);
}

async function fetchGraph(url: string, signal: AbortSignal) {
  try {
    const res = await fetch(url, { signal, credentials: "omit" });
    return res.ok ? read(await res.text()) : null;
  } catch {
    return null;
  }
}

// Try a second network path only if the first stalls or fails. Bound the
// whole transfer, including a body which stops after replying with HTTP 200.
export async function downloadGraph(primary: string, backup?: string) {
  const controller = new AbortController();
  const { signal } = controller;
  let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<Snapshot | null>(resolve => {
      let pending = 0;
      let triedBackup = false;
      function request(url: string) {
        pending++;
        void fetchGraph(url, signal).then(data => {
          pending--;
          if (signal.aborted) return;
          if (data) resolve(data);
          else if (backup && !triedBackup) fallback();
          else if (!pending) resolve(null);
        });
      }
      function fallback() {
        if (triedBackup || !backup) return;
        triedBackup = true;
        request(backup);
      }
      deadline = setTimeout(() => resolve(null), MAX_WAIT);
      if (backup) fallbackTimer = setTimeout(fallback, SECOND_TRY);
      request(primary);
    });
  } finally {
    clearTimeout(deadline);
    clearTimeout(fallbackTimer);
    controller.abort();
  }
}

export async function cachedGraph(url: string): Promise<Community | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const saved = await Promise.race([
    lastGood(),
    new Promise<null>(resolve => {
      timer = setTimeout(() => resolve(null), 180);
    }),
  ]);
  clearTimeout(timer);
  if (saved) {
    if (saved.age >= HOUR) {
      void downloadGraph(url, KEY).then(next => {
        if (next) store(next);
      });
    }
    return saved.community;
  }
  const data = await downloadGraph(url, KEY);
  if (data) store(data);
  return data?.community ?? null;
}
