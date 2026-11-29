export type { KeyValueStorage } from './storage/types';
export { createSupabase, type LtClient } from './supabase/client';
export {
  OTP_LENGTH, RESEND_COOLDOWN_SEC, authErrorMessage, deleteAccount, onAuthChange, sendOtp, signOut, verifyOtp,
  type AuthResult,
} from './supabase/auth';
export type { Action, Ctx } from './store/actions';
export { initialState } from './store/state';
export { reducer, withTotals, MAX_ATTEMPTS } from './store/reducer';
export { createStore, systemClock, type Clock, type Store } from './store/store';
export { STATE_KEY, autoSave, loadState } from './store/persist';
export { createSyncEngine, type SyncEngine, type SyncReport, type SignInResult } from './sync/engine';
export { createSupabaseRemote } from './sync/remote-supabase';
export { mergeRows } from './sync/merge';
export { deriveOps, allOps } from './sync/rows';
export type { Remote, Row, Table } from './sync/types';
export { hasChanges, parseV1, planImport, stableUuid, type ImportCounts, type ImportPlan } from './migrate/v1';
