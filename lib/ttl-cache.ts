/**
 * Tiny TTL cache keyed by string (sheet id). Keying matters: on a warm
 * serverless instance more than one admin can hit the same module, so a
 * global cache would serve one admin's data to another.
 */
export function createTtlCache<T>(ttlMs: number) {
  const store = new Map<string, { at: number; value: T }>();
  return {
    get(key: string): T | undefined {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (Date.now() - hit.at >= ttlMs) {
        store.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key: string, value: T): void {
      store.set(key, { at: Date.now(), value });
    },
    clear(key?: string): void {
      if (key) store.delete(key);
      else store.clear();
    },
  };
}
