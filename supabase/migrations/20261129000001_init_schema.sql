-- Initial schema for Lộ Trình 90. All tables live in `public`, all keyed by user.
-- Sync columns: updated_at is sent by the client; server_updated_at is set by trigger.

create or replace function public.touch_server_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.server_updated_at := now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  level text not null default '250-300' check (level in ('0-250','250-300','300-400','400+')),
  target smallint not null default 500 check (target between 10 and 990),
  daily_minutes smallint not null default 180 check (daily_minutes between 15 and 480),
  start_date date,
  timezone text not null default 'Asia/Ho_Chi_Minh' check (char_length(timezone) <= 64),
  xp_base integer not null default 0 check (xp_base >= 0),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'auto' check (theme in ('auto','light','dark')),
  tts_rate numeric(3,2) not null default 1.00 check (tts_rate between 0.5 and 1.5),
  reminder_enabled boolean not null default false,
  reminder_time time,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);

create table public.daily_tasks (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  task_key text not null check (task_key in ('vocab','listen','gram','read','speak','log')),
  done boolean not null default true,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, day, task_key)
);

-- G-counter: one row per device per day; the day total is the sum.
create table public.activity (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  device_id text not null check (char_length(device_id) between 1 and 64),
  count integer not null default 0 check (count between 0 and 10000),
  xp integer not null default 0 check (xp between 0 and 100000),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, day, device_id)
);

create table public.wrong_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  qid text not null check (qid ~ '^p[2357]-[0-9]+(-[0-9]+)?$'),
  step smallint not null default 0 check (step between 0 and 5),
  due date not null,
  wrong_count integer not null default 1 check (wrong_count >= 0),
  resolved_on date,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, qid)
);
create index wrong_items_due_idx on public.wrong_items (user_id, due) where resolved_on is null;

create table public.attempts (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  part text not null check (part in ('p2','p3','p5','p7')),
  topic text not null check (char_length(topic) <= 32),
  qid text check (char_length(qid) <= 32),
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index attempts_user_created_idx on public.attempts (user_id, created_at desc);

create table public.mock_results (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  mode text not null check (mode in ('quick','full')),
  n smallint not null check (n between 1 and 200),
  ok smallint not null check (ok between 0 and n),
  est_lo smallint not null check (est_lo between 10 and 990),
  est_hi smallint not null check (est_hi between est_lo and 990),
  by_part jsonb not null default '{}' check (pg_column_size(by_part) <= 1024),
  duration_sec integer check (duration_sec between 0 and 36000),
  created_at timestamptz not null default now()
);
create index mock_results_user_day_idx on public.mock_results (user_id, day);

create table public.vocab_srs (
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) between 1 and 64),
  ivl integer not null check (ivl between 0 and 3650),
  ease numeric(4,2) not null check (ease between 1.3 and 5),
  due date not null,
  born date not null,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, word)
);
create index vocab_srs_due_idx on public.vocab_srs (user_id, due);

create table public.user_words (
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) between 1 and 64),
  pos text not null default '' check (char_length(pos) <= 32),
  meaning_vi text not null default '' check (char_length(meaning_vi) <= 300),
  example text not null default '' check (char_length(example) <= 300),
  source text not null default 'dictation' check (source in ('dictation','manual','import-v1')),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, word)
);

create table public.dictation (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (item_id ~ '^dict-[0-9]+$'),
  best_acc smallint not null check (best_acc between 0 and 100),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- Metadata only. Recordings never leave the device: no audio or file path column.
create table public.speaking_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt_id text not null check (prompt_id ~ '^speak-[0-9]+$'),
  rating smallint not null check (rating between 1 and 3),
  day date not null,
  duration_sec integer check (duration_sec between 0 and 600),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);

-- Pull-by-time indexes (user_id, server_updated_at) and touch triggers.
create index profiles_pull_idx on public.profiles (id, server_updated_at);
create index settings_pull_idx on public.settings (user_id, server_updated_at);
create index daily_tasks_pull_idx on public.daily_tasks (user_id, server_updated_at);
create index activity_pull_idx on public.activity (user_id, server_updated_at);
create index wrong_items_pull_idx on public.wrong_items (user_id, server_updated_at);
create index vocab_srs_pull_idx on public.vocab_srs (user_id, server_updated_at);
create index user_words_pull_idx on public.user_words (user_id, server_updated_at);
create index dictation_pull_idx on public.dictation (user_id, server_updated_at);
create index speaking_notes_pull_idx on public.speaking_notes (user_id, server_updated_at);

create trigger profiles_touch before insert or update on public.profiles for each row execute function public.touch_server_updated_at();
create trigger settings_touch before insert or update on public.settings for each row execute function public.touch_server_updated_at();
create trigger daily_tasks_touch before insert or update on public.daily_tasks for each row execute function public.touch_server_updated_at();
create trigger activity_touch before insert or update on public.activity for each row execute function public.touch_server_updated_at();
create trigger wrong_items_touch before insert or update on public.wrong_items for each row execute function public.touch_server_updated_at();
create trigger vocab_srs_touch before insert or update on public.vocab_srs for each row execute function public.touch_server_updated_at();
create trigger user_words_touch before insert or update on public.user_words for each row execute function public.touch_server_updated_at();
create trigger dictation_touch before insert or update on public.dictation for each row execute function public.touch_server_updated_at();
create trigger speaking_notes_touch before insert or update on public.speaking_notes for each row execute function public.touch_server_updated_at();

-- Lock down by default: nothing for anon/public until RLS migration grants through policies.
revoke all on all tables in schema public from anon;
