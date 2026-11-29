export type { KeyValueStorage } from './storage/types';
export { createSupabase, type LtClient } from './supabase/client';
export {
  OTP_LENGTH, RESEND_COOLDOWN_SEC, authErrorMessage, onAuthChange, sendOtp, signOut, verifyOtp,
  type AuthResult,
} from './supabase/auth';
