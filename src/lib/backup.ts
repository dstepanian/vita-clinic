import { mkdir, readdir, unlink, stat } from "fs/promises";
import path from "path";
import { db } from "./db";

// Point BACKUP_DIR at a second disk / synced folder in production.
const BACKUP_DIR =
  process.env.BACKUP_DIR ?? path.join(process.cwd(), "backups");
const KEEP_LAST = 30;

/**
 * Consistent online backup of the SQLite database via `VACUUM INTO`.
 * Creates backups/vita-clinic-YYYY-MM-DD.db (one per day, skips if
 * today's already exists), prunes to the most recent KEEP_LAST files.
 */
export async function runBackup(): Promise<string | null> {
  await mkdir(BACKUP_DIR, { recursive: true });

  const today = new Date();
  const stamp = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
  const target = path.join(BACKUP_DIR, `vita-clinic-${stamp}.db`);

  // one backup per day
  try {
    await stat(target);
    return null; // already exists
  } catch {
    /* not there yet — proceed */
  }

  // VACUUM INTO needs a path literal; escape quotes, use forward slashes
  const sqlitePath = target.replace(/\\/g, "/").replace(/'/g, "''");
  await db.$executeRawUnsafe(`VACUUM INTO '${sqlitePath}'`);

  // prune old backups
  const files = (await readdir(BACKUP_DIR))
    .filter((f) => /^vita-clinic-\d{4}-\d{2}-\d{2}\.db$/.test(f))
    .sort()
    .reverse();
  for (const f of files.slice(KEEP_LAST)) {
    await unlink(path.join(BACKUP_DIR, f)).catch(() => {});
  }

  return target;
}

const globalFlags = globalThis as unknown as { vitaBackupTimer?: boolean };

/** Start the daily backup loop (idempotent across dev HMR reloads). */
export function scheduleDailyBackup() {
  if (globalFlags.vitaBackupTimer) return;
  globalFlags.vitaBackupTimer = true;

  const run = () =>
    runBackup()
      .then((p) => {
        if (p) console.log(`[backup] Database backed up to ${p}`);
      })
      .catch((e) => console.error("[backup] Failed:", e));

  run(); // on startup
  setInterval(run, 6 * 60 * 60 * 1000); // re-check every 6h (no-ops until date changes)
}
