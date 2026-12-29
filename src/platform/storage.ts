import type { StorageBackend } from '../game/save';

export function createBrowserLocalStorageBackend(onStatusChange?: (ok: boolean) => void): StorageBackend {
  const memoryFallback = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      try {
        const val = window.localStorage.getItem(key);
        onStatusChange?.(true);
        return val;
      } catch {
        onStatusChange?.(false);
        return memoryFallback.get(key) ?? null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        window.localStorage.setItem(key, value);
        onStatusChange?.(true);
      } catch {
        onStatusChange?.(false);
        memoryFallback.set(key, value);
      }
    },
    removeItem(key: string): void {
      try {
        window.localStorage.removeItem(key);
        onStatusChange?.(true);
      } catch {
        onStatusChange?.(false);
        memoryFallback.delete(key);
      }
    },
  };
}
