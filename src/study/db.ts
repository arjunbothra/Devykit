"use client";

import { emptyState, type DocMeta, type DocState } from "./types";

/**
 * Tiny promise wrapper around IndexedDB. Everything lives in this browser
 * profile only: the PDFs themselves (as Blobs) and their annotations.
 */
const DB_NAME = "devykit-study";
const VERSION = 1;

let dbp: Promise<IDBDatabase> | null = null;
function db() {
  dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains("docs")) d.createObjectStore("docs", { keyPath: "id" });
      if (!d.objectStoreNames.contains("files")) d.createObjectStore("files");
      if (!d.objectStoreNames.contains("state")) d.createObjectStore("state");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbp = null; reject(req.error); };
  });
  return dbp;
}

function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req ? (req.result as T) : (undefined as T));
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

/** Stable id for a file: SHA-256 of its bytes, so reopening the same PDF resumes it. */
export async function fileId(blob: Blob) {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const listDocs = () => run<DocMeta[]>("docs", "readonly", (s) => s.getAll()).then((d) => d.sort((a, b) => b.openedAt - a.openedAt));
export const getMeta = (id: string) => run<DocMeta | undefined>("docs", "readonly", (s) => s.get(id));
export const getFile = (id: string) => run<Blob | undefined>("files", "readonly", (s) => s.get(id));
export const putMeta = (m: DocMeta) => run("docs", "readwrite", (s) => { s.put(m); });
export const putFile = (id: string, blob: Blob) => run("files", "readwrite", (s) => { s.put(blob, id); });

export async function getState(id: string): Promise<DocState> {
  const s = await run<DocState | undefined>("state", "readonly", (st) => st.get(id));
  return { ...emptyState(), ...(s ?? {}) };
}
export const putState = (id: string, state: DocState) => run("state", "readwrite", (s) => { s.put(state, id); });

export async function deleteDoc(id: string) {
  await run("docs", "readwrite", (s) => { s.delete(id); });
  await run("files", "readwrite", (s) => { s.delete(id); });
  await run("state", "readwrite", (s) => { s.delete(id); });
}

/** Remove the whole Study library (used by the Privacy Center's erase button). */
export function clearStudyLibrary() {
  dbp?.then((d) => d.close()).catch(() => {});
  dbp = null;
  return new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

/** Rough size of the library, for the Privacy Center. */
export async function libraryStats() {
  try {
    const docs = await listDocs();
    return { count: docs.length, bytes: docs.reduce((s, d) => s + d.size, 0) };
  } catch {
    return { count: 0, bytes: 0 };
  }
}
