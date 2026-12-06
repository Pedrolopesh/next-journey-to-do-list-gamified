/**
 * The browser has no daily local notification. The chosen time is still saved in the account (the
 * phone app schedules it), so there is nothing to do and nothing to refuse here.
 */
export function syncDailyReminder(
  _notifyAt: string | null,
  _options: { askPermission: boolean },
): Promise<boolean> {
  return Promise.resolve(true);
}
