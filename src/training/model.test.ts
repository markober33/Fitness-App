import { distance, observe, type Fix } from './distance';
import { findMovements, movements } from './library';
import {
  type Activity,
  type Workout,
  clock,
  createTraining,
  emptyTraining,
  logActivity,
  logWorkout,
  pace,
  parseAmount,
  records,
  saveRoutine,
  sessions,
  volume,
} from './model';

const lift: Workout = {
  id: 'lift-1',
  time: 100,
  minutes: 22,
  name: 'Push',
  sets: [
    { exercise: 'Bench press', reps: 5, kg: 47.5 },
    { exercise: 'Push-up', reps: 12, kg: 0 },
  ],
};
const run: Activity = {
  id: 'cardio-1',
  name: 'Track',
  kind: 'Running',
  time: 200,
  minutes: 25,
  km: 5,
  source: 'manual',
};

test('seed covers multiple sports and every starter movement has a technique cue', () => {
  const now = Date.now();
  const state = createTraining(now);
  const results = sessions(state);
  expect(new Set(results.map((s) => s.kind)).size).toBeGreaterThanOrEqual(4);
  expect(results.every((s) => s.time < now)).toBe(true);
  expect(results).toEqual([...results].sort((a, b) => b.time - a.time));
  for (const routine of state.routines) {
    for (const set of routine.sets) {
      expect(movements.find((m) => m.name === set.exercise)?.cue).toBeTruthy();
    }
  }
  expect(findMovements(' SQUAT ', 'Legs').length).toBeGreaterThan(1);
  expect(findMovements('squat', 'Push')).toEqual([]);
});

test('saving a workout as a routine copies only template fields and supports edits', () => {
  const state = saveRoutine(emptyTraining(), lift);
  expect(state.routines).toEqual([{ id: lift.id, name: 'Push', sets: lift.sets }]);
  expect(state.routines[0].sets[0]).not.toBe(lift.sets[0]);
  const edited = saveRoutine(state, { ...lift, name: ' Push B ' });
  expect(edited.routines.map((r) => r.name)).toEqual(['Push B']);
  expect(state.routines[0].name).toBe('Push');
  expect(sessions(edited)).toEqual([]);
});

test('session totals exclude bodyweight load and de-duplicate repeated submits', () => {
  const start = emptyTraining();
  const logged = logWorkout(logActivity(start, run), lift);
  expect(logActivity(logWorkout(logged, lift), run)).toBe(logged);
  expect(sessions(start)).toEqual([]);
  expect(sessions(logged)).toMatchObject([
    { kind: 'Running', kg: 0, km: 5, time: 200 },
    { kind: 'Strength', kg: 237.5, km: 0, time: 100 },
  ]);
  expect(volume([])).toBe(0);
});

test('a record compares weight first, then reps, grouping exercise name variants', () => {
  const sets = [
    { exercise: 'bench press', reps: 1, kg: 50 },
    { exercise: 'Push-up', reps: 13, kg: 0 },
    { exercise: 'Bench press', reps: 6, kg: 47.5 },
  ];
  expect(records([lift, { ...lift, time: 200, sets }])).toEqual(
    sets.slice(0, 2).map((s) => ({ ...s, time: 200 })),
  );
});

test('reject non-numeric amounts and malformed lifts, sports and durations', () => {
  for (const bad of ['-4', '1e6', '2 kg', ' ', '1.3.4', 'Infinity'])
    expect(parseAmount(bad)).toBeNaN();
  expect(parseAmount(' 2,5 ')).toEqual(2.5);
  for (const patch of [{ reps: 0 }, { kg: -1 }, { reps: 2.5 }, { exercise: '' }, { kg: NaN }]) {
    expect(() =>
      logWorkout(emptyTraining(), { ...lift, sets: [{ ...lift.sets[0], ...patch }] }),
    ).toThrow();
  }
  expect(() => saveRoutine(emptyTraining(), { ...lift, sets: [] })).toThrow();
  for (const patch of [
    { name: '' },
    { km: -1 },
    { km: NaN },
    { minutes: 0 },
    { minutes: 1441 },
    { kind: 'X' },
  ]) {
    expect(() => logActivity(emptyTraining(), { ...run, ...patch })).toThrow();
  }
});

test('performance units depend on sport, count minutes correctly at hour boundaries', () => {
  expect(clock(3599.6)).toBe('1:00:00');
  expect(pace(run)).toBe('05:00 / km');
  expect(pace({ ...run, kind: 'Cycling' })).toBe('12.0 km/h');
  expect(pace({ kind: 'Swimming', km: 1, minutes: 20 })).toBe('02:00 / 100 m');
  expect(pace({ kind: 'Other', km: 0, minutes: 10 })).toBe('');
});

const origin: Fix = { latitude: 0, longitude: 0, time: 0, accuracy: 5 };
const next = { ...origin, latitude: 0.001, time: 30000 };

test('foreground distance handles the antimeridian and rejects noise, jumps and stale points', () => {
  const start = observe({ meters: 0 }, origin);
  expect(
    distance({ ...origin, longitude: 179.999 }, { ...origin, longitude: -179.999 }),
  ).toBeCloseTo(222.39, 2);
  for (const change of [
    { accuracy: 60 },
    { accuracy: null },
    { longitude: 10 },
    { latitude: 0.00001 },
    { time: -1 },
    { latitude: NaN },
  ]) {
    expect(observe(start, { ...next, ...change })).toBe(start);
  }
  const end = observe(start, next);
  expect(end.meters).toBeCloseTo(111.195, 2);
  expect(observe(end, { ...origin, time: 135000 }).meters).toBe(end.meters);
  expect(observe({ meters: end.meters }, origin).meters).toBe(end.meters);
});

test('sensor data never reaches the persisted record or shareable summary', () => {
  const entry = { ...run, source: 'gps' as const, anchor: next };
  const state = logActivity(emptyTraining(), entry);
  expect(state.activities[0]).toEqual({ ...run, source: 'gps' });
  expect(JSON.stringify(sessions(state))).not.toContain('latitude');
});
