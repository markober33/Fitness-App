export type LiftSet = { exercise: string; reps: number; kg: number };
export type Routine = { id: string; name: string; sets: LiftSet[] };
export type Workout = Routine & { time: number; minutes: number };
export type Activity = {
  id: string;
  name: string;
  kind: string;
  time: number;
  minutes: number;
  km: number;
  source: 'manual' | 'gps';
};
export type TrainingState = {
  routines: Routine[];
  workouts: Workout[];
  activities: Activity[];
};
export type Session = Pick<Activity, 'id' | 'name' | 'time' | 'minutes' | 'km' | 'kind'> & {
  kg: number;
};

export const sports = ['Running', 'Cycling', 'Walking', 'Swimming', 'Hiking', 'Rowing', 'Other'];

export function emptyTraining(): TrainingState {
  return { routines: [], workouts: [], activities: [] };
}

function template(id: string, name: string, blocks: [string, number, number, number][]): Routine {
  return {
    id,
    name,
    sets: blocks.flatMap(([exercise, count, reps, kg]) =>
      Array.from({ length: count }, () => ({ exercise, reps, kg })),
    ),
  };
}

export const upperBody = template('routine-upper', 'Upper body', [
  ['Bench press', 3, 8, 50],
  ['Dumbbell row', 3, 10, 20],
  ['Overhead press', 2, 8, 25],
]);
const lowerBody = template('routine-lower', 'Lower body', [
  ['Back squat', 3, 5, 80],
  ['Romanian deadlift', 3, 8, 60],
  ['Reverse lunge', 2, 10, 12],
]);
const bodyweight = template('routine-body', 'Bodyweight circuit', [
  ['Air squat', 3, 12, 0],
  ['Push-up', 3, 8, 0],
  ['Glute bridge', 3, 12, 0],
]);

export function createTraining(now: number): TrainingState {
  const ago = (days: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    return date.setHours(days % 2 ? 7 : 17, days * 3, 0, 0);
  };
  const lift = (days: number, routine: Routine, minutes: number, change = 0): Workout => ({
    name: routine.name,
    id: 'lift-' + days,
    time: ago(days),
    minutes,
    sets: routine.sets.map((s) => ({ ...s, kg: s.kg + change })),
  });
  const cardio = (
    days: number,
    name: string,
    kind: string,
    km: number,
    minutes: number,
  ): Activity => ({
    id: 'cardio-' + days,
    name,
    kind,
    km,
    minutes,
    time: ago(days),
    source: 'manual',
  });
  return {
    routines: [upperBody, lowerBody, bodyweight].map(copyRoutine),
    workouts: [
      lift(1, upperBody, 48),
      lift(4, lowerBody, 52),
      lift(8, upperBody, 42, -2.5),
      lift(11, lowerBody, 47, -2.5),
    ],
    activities: [
      cardio(2, 'River loop', 'Running', 6.2, 33),
      cardio(3, 'Easy ride', 'Cycling', 18.4, 49),
      cardio(7, 'Recovery walk', 'Walking', 3.1, 36),
      cardio(9, 'Hill repeats', 'Running', 5.7, 32),
      cardio(10, 'Long run', 'Running', 12, 66),
      cardio(12, 'Morning swim', 'Swimming', 1.4, 38),
      cardio(13, 'Lakeside ride', 'Cycling', 26.8, 73),
    ],
  };
}

export function volume(sets: LiftSet[]) {
  return Math.round(sets.reduce((total, set) => total + set.reps * set.kg, 0) * 100) / 100;
}

// Summaries contain only fields safe to show before the user decides what to share.
export function sessions(state: TrainingState): Session[] {
  return [
    ...state.workouts.map(({ id, name, time, minutes, sets }) => ({
      id,
      name,
      time,
      minutes,
      km: 0,
      kg: volume(sets),
      kind: 'Strength',
    })),
    ...state.activities.map(({ id, name, time, minutes, km, kind }) => ({
      id,
      name,
      time,
      minutes,
      km,
      kind,
      kg: 0,
    })),
  ].sort((a, b) => b.time - a.time);
}

export function parseAmount(raw: string) {
  const value = raw.trim().replace(',', '.');
  return /^(?:\d+\.?\d*|\.\d+)$/.test(value) ? Number(value) : NaN;
}

function inRange(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max;
}

export function routineError(routine: Routine) {
  if (!inRange(routine.name.trim().length, 1, 60))
    return 'Enter a name between 1 and 60 characters.';
  if (!inRange(routine.sets.length, 1, 100)) return 'Include between 1 and 100 sets.';
  for (const set of routine.sets) {
    if (!inRange(set.exercise.trim().length, 1, 60)) return 'Choose a movement for each set.';
    if (!Number.isInteger(set.reps) || !inRange(set.reps, 1, 500))
      return 'Enter 1 to 500 whole reps for each set.';
    if (!inRange(set.kg, 0, 1000)) return 'Enter 0 to 1,000 kg for each set. Use 0 for bodyweight.';
  }
  return null;
}

const durationError = 'Enter a duration from 1 second to 24 hours.';
function durationValid(minutes: number) {
  return inRange(minutes, 1 / 60, 1440);
}
function copyRoutine(routine: Routine): Routine {
  return {
    id: routine.id,
    name: routine.name.trim(),
    sets: routine.sets.map(({ exercise, reps, kg }) => ({ exercise: exercise.trim(), reps, kg })),
  };
}

export function saveRoutine(state: TrainingState, routine: Routine): TrainingState {
  const error = routineError(routine);
  if (error) throw new Error(error);
  return {
    ...state,
    routines: [copyRoutine(routine), ...state.routines.filter((r) => r.id !== routine.id)],
  };
}

export function logWorkout(state: TrainingState, workout: Workout): TrainingState {
  const error = routineError(workout);
  if (error) throw new Error(error);
  if (!durationValid(workout.minutes)) throw new Error(durationError);
  if (state.workouts.some((w) => w.id === workout.id)) return state;
  const entry = { ...copyRoutine(workout), time: workout.time, minutes: workout.minutes };
  return { ...state, workouts: [entry, ...state.workouts] };
}

export function logActivity(state: TrainingState, activity: Activity): TrainingState {
  const { id, time, name, kind, km, minutes, source } = activity;
  if (!inRange(name.trim().length, 1, 60))
    throw new Error('Enter a name between 1 and 60 characters.');
  if (!sports.includes(kind)) throw new Error('Choose a sport.');
  if (!durationValid(minutes)) throw new Error(durationError);
  if (!inRange(km, kind === 'Other' ? 0 : 0.001, 2000))
    throw new Error('Enter a distance from 0.001 to 2,000 km.');
  if (state.activities.some((a) => a.id === id)) return state;
  // Use an explicit allow-list to drop any sensor metadata added at runtime.
  return {
    ...state,
    activities: [{ id, name: name.trim(), kind, km, minutes, time, source }, ...state.activities],
  };
}

export type RecordSet = LiftSet & { time: number };
export function records(workouts: Workout[]) {
  const best = new Map<string, RecordSet>();
  for (const { sets, time } of workouts) {
    for (const set of sets) {
      const key = set.exercise.trim().toLowerCase();
      const previous = best.get(key);
      if (
        !previous ||
        set.kg > previous.kg ||
        (set.kg === previous.kg && set.reps > previous.reps)
      ) {
        best.set(key, { ...set, time });
      }
    }
  }
  return Array.from(best.values()).sort((a, b) => b.time - a.time);
}

export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  const hours = Math.floor(s / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (hours ? hours + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
}

export function pace({ kind, km, minutes }: Pick<Activity, 'kind' | 'km' | 'minutes'>) {
  if (km <= 0) return '';
  if (kind === 'Cycling') return ((km * 60) / minutes).toFixed(1) + ' km/h';
  if (kind === 'Swimming') return clock((minutes * 6) / km) + ' / 100 m';
  return clock((minutes * 60) / km) + ' / km';
}
