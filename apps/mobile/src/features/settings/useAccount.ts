import { RESEND_COOLDOWN_SEC, deleteAccount, sendOtp, signOut as signOutClient, verifyOtp } from '@lt90/data-access';
import { useEffect, useRef, useState } from 'react';
import { getSupabase } from '../../platform/supabase';
import { useAppState, useDispatch, useStoreInstance } from '../../state/AppProvider';
import { useSync } from '../../state/SyncProvider';

export type LinkChoice = null | 'merge-or-discard' | 'switch-account';

export const useAccount = () => {
  const { enabled, engine, session, lastReport, rejected, setLastReport } = useSync();
  const store = useStoreInstance();
  const dispatch = useDispatch();
  const hasLocalData = useAppState((s) => s.profile !== null || s.attempts.length > 0 || Object.keys(s.done).length > 0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [choice, setChoice] = useState<LinkChoice>(null);
  const linking = useRef<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // After sign-in: decide how to attach this device's data to the account.
  useEffect(() => {
    const userId = session?.user.id;
    if (!engine || !userId || engine.ownerUserId() === userId || linking.current === userId) return;
    linking.current = userId;
    void (async () => {
      const owner = engine.ownerUserId();
      if (owner !== null) return setChoice('switch-account');
      if (hasLocalData && (await engine.serverHasData())) return setChoice('merge-or-discard');
      setLastReport((await engine.signIn(userId, 'merge')).report ?? null);
    })();
  }, [session, engine, hasLocalData, setLastReport]);

  const client = getSupabase();
  const send = async () => {
    if (!client) return;
    setBusy(true);
    const r = await sendOtp(client, email);
    setBusy(false);
    setMessage(r.ok ? 'Đã gửi mã 6 số tới email của bạn.' : r.message);
    if (r.ok) {
      setStep('code');
      setCooldown(RESEND_COOLDOWN_SEC);
    }
  };
  const verify = async () => {
    if (!client) return;
    setBusy(true);
    const r = await verifyOtp(client, email, code);
    setBusy(false);
    setMessage(r.ok ? null : r.message);
  };
  const resolve = async (mode: 'merge' | 'discard-local') => {
    const userId = session?.user.id;
    if (!engine || !userId) return;
    setChoice(null);
    setLastReport((await engine.signIn(userId, mode)).report ?? null);
  };
  const signOut = async () => {
    if (!client || !engine) return;
    await engine.signOut();
    await signOutClient(client);
    dispatch({ type: 'reset' }); // shared devices: do not leave the account's data behind
    linking.current = null;
    setStep('email');
    setCode('');
  };
  const syncNow = async () => {
    if (!engine) return;
    setBusy(true);
    setLastReport(await engine.syncNow());
    setBusy(false);
  };
  /** Deletes the account on the server (all rows cascade), then clears this device. */
  const deleteAccountNow = async (): Promise<string | null> => {
    if (!client) return 'Chưa nối với máy chủ.';
    setBusy(true);
    const r = await deleteAccount(client);
    setBusy(false);
    if (!r.ok) return r.message;
    await signOut();
    return null;
  };
  const deleteServerData = async () => {
    if (!engine) return false;
    const ok = await engine.resetRemote();
    if (ok) dispatch({ type: 'reset' });
    return ok;
  };

  return {
    enabled, signedInAs: session?.user.email ?? null, email, setEmail, code, setCode, step, busy, message, cooldown,
    choice, resolve, send, verify, signOut, syncNow, deleteServerData, deleteAccountNow, lastReport, rejected,
    pending: engine?.pending() ?? 0, hasLocalData, store,
  };
};
