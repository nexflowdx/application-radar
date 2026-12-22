import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { aggregate, diff } from './model.mjs';

const data = JSON.parse(
  fs.readFileSync(new URL('./snapshot.json', import.meta.url)),
);

test('the sample week counts jobs and freelance proposals separately', () => {
  assert.equal(aggregate(data, { kind: 'job', week: true }).submitted, 3);
  assert.equal(
    aggregate(data, { kind: 'freelance', week: true }).submitted,
    2,
  );
});

test('rejection does not erase earlier progress', () => {
  const result = aggregate(data, { platform: 'Gupy', week: true });

  assert.equal(result.statuses.rejected, 1);
  assert.equal(result.ever, 1);
  assert.equal(result.mature, 1);
  assert.equal(result.advanced14, 1);
  assert.equal(result.historicalMoves.length, 2);
});

test('demo records have unique IDs and contain no contact or web links', () => {
  assert.equal(
    new Set(data.processes.map((process) => process.id)).size,
    data.processes.length,
  );
  assert.equal(/https?:|@/.test(JSON.stringify(data)), false);
});

test('all history includes submissions outside the sample week', () => {
  const week = aggregate(data, { week: true });
  const all = aggregate(data, { week: false });

  assert.equal(week.submitted, 5);
  assert.equal(all.submitted, 6);
  assert.equal(all.rows.length, data.processes.length);
});

test('silence is counted separately from progress and rejection', () => {
  const result = aggregate(data, { week: false });

  assert.equal(result.pending, 3);
  assert.equal(result.statuses['awaiting-response'], 3);
  assert.equal(result.statuses.advanced, 1);
  assert.equal(result.statuses.rejected, 1);
  assert.equal(result.statuses.accepted, 1);
});

test('filters combine kind, platform and current status', () => {
  const result = aggregate(data, {
    kind: 'job',
    platform: 'LinkedIn',
    current: 'advanced',
    week: true,
  });

  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].id, 'demo-01');
});

test('a filter with no matches returns zeroed metrics', () => {
  const result = aggregate(data, { platform: 'No such platform' });

  assert.equal(result.rows.length, 0);
  assert.equal(result.submitted, 0);
  assert.equal(result.pending, 0);
  assert.equal(result.ever, 0);
  assert.equal(result.mature, 0);
  assert.equal(result.advanced14, 0);
});

test('the 14-day rate needs a full observation window', () => {
  const snapshot = {
    cutoff: '2026-01-15',
    window: { from: '2026-01-01', to: '2026-01-07' },
    processes: [
      // Exactly 14 days before the cutoff, advanced on day 14: counts.
      { id: 'a', kind: 'job', origin: 'X', sent: '2026-01-01', state: 'advanced' },
      // Only 13 days before the cutoff: not mature yet, even though it moved.
      { id: 'b', kind: 'job', origin: 'X', sent: '2026-01-02', state: 'advanced' },
      // Mature, but advanced on day 15: outside the 14-day window.
      { id: 'c', kind: 'job', origin: 'X', sent: '2025-12-20', state: 'advanced' },
    ],
    events: [
      { id: 'a', date: '2026-01-15', type: 'advanced' },
      { id: 'b', date: '2026-01-03', type: 'advanced' },
      { id: 'c', date: '2026-01-04', type: 'advanced' },
    ],
    coverage: [],
  };

  const result = aggregate(snapshot, {});

  assert.equal(result.mature, 2);
  assert.equal(result.advanced14, 1);
});

test('progress before the submission date does not count', () => {
  const snapshot = {
    cutoff: '2026-02-01',
    window: { from: '2026-01-01', to: '2026-01-07' },
    processes: [
      { id: 'a', kind: 'job', origin: 'X', sent: '2026-01-10', state: 'advanced' },
    ],
    events: [{ id: 'a', date: '2026-01-05', type: 'advanced' }],
    coverage: [],
  };

  assert.equal(aggregate(snapshot, {}).advanced14, 0);
});

test('undated submissions are reported, not silently dropped', () => {
  const snapshot = {
    cutoff: '2026-02-01',
    window: { from: '2026-01-01', to: '2026-01-07' },
    processes: [
      { id: 'a', kind: 'job', origin: 'X', sent: null, state: 'unconfirmed' },
      { id: 'b', kind: 'job', origin: 'X', sent: '2026-01-03', state: 'advanced' },
    ],
    events: [],
    coverage: [],
  };

  const result = aggregate(snapshot, {});

  assert.equal(result.rows.length, 2);
  assert.equal(result.submitted, 1);
  assert.equal(result.undated, 1);
});

test('diff counts whole days across month boundaries', () => {
  assert.equal(diff('2026-02-01', '2026-01-18'), 14);
  assert.equal(diff('2026-01-01', '2026-01-01'), 0);
});
