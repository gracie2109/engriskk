import type { Outbox } from './outbox';
import { CONFLICT, type OutboxOp, type Remote, type Table } from './types';

export const BATCH = 200;
export type PushReport = { sent: number; failed: number; offline: boolean };

/**
 * Sends pending ops table by table, up to 200 rows per request.
 * Network errors keep the ops for a retry; rejected rows (a check failed) are dropped and counted.
 * `userId` is added to every row; it must be the signed-in user.
 */
export const pushOutbox = async (remote: Remote, outbox: Outbox, userId: string): Promise<PushReport> => {
  const report: PushReport = { sent: 0, failed: 0, offline: false };
  for (const table of outbox.tables()) {
    for (let batch = outbox.take(table, BATCH); batch.length > 0; batch = outbox.take(table, BATCH)) {
      const rows = batch.map((o) => withOwner(table, o.row, userId));
      const res = await remote.upsert(table, rows, { onConflict: CONFLICT[table], ignoreDuplicates: batch[0]?.kind === 'insert' });
      if (res.ok) {
        outbox.settle(batch);
        report.sent += batch.length;
      } else if (res.error.kind === 'network') {
        report.offline = true;
        return report;
      } else {
        // One bad row must not sink the batch: retry rows one by one to find it.
        const single = batch.length > 1 ? await sendEach(remote, table, batch, userId) : null;
        if (single?.offline) return { ...report, sent: report.sent + single.sent, failed: report.failed + single.failed, offline: true };
        outbox.settle(batch);
        report.sent += single?.sent ?? 0;
        report.failed += single?.failed ?? batch.length;
      }
    }
  }
  return report;
};

const sendEach = async (remote: Remote, table: Table, batch: OutboxOp[], userId: string): Promise<PushReport> => {
  const r: PushReport = { sent: 0, failed: 0, offline: false };
  for (const op of batch) {
    const res = await remote.upsert(table, [withOwner(table, op.row, userId)], { onConflict: CONFLICT[table], ignoreDuplicates: op.kind === 'insert' });
    if (res.ok) r.sent++;
    else if (res.error.kind === 'network') return { ...r, offline: true };
    else r.failed++;
  }
  return r;
};

const withOwner = (table: Table, row: Record<string, unknown>, userId: string) =>
  table === 'profiles' ? { ...row, id: userId } : { ...row, user_id: userId };
