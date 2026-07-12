export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { scheduleDailyBackup } = await import("./lib/backup");
    scheduleDailyBackup();
    const { scheduleSmsReminders } = await import("./lib/sms");
    scheduleSmsReminders();
  }
}
