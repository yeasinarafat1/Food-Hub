export const RANGE_DAYS = {
  today: 1,
  "7d": 7,
  "30d": 30,
};

export const DATE_RANGES = Object.keys(RANGE_DAYS);

/** Local midnight at the start of the selected date range. */
export function rangeStart(range) {
  const days = RANGE_DAYS[range] ?? RANGE_DAYS["30d"];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start;
}

/** Local end of today (23:59:59.999) for future-date validation. */
export function endOfToday() {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return end;
}
