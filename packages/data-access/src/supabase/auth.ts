import type { Session } from '@supabase/supabase-js';
import type { LtClient } from './client';

export const OTP_LENGTH = 6;
export const RESEND_COOLDOWN_SEC = 60;

export type AuthResult = { ok: true } | { ok: false; message: string };

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** Vietnamese message for a Supabase auth error. */
export const authErrorMessage = (err: { message?: string; status?: number; code?: string }): string => {
  const code = err.code ?? '';
  if (err.status === 429 || code.includes('rate_limit')) return 'Bạn thử quá nhanh. Đợi một phút rồi thử lại.';
  if (code === 'otp_expired') return 'Mã đã hết hạn. Hãy gửi mã mới.';
  if (code === 'validation_failed' || /invalid/i.test(err.message ?? '')) return 'Mã không đúng. Kiểm tra lại rồi nhập lại.';
  return 'Có lỗi xảy ra. Kiểm tra mạng rồi thử lại.';
};

export const sendOtp = async (client: LtClient, email: string): Promise<AuthResult> => {
  const e = email.trim().toLowerCase();
  if (!emailOk(e)) return { ok: false, message: 'Email chưa đúng dạng.' };
  const { error } = await client.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true } });
  return error ? { ok: false, message: authErrorMessage(error) } : { ok: true };
};

export const verifyOtp = async (client: LtClient, email: string, token: string): Promise<AuthResult> => {
  const t = token.replace(/\s+/g, '');
  if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(t)) return { ok: false, message: `Mã gồm ${OTP_LENGTH} chữ số.` };
  const { error } = await client.auth.verifyOtp({ email: email.trim().toLowerCase(), token: t, type: 'email' });
  return error ? { ok: false, message: authErrorMessage(error) } : { ok: true };
};

export const signOut = async (client: LtClient): Promise<void> => {
  await client.auth.signOut();
};

/** Returns an unsubscribe function. */
export const onAuthChange = (client: LtClient, cb: (session: Session | null) => void): (() => void) => {
  const { data } = client.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
};

/** Asks the `delete-account` edge function to delete the signed-in user and all their rows. */
export const deleteAccount = async (client: LtClient): Promise<AuthResult> => {
  const { error } = await client.functions.invoke('delete-account', { method: 'POST' });
  return error ? { ok: false, message: 'Chưa xóa được tài khoản. Kiểm tra mạng rồi thử lại.' } : { ok: true };
};
