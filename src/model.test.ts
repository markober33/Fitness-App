import { mockCoach, mockFoodPhoto, mockWearable } from './adapters';
import {
  demo,
  nativeRoute,
  fresh,
  foods,
  lookup,
  offsetDay,
  profileError,
  readiness,
  recipeError,
  recordReading,
  totals,
  week,
} from './model';
import { restore, serial, storageKey, syncLocal } from './persistence';
const now = new Date(2026, 4, 1, 9).getTime();
test('sample matches the weekly dashboard across a month boundary', () => {
  const s = demo(now);
  expect(week(s, now).reduce((sum, d) => sum + d.count, 0)).toBe(4);
  expect(totals(s.meals, now)).toEqual({ kcal: 1640, protein: 110, carbs: 195, fat: 47 });
  expect(totals(s.meals, offsetDay(now, 1)).kcal).toBe(0);
  expect(totals([{ ...s.meals[0], portion: 0.5 }], now).kcal).toBe(240);
});
test('unknown codes require manual review, simulated photo never guesses from an empty selection', () => {
  expect(lookup(' 3017620 422003 ')?.name).toContain('Nutella');
  expect(lookup('000000000000')).toBeUndefined();
  expect(() => mockFoodPhoto.suggest('')).toThrow();
  expect(mockFoodPhoto.suggest('local://photo')).toHaveLength(3);
});
test('validate amounts without excluding water or fractional servings', () => {
  expect(recipeError(foods[14], 0.25)).toBeNull();
  expect(recipeError(foods[0], 0)).toBeTruthy();
  expect(recipeError({ ...foods[0], protein: NaN }, 1)).toBeTruthy();
  expect(recipeError({ ...foods[0], carbs: -5 }, 1)).toBeTruthy();
  expect(profileError({ ...fresh().profile, name: '   ' })).toBeTruthy();
  expect(profileError({ ...fresh().profile, target: 8 })).toBeTruthy();
});
test('one reading per local day and no stale recovery score', () => {
  const sample = demo(now);
  const r = mockWearable.read('Garmin', now);
  expect(recordReading(sample, r).readings).toHaveLength(sample.readings.length);
  expect(() => recordReading(sample, { ...r, pulse: 400 })).toThrow();
  expect(readiness(sample, offsetDay(now, 1))).toBeNull();
  expect(readiness(sample, now)).toBeGreaterThan(65);
});
test('fatigue and experience change recommendations, rest days match goals', () => {
  const sample = demo(now);
  const tired = recordReading(sample, { ...sample.readings[0], sleep: 5.5 });
  expect(mockCoach.program(sample, now).order[0]).toBe('Tempo run');
  expect(mockCoach.program(tired, now).order[0]).toBe('Recovery walk');
  expect(mockCoach.program(tired, now).days.filter((d) => d.name)).toHaveLength(5);
  expect(
    mockCoach.program({ ...sample, profile: { ...sample.profile, level: 'Beginner' } }, now)
      .order[0],
  ).toBe('Easy ride');
});
test('local persistence restores changes and clears shared regional data on opt-out', async () => {
  const map = new Map<string, string>();
  const store = {
    getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      map.set(k, v);
    },
  };
  const data = await restore(store);
  data.state.profile.name = 'Taylor';
  data.state.profile.compete = false;
  await store.setItem(storageKey, JSON.stringify(data));
  const loaded = await restore(store);
  expect(loaded.state.profile.name).toBe('Taylor');
  const people = syncLocal(loaded.state, loaded.community).people;
  expect(people.find((p) => p.id === 'me')).toMatchObject({
    name: 'Taylor',
    city: '',
    score: null,
  });
  await store.setItem(storageKey, '{"state":{"version":2}}');
  await expect(restore(store)).rejects.toThrow();
});
test('concurrent saves preserve ordering and reject only the failed write', async () => {
  const save = serial();
  const log: number[] = [];
  const one = save(async () => {
    await Promise.resolve();
    log.push(1);
    throw new Error('failed');
  });
  const two = save(async () => {
    log.push(2);
  });
  await expect(one).rejects.toThrow('failed');
  await two;
  expect(log).toEqual([1, 2]);
});

test('a personal barcode lookup returns a new serving template without overwriting the old meal', () => {
  const prior = { ...demo(now).meals[0], barcode: '1234567890123', portion: 3 };
  const food = lookup('1234 5678 90123', [prior]);
  expect(food?.name).toBe(prior.name);
  expect(food).not.toHaveProperty('time');
  expect(food).not.toHaveProperty('portion');
  expect(food).not.toHaveProperty('barcode');
  expect(lookup('120000000')).toBeUndefined();
});
test('native links accept only known app routes', () => {
  expect(nativeRoute('formbrio://nutrition?ref=friend')).toBe('nutrition');
  expect(nativeRoute('formbrio:///train')).toBe('train');
  expect(nativeRoute('formbrio://unknown')).toBeUndefined();
  expect(nativeRoute('https://profile')).toBeUndefined();
});
