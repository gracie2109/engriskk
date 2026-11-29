import { describe, expect, it, vi } from 'vitest';
import { authErrorMessage, sendOtp, verifyOtp } from '../src/supabase/auth';
import { createSupabase } from '../src/supabase/client';
import type { KeyValueStorage } from '../src/storage/types';
import type { LtClient } from '../src/supabase/client';

const fakeClient = (over: Partial<Record<'signInWithOtp' | 'verifyOtp', unknown>> = {}) =>
  ({ auth: { signInWithOtp: vi.fn().mockResolvedValue({ error: null }), verifyOtp: vi.fn().mockResolvedValue({ error: null }), ...over } }) as unknown as LtClient;

describe('otp auth', () => {
  it('rejects a bad email before calling the server', async () => {
    const c = fakeClient();
    expect((await sendOtp(c, 'nope')).ok).toBe(false);
    expect(c.auth.signInWithOtp).not.toHaveBeenCalled();
  });
  it('normalises the email when sending', async () => {
    const c = fakeClient();
    await sendOtp(c, '  A@B.com ');
    expect(c.auth.signInWithOtp).toHaveBeenCalledWith({ email: 'a@b.com', options: { shouldCreateUser: true } });
  });
  it('requires a 6 digit code and strips spaces', async () => {
    const c = fakeClient();
    expect((await verifyOtp(c, 'a@b.com', '12')).ok).toBe(false);
    expect((await verifyOtp(c, 'a@b.com', '123 456')).ok).toBe(true);
    expect(c.auth.verifyOtp).toHaveBeenCalledWith({ email: 'a@b.com', token: '123456', type: 'email' });
  });
  it('maps errors to Vietnamese messages', async () => {
    expect(authErrorMessage({ status: 429 })).toContain('quá nhanh');
    expect(authErrorMessage({ code: 'otp_expired' })).toContain('hết hạn');
    const c = fakeClient({ verifyOtp: vi.fn().mockResolvedValue({ error: { message: 'Token has expired or is invalid', code: 'otp_expired' } }) });
    const r = await verifyOtp(c, 'a@b.com', '123456');
    expect(r).toEqual({ ok: false, message: 'Mã đã hết hạn. Hãy gửi mã mới.' });
  });
});

describe('createSupabase', () => {
  const storage: KeyValueStorage = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} };
  it('refuses empty or secret keys', () => {
    expect(() => createSupabase('', 'k', storage)).toThrow();
    expect(() => createSupabase('http://x.test', 'sb_secret_abc', storage)).toThrow(/secret/);
  });
  it('creates a client with a publishable key', () => {
    expect(createSupabase('http://localhost:54321', 'sb_publishable_abc', storage)).toBeDefined();
  });
});
