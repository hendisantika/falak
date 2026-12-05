"use client";

/**
 * Jalankan hitungan berat di Web Worker (pool kecil bersama untuk seluruh aplikasi) agar main thread tetap
 * responsif. Hasil disimpan di cache memori per argumen, jadi kembali ke halaman/tahun yang sama langsung tampil.
 * Tanpa dukungan Worker, hitungan dijalankan di main thread lewat import dinamis.
 */
import {useEffect, useState} from "react";

import type {TaskArgs, TaskName, TaskResult} from "./tasks";

type Pending = {resolve: (v: unknown) => void; reject: (e: Error) => void};
type Slot = {worker: Worker; busy: number};

/** Dua worker: tugas di satu halaman (mis. rashdul Matahari & Bulan) berjalan paralel, bukan antre. */
const POOL_SIZE = 2;
const CACHE_LIMIT = 64;

const pool: (Slot | null)[] = [];
let seq = 0;
const pending = new Map<number, Pending & {slot: Slot}>();
const cache = new Map<string, unknown>();

function createSlot(index: number): Slot {
  const slot: Slot = {worker: new Worker(new URL("./compute.worker.ts", import.meta.url), {type: "module"}), busy: 0};
  slot.worker.onmessage = (e: MessageEvent<{id: number; result?: unknown; error?: string}>) => {
    const p = pending.get(e.data.id);
    pending.delete(e.data.id);
    slot.busy--;
    if (e.data.error !== undefined) {
      p?.reject(new Error(e.data.error));
    } else {
      p?.resolve(e.data.result);
    }
  };
  slot.worker.onerror = (e) => {
    // Worker gagal dimuat/crash: tolak permintaannya; slot dibuat ulang pada permintaan berikutnya.
    for (const [id, p] of pending) {
      if (p.slot === slot) {
        p.reject(new Error(e.message || "Worker gagal"));
        pending.delete(id);
      }
    }
    slot.worker.terminate();
    pool[index] = null;
  };
  return slot;
}

/** Worker paling senggang; worker baru dibuat bila semua sibuk dan pool belum penuh. */
function pickSlot(): Slot | null {
  if (typeof Worker === "undefined") {
    return null;
  }
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2;
  const size = Math.max(1, Math.min(POOL_SIZE, cores - 1));
  let best: Slot | null = null;
  for (let i = 0; i < size; i++) {
    const slot = pool[i];
    if (!slot) {
      if (!best || best.busy > 0) {
        pool[i] = createSlot(i);
        return pool[i];
      }
      continue;
    }
    if (!best || slot.busy < best.busy) {
      best = slot;
    }
  }
  return best;
}

function remember(key: string, value: unknown) {
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > CACHE_LIMIT) {
    cache.delete(cache.keys().next().value!);
  }
}

export async function runCompute<K extends TaskName>(task: K, ...args: TaskArgs<K>): Promise<TaskResult<K>> {
  const key = JSON.stringify([task, args]);
  if (cache.has(key)) {
    return cache.get(key) as TaskResult<K>;
  }
  const slot = pickSlot();
  let result: TaskResult<K>;
  if (!slot) {
    const {TASKS} = await import("./tasks");
    result = (TASKS[task] as unknown as (...a: TaskArgs<K>) => TaskResult<K>)(...args);
  } else {
    const id = ++seq;
    slot.busy++;
    result = await new Promise<TaskResult<K>>((resolve, reject) => {
      pending.set(id, {resolve: resolve as (v: unknown) => void, reject, slot});
      slot.worker.postMessage({id, task, args});
    });
  }
  remember(key, result);
  return result;
}

/** Hasil yang sudah ada di cache (tanpa menunggu), atau undefined. */
function cached(key: string): unknown {
  return cache.get(key);
}

/**
 * Hasil `task(...args)` dari worker; `data` null selama dihitung, `previous` = hasil terakhir untuk argumen
 * sebelumnya (agar tampilan tidak berkedip). Dihitung ulang bila argumen berubah.
 */
export function useCompute<K extends TaskName>(
  task: K,
  ...args: TaskArgs<K>
): {data: TaskResult<K> | null; previous: TaskResult<K> | null; error: string | null} {
  const key = JSON.stringify([task, args]);
  const [state, setState] = useState<{key: string; data: TaskResult<K> | null; error: string | null} | null>(null);
  const hit = cached(key) as TaskResult<K> | undefined;

  useEffect(() => {
    if (cached(key) !== undefined) {
      return;
    }
    let cancelled = false;
    const [t, a] = JSON.parse(key) as [K, TaskArgs<K>];
    runCompute(t, ...a).then(
      (data) => !cancelled && setState({key, data, error: null}),
      (err: Error) => !cancelled && setState({key, data: null, error: err.message}),
    );
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (hit !== undefined) {
    return {data: hit, previous: hit, error: null};
  }
  const previous = state?.data ?? null;
  return state?.key === key ? {data: state.data, previous, error: state.error} : {data: null, previous, error: null};
}

/**
 * Banyak panggilan `task` sekaligus (mis. satu per tahun) yang dibagi ke pool worker; tiap hasil tampil
 * begitu selesai. Elemen: hasil, `null` selama dihitung, atau `undefined` bila gagal.
 */
export function useComputeEach<K extends TaskName>(task: K, argsList: TaskArgs<K>[]): (TaskResult<K> | null | undefined)[] {
  const keys = argsList.map((a) => JSON.stringify([task, a]));
  const listKey = JSON.stringify(keys);
  const [done, setDone] = useState<Record<string, TaskResult<K> | undefined>>({});

  useEffect(() => {
    let cancelled = false;
    for (const key of JSON.parse(listKey) as string[]) {
      if (cached(key) !== undefined) {
        continue;
      }
      const [t, a] = JSON.parse(key) as [K, TaskArgs<K>];
      runCompute(t, ...a).then(
        (r) => !cancelled && setDone((d) => ({...d, [key]: r})),
        () => !cancelled && setDone((d) => ({...d, [key]: undefined})),
      );
    }
    return () => {
      cancelled = true;
    };
  }, [listKey]);

  return keys.map((k) => {
    const hit = cached(k) as TaskResult<K> | undefined;
    if (hit !== undefined) {
      return hit;
    }
    return k in done ? done[k] : null;
  });
}
