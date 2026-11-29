-- Create profile + settings for every new auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep at most 2000 attempts per user (the client keeps 800).
create or replace function public.trim_attempts()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.attempts a
  where a.user_id = new.user_id
    and a.id in (select id from public.attempts where user_id = new.user_id
                 order by created_at desc offset 2000);
  return null;
end $$;
revoke execute on function public.trim_attempts() from public, anon, authenticated;
create trigger attempts_trim after insert on public.attempts
  for each row execute function public.trim_attempts();

-- Row limits per user so one account cannot fill the free-tier database.
-- Usage: create trigger ... execute function public.enforce_row_limit('<max>').
create or replace function public.enforce_row_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  max_rows integer := tg_argv[0]::integer;
  current_rows integer;
begin
  execute format('select count(*) from %I.%I where user_id = $1', tg_table_schema, tg_table_name)
    into current_rows using new.user_id;
  if current_rows >= max_rows then
    raise exception 'row limit reached for %', tg_table_name using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_row_limit() from public, anon, authenticated;

create trigger mock_results_limit before insert on public.mock_results
  for each row execute function public.enforce_row_limit('500');
create trigger user_words_limit before insert on public.user_words
  for each row execute function public.enforce_row_limit('2000');
create trigger vocab_srs_limit before insert on public.vocab_srs
  for each row execute function public.enforce_row_limit('5000');
create trigger activity_limit before insert on public.activity
  for each row execute function public.enforce_row_limit('3000');

-- Keep-alive ping. Anonymous callers may only run this one function.
create or replace function public.ping() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;
grant execute on function public.ping() to anon;
