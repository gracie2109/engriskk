import { createSupabaseRemote, createSyncEngine, onAuthChange, type SyncEngine, type SyncReport } from '@lt90/data-access';
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { newId } from '../platform/ids';
import { appStorage } from '../platform/storage';
import { getSupabase } from '../platform/supabase';
import { useStoreInstance } from './AppProvider';

export type SyncContextValue = {
  /** False when Supabase is not configured: the app works as a guest only. */
  enabled: boolean;
  engine: SyncEngine | null;
  session: Session | null;
  lastReport: SyncReport | null;
  rejected: number;
  setLastReport: (r: SyncReport | null) => void;
};

const SyncContext = createContext<SyncContextValue>({ enabled: false, engine: null, session: null, lastReport: null, rejected: 0, setLastReport: () => undefined });

export const SyncProvider = ({ children }: { children: ReactNode }) => {
  const store = useStoreInstance();
  const client = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [lastReport, setLastReport] = useState<SyncReport | null>(null);
  const [rejected, setRejected] = useState(0);

  const engine = useMemo(
    () => (client ? createSyncEngine({ store, remote: createSupabaseRemote(client), storage: appStorage, newId }) : null),
    [client, store],
  );

  useEffect(() => {
    if (!engine || !client) return;
    void engine.start();
    const offRejected = engine.onRejected((n) => setRejected((r) => r + n));
    void client.auth.getSession().then(({ data }) => setSession(data.session));
    const offAuth = onAuthChange(client, setSession);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') void engine.syncNow().then(setLastReport);
    });
    return () => {
      engine.stop();
      offRejected();
      offAuth();
      sub.remove();
    };
  }, [engine, client]);

  const value = useMemo(() => ({ enabled: !!client, engine, session, lastReport, rejected, setLastReport }), [client, engine, session, lastReport, rejected]);
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
};

export const useSync = (): SyncContextValue => useContext(SyncContext);
