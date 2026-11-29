import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { as, createDb } from './db';

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
let db: PGlite;

beforeAll(async () => {
  db = await createDb();
  await db.exec(`insert into auth.users (id, email) values ('${A}', 'a@x.test'), ('${B}', 'b@x.test')`);
});
afterAll(async () => {
  await db.close();
});

const fails = async (p: Promise<unknown>) => {
  await expect(p).rejects.toThrow();
};

describe('new users', () => {
  it('get a profile and settings row from the trigger', async () => {
    const r = await db.query<{ n: number }>('select count(*)::int as n from public.profiles');
    expect(r.rows[0]?.n).toBe(2);
    const s = await db.query<{ n: number }>('select count(*)::int as n from public.settings');
    expect(s.rows[0]?.n).toBe(2);
  });
});

describe('row level security', () => {
  const insertWrong = (uid: string, qid = 'p5-1') =>
    db.query(`insert into public.wrong_items (user_id, qid, due) values ('${uid}', '${qid}', '2026-01-02')`);

  it('lets a user write and read only their own rows', async () => {
    await as(db, A, () => insertWrong(A));
    await as(db, B, () => insertWrong(B, 'p5-2'));
    const seenByA = await as(db, A, () => db.query<{ qid: string }>('select qid from public.wrong_items'));
    expect(seenByA.rows.map((r) => r.qid)).toEqual(['p5-1']);
  });

  it('rejects inserting a row for someone else', async () => {
    await fails(as(db, A, () => insertWrong(B, 'p5-9')));
  });

  it('does not let a user update or delete another user rows', async () => {
    const u = await as(db, A, () => db.query(`update public.wrong_items set step = 3 where user_id = '${B}'`));
    expect(u.affectedRows).toBe(0);
    const d = await as(db, A, () => db.query(`delete from public.wrong_items where user_id = '${B}'`));
    expect(d.affectedRows).toBe(0);
  });

  it('rejects moving a row to another user via update', async () => {
    await fails(as(db, A, () => db.query(`update public.wrong_items set user_id = '${B}' where user_id = '${A}'`)));
  });

  it('hides every table from anon', async () => {
    for (const t of ['profiles', 'settings', 'daily_tasks', 'activity', 'wrong_items', 'attempts', 'mock_results', 'vocab_srs', 'user_words', 'dictation', 'speaking_notes']) {
      await fails(as(db, null, () => db.query(`select * from public.${t}`)));
    }
  });

  it('lets anon call only ping()', async () => {
    const r = await as(db, null, () => db.query('select public.ping() as t'));
    expect(r.rows).toHaveLength(1);
  });

  it('makes attempts append-only', async () => {
    const id = '10000000-0000-4000-8000-000000000001';
    await as(db, A, () => db.query(`insert into public.attempts (id, user_id, day, part, topic, ok) values ('${id}', '${A}', '2026-01-01', 'p5', 'tobe', true)`));
    await fails(as(db, A, () => db.query(`update public.attempts set ok = false where id = '${id}'`)));
    const cross = await as(db, B, () => db.query(`delete from public.attempts where id = '${id}'`));
    expect(cross.affectedRows).toBe(0);
  });

  it('does not let users insert or delete profiles', async () => {
    await fails(as(db, A, () => db.query(`insert into public.profiles (id) values ('${A}')`)));
    await fails(as(db, A, () => db.query(`delete from public.profiles where id = '${A}'`)));
  });

  it('updates server_updated_at through the touch trigger', async () => {
    await as(db, A, () => db.query(`update public.profiles set display_name = 'An' where id = '${A}'`));
    const r = await db.query<{ ok: boolean }>(`select server_updated_at >= created_at as ok from public.profiles where id = '${A}'`);
    expect(r.rows[0]?.ok).toBe(true);
  });
});

describe('merge triggers', () => {
  it('never lowers wrong_count or best_acc and keeps the earliest born date', async () => {
    await db.exec(`
      insert into public.wrong_items (user_id, qid, due, wrong_count) values ('${A}', 'p5-70', '2026-01-02', 3);
      insert into public.dictation (user_id, item_id, best_acc) values ('${A}', 'dict-1', 90);
      insert into public.vocab_srs (user_id, word, ivl, ease, due, born) values ('${A}', 'deadline', 1, 2.3, '2026-01-02', '2026-01-01');
      update public.wrong_items set wrong_count = 1 where qid = 'p5-70';
      update public.dictation set best_acc = 40 where item_id = 'dict-1';
      update public.vocab_srs set born = '2026-02-01' where word = 'deadline';`);
    const w = await db.query<{ wrong_count: number }>(`select wrong_count from public.wrong_items where qid = 'p5-70'`);
    const d = await db.query<{ best_acc: number }>(`select best_acc from public.dictation where item_id = 'dict-1'`);
    const v = await db.query<{ born: string }>(`select born::text from public.vocab_srs where word = 'deadline'`);
    expect(w.rows[0]?.wrong_count).toBe(3);
    expect(d.rows[0]?.best_acc).toBe(90);
    expect(v.rows[0]?.born).toBe('2026-01-01');
  });
});

describe('constraints and limits', () => {
  it('rejects bad qids and out-of-range values', async () => {
    await fails(as(db, A, () => db.query(`insert into public.wrong_items (user_id, qid, due) values ('${A}', 'bad', '2026-01-02')`)));
    await fails(as(db, A, () => db.query(`update public.profiles set target = 5 where id = '${A}'`)));
  });

  it('caps rows per user (mock_results <= 500)', async () => {
    await db.exec(`
      insert into public.mock_results (id, user_id, day, mode, n, ok, est_lo, est_hi)
      select gen_random_uuid(), '${B}', '2026-01-01', 'quick', 20, 10, 300, 380 from generate_series(1, 500)`);
    await fails(db.query(`insert into public.mock_results (id, user_id, day, mode, n, ok, est_lo, est_hi) values (gen_random_uuid(), '${B}', '2026-01-01', 'quick', 20, 10, 300, 380)`));
  });

  it('keeps at most 2000 attempts per user', async () => {
    await db.exec(`
      insert into public.attempts (id, user_id, day, part, topic, ok, created_at)
      select gen_random_uuid(), '${B}', '2026-01-01', 'p5', 't', true, now() + (g || ' seconds')::interval
      from generate_series(1, 2100) g`);
    await db.exec(`insert into public.attempts (id, user_id, day, part, topic, ok) values (gen_random_uuid(), '${B}', '2026-01-01', 'p5', 't', true)`);
    const r = await db.query<{ n: number }>(`select count(*)::int as n from public.attempts where user_id = '${B}'`);
    expect(r.rows[0]?.n).toBeLessThanOrEqual(2001);
  });

  it('deletes everything with the auth user (cascade)', async () => {
    await db.exec(`delete from auth.users where id = '${B}'`);
    for (const t of ['profiles', 'settings', 'wrong_items', 'attempts', 'mock_results']) {
      const col = t === 'profiles' ? 'id' : 'user_id';
      const r = await db.query<{ n: number }>(`select count(*)::int as n from public.${t} where ${col} = '${B}'`);
      expect(r.rows[0]?.n).toBe(0);
    }
  });
});
