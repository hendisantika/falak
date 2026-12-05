"use client";

/**
 * Jalankan hitungan berat di Web Worker bersama (satu worker untuk seluruh aplikasi).
 * Tanpa dukungan Worker, hitungan dijalankan di main thread lewat import dinamis.
 */
import {useEffect, useState} from "react";

import type {TaskArgs, TaskName, TaskResult} from "./tasks";

type Pending = {resolve: (v: unknown) => void; reject: (e: Error) => void};

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, Pending>();

function getWorker(): Worker | null {
  if (typeof Worker === "undefined") {
    return null;
  }
  if (!worker) {
    worker = new Worker(new URL("./compute.worker.ts", import.meta.url), {type: "module"});
    worker.onmessage = (e: MessageEvent<{id: number; result?: unknown; error?: string}>) => {
      const p = pending.get(e.data.id);
      pending.delete(e.data.id);
      if (e.data.error !== undefined) {
        p?.reject(new Error(e.data.error));
      } else {
        p?.resolve(e.data.result);
      }
    };
    worker.onerror = (e) => {
      // Worker gagal dimuat/crash: tolak semua permintaan; berikutnya dibuat ulang.
      for (const p of pending.values()) {
        p.reject(new Error(e.message || "Worker gagal"));
      }
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

export async function runCompute<K extends TaskName>(task: K, ...args: TaskArgs<K>): Promise<TaskResult<K>> {
  const w = getWorker();
  if (!w) {
    const {TASKS} = await import("./tasks");
    return (TASKS[task] as unknown as (...a: TaskArgs<K>) => TaskResult<K>)(...args);
  }
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve: resolve as (v: unknown) => void, reject});
    w.postMessage({id, task, args});
  });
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

  useEffect(() => {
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

  const previous = state?.data ?? null;
  return state?.key === key ? {data: state.data, previous, error: state.error} : {data: null, previous, error: null};
}
