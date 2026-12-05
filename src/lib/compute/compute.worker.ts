/** Web Worker untuk hitungan berat (lihat `tasks.ts`). Pesan: {id, task, args} → {id, result} | {id, error}. */
import {TASKS} from "./tasks";
import type {TaskName} from "./tasks";

type Request = {id: number; task: TaskName; args: unknown[]};

self.onmessage = (e: MessageEvent<Request>) => {
  const {id, task, args} = e.data;
  try {
    const result = (TASKS[task] as (...a: unknown[]) => unknown)(...args);
    self.postMessage({id, result});
  } catch (err) {
    self.postMessage({id, error: err instanceof Error ? err.message : String(err)});
  }
};
