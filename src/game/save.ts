import type { SaveState } from './types';
import { createInitialSaveState, validateAndMigrateSave } from './validation';

export interface StorageBackend {
  getItem(key: string): Promise<string | null> | string | null;
  setItem(key: string, value: string): Promise<void> | void;
  removeItem(key: string): Promise<void> | void;
}

export const DEFAULT_SAVE_KEY = 'mmt_save_v1';
export const DEFAULT_BACKUP_KEY = 'mmt_save_v1_backup';

export interface SaveLoadResult {
  state: SaveState;
  recoveredFromBackup: boolean;
  persistenceAvailable: boolean;
}

export function parseSavePair(
  primaryRaw: string | null,
  backupRaw: string | null,
): { state: SaveState; recoveredFromBackup: boolean } {
  let primary: SaveState | null = null;
  let backup: SaveState | null = null;

  if (primaryRaw) {
    try {
      primary = validateAndMigrateSave(JSON.parse(primaryRaw));
    } catch {
      primary = null;
    }
  }

  if (backupRaw) {
    try {
      backup = validateAndMigrateSave(JSON.parse(backupRaw));
    } catch {
      backup = null;
    }
  }

  if (primary && backup) {
    // Prefer single valid highest-revision snapshot; never merge or add balances
    return {
      state: primary.revision >= backup.revision ? primary : backup,
      recoveredFromBackup: backup.revision > primary.revision,
    };
  }
  if (primary) {
    return { state: primary, recoveredFromBackup: false };
  }
  if (backup) {
    return { state: backup, recoveredFromBackup: true };
  }

  return { state: createInitialSaveState(), recoveredFromBackup: false };
}

export class SerializedSaveManager {
  private queue: Promise<void> = Promise.resolve();
  private memoryStore = new Map<string, string>();
  private backend: StorageBackend;
  private saveKey: string;
  private backupKey: string;
  public persistenceAvailable = true;

  constructor(
    backend?: StorageBackend,
    saveKey = DEFAULT_SAVE_KEY,
    backupKey = DEFAULT_BACKUP_KEY,
  ) {
    this.backend = backend ?? this.createLocalBackend();
    this.saveKey = saveKey;
    this.backupKey = backupKey;
  }

  private createLocalBackend(): StorageBackend {
    return {
      getItem: (key) => {
        try {
          return window.localStorage.getItem(key);
        } catch {
          this.persistenceAvailable = false;
          return this.memoryStore.get(key) ?? null;
        }
      },
      setItem: (key, value) => {
        try {
          window.localStorage.setItem(key, value);
          this.persistenceAvailable = true;
        } catch {
          this.persistenceAvailable = false;
          this.memoryStore.set(key, value);
        }
      },
      removeItem: (key) => {
        try {
          window.localStorage.removeItem(key);
        } catch {
          this.persistenceAvailable = false;
          this.memoryStore.delete(key);
        }
      },
    };
  }

  public setBackend(backend: StorageBackend, saveKey = this.saveKey, backupKey = this.backupKey): void {
    this.backend = backend;
    this.saveKey = saveKey;
    this.backupKey = backupKey;
  }

  public async load(): Promise<SaveLoadResult> {
    let primaryRaw: string | null = null;
    let backupRaw: string | null = null;

    try {
      primaryRaw = await this.backend.getItem(this.saveKey);
      backupRaw = await this.backend.getItem(this.backupKey);
    } catch {
      this.persistenceAvailable = false;
      primaryRaw = this.memoryStore.get(this.saveKey) ?? null;
      backupRaw = this.memoryStore.get(this.backupKey) ?? null;
    }

    const parsed = parseSavePair(primaryRaw, backupRaw);
    return {
      state: parsed.state,
      recoveredFromBackup: parsed.recoveredFromBackup,
      persistenceAvailable: this.persistenceAvailable,
    };
  }

  public save(state: SaveState): Promise<boolean> {
    const serialized = JSON.stringify(state);
    this.queue = this.queue.then(async () => {
      try {
        const previousValid = await this.backend.getItem(this.saveKey);
        if (previousValid) {
          try {
            const parsedPrev = validateAndMigrateSave(JSON.parse(previousValid));
            if (parsedPrev) {
              await this.backend.setItem(this.backupKey, previousValid);
            }
          } catch {
            // Do not overwrite good backup with corrupt primary
          }
        }
        await this.backend.setItem(this.saveKey, serialized);
        this.persistenceAvailable = true;
      } catch {
        this.persistenceAvailable = false;
        this.memoryStore.set(this.saveKey, serialized);
      }
    });
    return this.queue.then(() => this.persistenceAvailable);
  }

  public async clear(): Promise<void> {
    this.queue = this.queue.then(async () => {
      this.memoryStore.clear();
      try {
        await this.backend.removeItem(this.saveKey);
        await this.backend.removeItem(this.backupKey);
      } catch {
        this.persistenceAvailable = false;
      }
    });
    return this.queue;
  }
}
