-- Row level security. Every policy is `to authenticated` and compares (select auth.uid()) so Postgres evaluates it once per query.

alter table public.daily_tasks enable row level security;
create policy "daily_tasks_select_own" on public.daily_tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "daily_tasks_insert_own" on public.daily_tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "daily_tasks_update_own" on public.daily_tasks
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "daily_tasks_delete_own" on public.daily_tasks
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.activity enable row level security;
create policy "activity_select_own" on public.activity
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "activity_insert_own" on public.activity
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "activity_update_own" on public.activity
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "activity_delete_own" on public.activity
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.wrong_items enable row level security;
create policy "wrong_items_select_own" on public.wrong_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "wrong_items_insert_own" on public.wrong_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "wrong_items_update_own" on public.wrong_items
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "wrong_items_delete_own" on public.wrong_items
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.vocab_srs enable row level security;
create policy "vocab_srs_select_own" on public.vocab_srs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "vocab_srs_insert_own" on public.vocab_srs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "vocab_srs_update_own" on public.vocab_srs
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "vocab_srs_delete_own" on public.vocab_srs
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.user_words enable row level security;
create policy "user_words_select_own" on public.user_words
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_words_insert_own" on public.user_words
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_words_update_own" on public.user_words
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "user_words_delete_own" on public.user_words
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.dictation enable row level security;
create policy "dictation_select_own" on public.dictation
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "dictation_insert_own" on public.dictation
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dictation_update_own" on public.dictation
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "dictation_delete_own" on public.dictation
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.speaking_notes enable row level security;
create policy "speaking_notes_select_own" on public.speaking_notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "speaking_notes_insert_own" on public.speaking_notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "speaking_notes_update_own" on public.speaking_notes
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "speaking_notes_delete_own" on public.speaking_notes
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.attempts enable row level security;
create policy "attempts_select_own" on public.attempts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "attempts_insert_own" on public.attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "attempts_delete_own" on public.attempts
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.mock_results enable row level security;
create policy "mock_results_select_own" on public.mock_results
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "mock_results_insert_own" on public.mock_results
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mock_results_delete_own" on public.mock_results
  for delete to authenticated using ((select auth.uid()) = user_id);

-- profiles and settings: rows are created by trigger; no insert/delete policy.
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

alter table public.settings enable row level security;
create policy "settings_select_own" on public.settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "settings_update_own" on public.settings
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Table privileges for the authenticated role (RLS still applies). Start from nothing.
revoke all on all tables in schema public from authenticated;
grant select, update on public.profiles, public.settings to authenticated;
grant select, insert, update, delete on public.daily_tasks, public.activity, public.wrong_items, public.vocab_srs, public.user_words, public.dictation, public.speaking_notes to authenticated;
grant select, insert, delete on public.attempts, public.mock_results to authenticated;
