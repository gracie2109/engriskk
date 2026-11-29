import type { KeyValueStorage } from '../storage/types';
import type { SyncMeta } from './types';

export const META_KEY = 'lt90:v2:meta';

export const loadMeta = async (storage: KeyValueStorage, newId: () => string): Promise<SyncMeta> => {
  try {
    const raw = await storage.getItem(META_KEY);
    if (raw) {
      const m = JSON.parse(raw) as Partial<SyncMeta>;
      if (typeof m.deviceId === 'string') return { deviceId: m.deviceId, ownerUserId: m.ownerUserId ?? null, pulled: m.pulled ?? {} };
    }
  } catch {
    // fall through to a fresh meta
  }
  const fresh: SyncMeta = { deviceId: newId(), ownerUserId: null, pulled: {} };
  await storage.setItem(META_KEY, JSON.stringify(fresh));
  return fresh;
};

export const saveMeta = (storage: KeyValueStorage, m: SyncMeta): Promise<void> => storage.setItem(META_KEY, JSON.stringify(m));
