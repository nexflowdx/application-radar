// Dashboard calculations for Application Radar.
//
// A process has a current state (for example, "rejected"), but its events
// keep the full history. That separation is deliberate: a rejection does not
// erase an earlier step forward, and silence ("awaiting-response") is not
// treated as either progress or rejection.

export const STATES = [
  'awaiting-response',
  'advanced',
  'rejected',
  'accepted',
  'closed',
  'unconfirmed',
];

export const LABELS = {
  'awaiting-response': 'Awaiting response',
  advanced: 'In process',
  rejected: 'Rejected',
  accepted: 'Accepted',
  closed: 'Closed',
  unconfirmed: 'Unconfirmed',
};

export const EVENT_LABELS = {
  advanced: 'Advanced',
  rejected: 'Rejected',
  accepted: 'Accepted',
  submitted: 'Submitted',
};

const MS_PER_DAY = 86_400_000;

// Dates are plain YYYY-MM-DD strings, parsed as UTC so time zones and
// daylight saving time never shift a submission by a day.
export const toDay = (date) => Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY;

export const diff = (later, earlier) => toDay(later) - toDay(earlier);

const isWithin = (date, start, end) =>
  Boolean(date) && (!start || date >= start) && (!end || date <= end);

const PROGRESS_EVENTS = ['advanced', 'accepted'];

/**
 * Aggregate the dashboard metrics for one set of filters.
 *
 * @param {object} data Snapshot with `processes`, `events`, `window`
 *   ({ from, to }) and `cutoff` (the reference date for the metrics).
 * @param {object} filters
 * @param {string} [filters.kind] "job", "freelance" or "" for both.
 * @param {string} [filters.platform] Origin platform or "" for all.
 * @param {string} [filters.current] Current state or "" for all.
 * @param {boolean} [filters.week] Limit submissions to the snapshot window.
 */
export function aggregate(data, filters) {
  const { kind = '', platform = '', current = '', week = false } = filters;

  const matches = (process) =>
    (!kind || process.kind === kind) &&
    (!platform || process.origin === platform) &&
    (!current || process.state === current);

  const filtered = data.processes.filter(matches);
  const filteredIds = new Set(filtered.map((process) => process.id));

  const { from, to } = data.window;
  const rows = week
    ? filtered.filter((process) => isWithin(process.sent, from, to))
    : filtered;

  const submitted = rows.filter((process) => process.sent);

  // Events for the filtered processes, limited to the selected period.
  // In "all history" mode the period ends at the cutoff date.
  const movements = data.events.filter(
    (event) =>
      filteredIds.has(event.id) &&
      isWithin(event.date, week ? from : '', week ? to : data.cutoff),
  );

  // Processes that genuinely moved forward at any point up to the cutoff,
  // even if they were rejected afterwards.
  const everAdvanced = new Set(
    data.events
      .filter(
        (event) =>
          event.date <= data.cutoff && PROGRESS_EVENTS.includes(event.type),
      )
      .map((event) => event.id),
  );

  // The 14-day advancement rate only compares submissions that had a full
  // 14-day observation window by the cutoff date.
  const mature = submitted.filter(
    (process) => diff(data.cutoff, process.sent) >= 14,
  );
  const advancedWithin14 = mature.filter((process) =>
    data.events.some(
      (event) =>
        event.id === process.id &&
        PROGRESS_EVENTS.includes(event.type) &&
        diff(event.date, process.sent) >= 0 &&
        diff(event.date, process.sent) <= 14,
    ),
  );

  return {
    rows,
    submitted: submitted.length,
    undated: rows.length - submitted.length,
    pending: rows.filter((process) => process.state === 'awaiting-response')
      .length,
    ever: rows.filter((process) => everAdvanced.has(process.id)).length,
    mature: mature.length,
    advanced14: advancedWithin14.length,
    movements,
    statuses: Object.fromEntries(
      STATES.map((state) => [
        state,
        rows.filter((process) => process.state === state).length,
      ]),
    ),
    historicalMoves: movements.filter((event) => event.type !== 'submitted'),
  };
}
