import { autoSave, createStore, loadState, type Action, type Store } from '@lt90/data-access';
import type { UserState } from '@lt90/core';
import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { newId } from '../platform/ids';
import { appStorage } from '../platform/storage';

const StoreContext = createContext<Store | null>(null);

/** Loads saved data once, then renders children with the store available. */
export const AppProvider = ({ children, fallback }: { children: ReactNode; fallback: ReactNode }) => {
  const [store, setStore] = useState<Store | null>(null);

  useEffect(() => {
    let stop: (() => Promise<void>) | undefined;
    let cancelled = false;
    void loadState(appStorage).then((initial) => {
      if (cancelled) return;
      const s = createStore(initial, { now: () => new Date(), newId });
      stop = autoSave(s, appStorage);
      setStore(s);
    });
    return () => {
      cancelled = true;
      void stop?.();
    };
  }, []);

  if (!store) return <>{fallback}</>;
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
};

export const useStoreInstance = (): Store => {
  const s = useContext(StoreContext);
  if (!s) throw new Error('AppProvider is missing');
  return s;
};

export const useAppState = <T,>(select: (s: UserState) => T): T => {
  const store = useStoreInstance();
  return select(useSyncExternalStore(store.subscribe, store.getState, store.getState));
};

export const useDispatch = (): ((a: Action) => void) => {
  const store = useStoreInstance();
  return useCallback((a: Action) => store.dispatch(a), [store]);
};

/** Today's study day (device time); refreshed when the app returns to the foreground (past midnight). */
export const useTodayYmd = () => {
  const store = useStoreInstance();
  const [today, setToday] = useState(store.today());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') setToday(store.today());
    });
    return () => sub.remove();
  }, [store]);
  return today;
};
