import type { KeyValueStorage } from '../storage/types';
import type { OutboxOp, Table } from './types';

export const OUTBOX_KEY = 'lt90:v2:outbox';
const opKey = (o: OutboxOp) => `${o.table}|${o.key}`;

/** Pending changes. Only the newest op per table+key is kept, so it cannot grow while offline. */
export class Outbox {
  private ops = new Map<string, OutboxOp>();

  static async load(storage: KeyValueStorage): Promise<Outbox> {
    const box = new Outbox();
    try {
      const raw = await storage.getItem(OUTBOX_KEY);
      for (const o of raw ? (JSON.parse(raw) as OutboxOp[]) : []) box.ops.set(opKey(o), o);
    } catch {
      // corrupt outbox: start empty; the next sign-in uploads everything again
    }
    return box;
  }

  save(storage: KeyValueStorage): Promise<void> {
    return storage.setItem(OUTBOX_KEY, JSON.stringify([...this.ops.values()]));
  }

  enqueue(ops: OutboxOp[]): void {
    for (const o of ops) {
      this.ops.delete(opKey(o)); // re-insert so order follows the latest change
      this.ops.set(opKey(o), o);
    }
  }

  get size(): number {
    return this.ops.size;
  }

  tables(): Table[] {
    return [...new Set([...this.ops.values()].map((o) => o.table))];
  }

  take(table: Table, max: number): OutboxOp[] {
    return [...this.ops.values()].filter((o) => o.table === table).slice(0, max);
  }

  /** Removes `ops` only if they were not replaced by a newer change meanwhile. */
  settle(ops: OutboxOp[]): void {
    for (const o of ops) if (this.ops.get(opKey(o)) === o) this.ops.delete(opKey(o));
  }

  clear(): void {
    this.ops.clear();
  }
}
