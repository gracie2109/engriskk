-- Server-side merge rules so a stale device cannot lower a value (plan 6.4):
-- wrong_count and best_acc only go up, born only goes back in time.
create or replace function public.keep_wrong_count_max()
returns trigger language plpgsql set search_path = '' as $$
begin new.wrong_count := greatest(new.wrong_count, old.wrong_count); return new; end $$;
create trigger wrong_items_keep_max before update on public.wrong_items
  for each row execute function public.keep_wrong_count_max();

create or replace function public.keep_best_acc_max()
returns trigger language plpgsql set search_path = '' as $$
begin new.best_acc := greatest(new.best_acc, old.best_acc); return new; end $$;
create trigger dictation_keep_max before update on public.dictation
  for each row execute function public.keep_best_acc_max();

create or replace function public.keep_earliest_born()
returns trigger language plpgsql set search_path = '' as $$
begin new.born := least(new.born, old.born); return new; end $$;
create trigger vocab_srs_keep_born before update on public.vocab_srs
  for each row execute function public.keep_earliest_born();
