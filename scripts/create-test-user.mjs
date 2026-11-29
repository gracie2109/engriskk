#!/usr/bin/env node
// Creates a confirmed test user (service role). Local use only unless --allow-remote.
// node --env-file=.env.local scripts/create-test-user.mjs [--allow-remote]
// Needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TEST_USER_EMAIL, TEST_USER_PASSWORD in the environment.
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TEST_USER_EMAIL, TEST_USER_PASSWORD } = process.env;
const missing = Object.entries({ SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TEST_USER_EMAIL, TEST_USER_PASSWORD })
  .filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`Missing env: ${missing.join(', ')}`);
  process.exit(1);
}
const host = new URL(SUPABASE_URL).hostname;
const isLocal = host === 'localhost' || host === '127.0.0.1';
if (!isLocal && !process.argv.includes('--allow-remote')) {
  console.error(`Refusing to run against ${host}. Pass --allow-remote if this is your dev project.`);
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await admin.auth.admin.createUser({
  email: TEST_USER_EMAIL,
  password: TEST_USER_PASSWORD,
  email_confirm: true,
});
if (error) {
  if (/already|registered|exists/i.test(error.message)) {
    console.log('Test user already exists, nothing to do.');
    process.exit(0);
  }
  console.error(error.message);
  process.exit(1);
}
console.log(`Created test user ${data.user?.id}`);
