import type { CallLogEntry } from '../types/call.js';

export class CallLogService {
  private readonly logs: CallLogEntry[] = [];

  add(entry: CallLogEntry): CallLogEntry {
    this.logs.unshift(entry);
    return entry;
  }

  list(): CallLogEntry[] {
    return [...this.logs];
  }
}
