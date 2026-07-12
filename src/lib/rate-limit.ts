/**
 * In-memory login throttle (single-instance deployment).
 * 5 failed attempts per username → 15-minute lockout.
 */

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

type Entry = { failures: number; lockedUntil: number };

const globalStore = globalThis as unknown as {
  vitaLoginAttempts?: Map<string, Entry>;
};
const attempts = (globalStore.vitaLoginAttempts ??= new Map());

/** Returns remaining lock minutes, or 0 if the user may attempt a login. */
export function lockedForMinutes(username: string): number {
  const e = attempts.get(username.toLowerCase());
  if (!e) return 0;
  const left = e.lockedUntil - Date.now();
  return left > 0 ? Math.ceil(left / 60_000) : 0;
}

/** Register a failed attempt; returns true if the account is now locked. */
export function recordFailure(username: string): boolean {
  const key = username.toLowerCase();
  const e = attempts.get(key) ?? { failures: 0, lockedUntil: 0 };
  e.failures += 1;
  if (e.failures >= MAX_ATTEMPTS) {
    e.lockedUntil = Date.now() + LOCK_MS;
    e.failures = 0;
  }
  attempts.set(key, e);
  return e.lockedUntil > Date.now();
}

export function recordSuccess(username: string): void {
  attempts.delete(username.toLowerCase());
}
