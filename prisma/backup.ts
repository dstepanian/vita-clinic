import { runBackup } from "../src/lib/backup";

runBackup()
  .then((p) => {
    console.log(p ? `Backup created: ${p}` : "Today's backup already exists.");
    process.exit(0);
  })
  .catch((e) => {
    console.error("Backup failed:", e);
    process.exit(1);
  });
