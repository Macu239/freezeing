/**
 * Returns the current date in Taipei timezone formatted as YYYY-MM-DD.
 * @returns {string} The current date in Taipei timezone formatted as YYYY-MM-DD.
 */
export function todayTaipei() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format( // "2026-12-13". The en-CA locale happens to format dates as YYYY-MM-DD.
    new Date(),
  );
}
