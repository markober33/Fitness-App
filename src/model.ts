import { createTraining, emptyTraining, sessions, type TrainingState } from './training/model';

export const brand = 'Formbrio';
export const routes = [
  'home',
  'train',
  'compete',
  'social',
  'profile',
  'nutrition',
  'recovery',
  'coach',
  'welcome',
] as const;
export type Route = (typeof routes)[number];
export const widgets = [
  'Sleep',
  'Nutrition',
  'Recovery',
  'Recent activity',
  'Competition',
] as const;
export type Widget = (typeof widgets)[number];
export const goals = [
  'Build strength',
  'Improve endurance',
  'Hybrid fitness',
  'Stay active',
] as const;
export const levels = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const providers = [
  'Apple HealthKit',
  'Health Connect',
  'Strava',
  'Garmin',
  'Oura',
  'WHOOP',
] as const;
export type Provider = (typeof providers)[number];
export type Profile = {
  name: string;
  goal: (typeof goals)[number];
  level: (typeof levels)[number];
  target: number;
  calories: number;
  city: string;
  county: string;
  state: string;
  country: string;
  compete: boolean;
  shareRegion: boolean;
  audience: 'public' | 'friends' | 'private';
  theme: 'light' | 'dark' | 'system';
  hidden: Widget[];
};
export type Nutrients = { kcal: number; protein: number; carbs: number; fat: number };
export type Recipe = Nutrients & {
  id: string;
  name: string;
  servings: number;
  ingredients: string;
  instructions: string;
};
export type Meal = Recipe & { time: number; portion: number; meal: string; barcode?: string };
export type Reading = {
  time: number;
  sleep: number;
  hrv: number;
  pulse: number;
  source: Provider | 'Manual' | 'Example';
};
export type AppState = {
  version: 1;
  sample: boolean;
  profile: Profile;
  training: TrainingState;
  recipes: Recipe[];
  meals: Meal[];
  readings: Reading[];
  providers: Provider[];
};
export const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
export function sameDay(t: number, day: number) {
  return new Date(t).toDateString() === new Date(day).toDateString();
}
export function offsetDay(t: number, days: number) {
  const d = new Date(t);
  return d.setDate(d.getDate() + days);
}
export function week(state: AppState, now: number) {
  const history = sessions(state.training);
  return Array.from({ length: 7 }, (_, i) => {
    const time = offsetDay(now, i - 6);
    const day = history.filter((item) => sameDay(item.time, time));
    return { time, count: day.length, minutes: day.reduce((sum, item) => sum + item.minutes, 0) };
  });
}
export const foods: Recipe[] = [
  [
    'Blueberry overnight oats',
    480,
    26,
    67,
    12,
    '60 g oats, 150 g Greek yogurt, blueberries, milk',
    'Stir and chill overnight. Top with berries.',
  ],
  [
    'Chicken rice bowl',
    690,
    52,
    80,
    18,
    '160 g chicken, 1 cup rice, avocado, greens',
    'Grill the chicken until fully cooked. Slice and serve over rice with greens and avocado.',
  ],
  [
    'Peanut butter smoothie',
    470,
    32,
    48,
    17,
    '1 banana, milk, peanut butter, whey',
    'Blend until smooth.',
  ],
  ['Eggs on toast', 355, 20, 34, 15, '2 eggs, 2 slices toast', 'Cook the eggs and serve on toast.'],
  [
    'Salmon and quinoa',
    625,
    46,
    54,
    25,
    '160 g salmon, 1 cup quinoa, broccoli',
    'Bake salmon until cooked. Serve over quinoa with steamed broccoli.',
  ],
  ['Banana', 105, 1, 27, 0, '1 medium banana', ''],
  ['Greek yogurt', 100, 17, 6, 0, '170 g plain nonfat yogurt', ''],
  [
    'Avocado toast',
    275,
    9,
    29,
    15,
    '1 slice wholegrain bread, half an avocado',
    'Toast bread and top with mashed avocado.',
  ],
  ['Almonds', 164, 6, 6, 14, '28 g almonds', ''],
  ['Apple', 95, 0.5, 25, 0.3, '1 medium apple', ''],
  ['Brown rice', 216, 5, 45, 1.8, '1 cup cooked rice', ''],
  [
    'Tofu stir-fry',
    420,
    24,
    48,
    15,
    '150 g tofu, mixed vegetables, rice, sesame oil',
    'Sauté tofu and vegetables. Serve with rice.',
  ],
  ['Classic Coke · 330 ml', 139, 0, 35, 0, '1 can', ''],
  ['Nutella · 15 g', 80, 0.9, 8.6, 4.6, '15 g spread', ''],
  ['Evian water · 500 ml', 0, 0, 0, 0, '1 bottle', ''],
].map(([name, kcal, protein, carbs, fat, ingredients, instructions], i) => ({
  id: 'food' + i,
  name: String(name),
  kcal: Number(kcal),
  protein: Number(protein),
  carbs: Number(carbs),
  fat: Number(fat),
  ingredients: String(ingredients),
  instructions: String(instructions),
  servings: 1,
}));
const catalog: Record<string, number> = {
  '5449000000996': 12,
  '3017620422003': 13,
  '3068320055008': 14,
};
export function barcodeNumber(code: string) {
  const clean = code.replace(/[ -]/g, '');
  return /^(?:\d{8}|\d{12,14})$/.test(clean) ? clean : '';
}
export function lookup(code: string, history: Meal[] = []): Recipe | undefined {
  const clean = barcodeNumber(code);
  if (!clean) return;
  const found = history.find((m) => m.barcode === clean);
  if (!found) return foods[catalog[clean]];
  // Project only the food description and serving data. A subsequent scan
  // creates a new meal, never an edit to the previous day's entry.
  const { id, name, kcal, protein, carbs, fat, ingredients, instructions, servings } = found;
  return { id, name, kcal, protein, carbs, fat, ingredients, instructions, servings };
}
export function nativeRoute(url: string): Route | undefined {
  const name = /^formbrio:\/\/\/?([a-z]+)\/?(?:[?#].*)?$/.exec(url)?.[1];
  return routes.find((route) => route === name);
}
export const nutrients = ['kcal', 'protein', 'carbs', 'fat'] as const;
export function recipeError(r: Recipe, portion: number) {
  if (!r.name.trim() || r.name.length > 120) return 'Enter a food name up to 120 characters.';
  if (!(portion >= 0.01 && portion <= 1000 && r.servings >= 0.01 && r.servings <= 1000))
    return 'Enter a serving amount from 0.01 to 1,000.';
  if (nutrients.some((k) => !(r[k] >= 0 && r[k] <= (k === 'kcal' ? 20000 : 5000))))
    return 'Enter calories from 0 to 20,000 and each macro from 0 to 5,000 g.';
  return null;
}
export function totals(meals: Meal[], time: number): Nutrients {
  const out = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of meals)
    if (sameDay(m.time, time)) for (const k of nutrients) out[k] += m[k] * m.portion;
  for (const k of nutrients) out[k] = Math.round(out[k] * 10) / 10;
  return out;
}
export function readingError(r: Reading) {
  if (!(
    r.sleep >= 0 &&
    r.sleep <= 24 &&
    r.hrv >= 1 &&
    r.hrv <= 500 &&
    r.pulse >= 20 &&
    r.pulse <= 240
  ))
    return 'Use 0–24 hours of sleep, 1–500 ms HRV and 20–240 bpm.';
  return null;
}
export function recordReading(state: AppState, reading: Reading) {
  const error = readingError(reading);
  if (error) throw new Error(error);
  return {
    ...state,
    readings: [reading, ...state.readings.filter((r) => !sameDay(r.time, reading.time))].sort(
      (a, b) => b.time - a.time,
    ),
  };
}
export function readiness(state: AppState, now: number) {
  const today = state.readings.find((r) => sameDay(r.time, now));
  if (!today) return null;
  const prior = state.readings.filter((r) => r.time < today.time && r.time >= offsetDay(now, -14));
  const avg = (key: 'pulse' | 'hrv') =>
    prior.length ? prior.reduce((s, r) => s + r[key], 0) / prior.length : today[key];
  const sleep = Math.min(50, (50 * today.sleep) / 8);
  const pulse = Math.max(0, Math.min(25, 20 + avg('pulse') - today.pulse));
  const hrv = Math.min(25, (20 * today.hrv) / avg('hrv'));
  return Math.round(sleep + pulse + hrv);
}
export function profileError(p: Profile) {
  if (!p.name.trim() || p.name.length > 48) return 'Enter a display name up to 48 characters.';
  if (!Number.isInteger(p.target) || p.target < 1 || p.target > 7)
    return 'Choose 1 to 7 training days.';
  if (!Number.isInteger(p.calories) || p.calories < 500 || p.calories > 12000)
    return 'Enter a whole calorie target from 500 to 12,000.';
  return null;
}
export function fresh(profile?: Profile): AppState {
  return {
    version: 1,
    sample: false,
    profile: profile ?? {
      name: 'Athlete',
      level: 'Beginner',
      goal: 'Stay active',
      target: 3,
      calories: 2200,
      city: '',
      county: '',
      state: '',
      country: '',
      compete: false,
      shareRegion: false,
      audience: 'private',
      theme: 'system',
      hidden: [],
    },
    training: emptyTraining(),
    recipes: [],
    meals: [],
    readings: [],
    providers: [],
  };
}
export function demo(now = Date.now()): AppState {
  const base = fresh();
  return {
    ...base,
    sample: true,
    profile: {
      ...base.profile,
      name: 'Alex Morgan',
      goal: 'Hybrid fitness',
      level: 'Intermediate',
      target: 5,
      calories: 2400,
      city: 'Austin',
      county: 'Travis',
      state: 'TX',
      country: 'USA',
      compete: true,
      shareRegion: true,
      audience: 'friends',
      theme: 'light',
    },
    training: createTraining(now),
    recipes: foods.slice(0, 3),
    meals: ['Breakfast', 'Lunch', 'Snack'].map((meal, i) => ({
      ...foods[i],
      time: now,
      portion: 1,
      meal,
    })),
    readings: [7.6, 7.3, 6, 7.9, 6.4, 7.2, 6.5, 8.2, 7, 6.8, 7.3, 7.2, 6.4, 7.6].map(
      (sleep, i) => ({
        time: offsetDay(now, -i),
        sleep,
        hrv: [68, 63, 54, 70, 52, 66, 61][i % 7],
        pulse: [52, 52, 56, 49, 54, 51, 53][i % 7],
        source: 'Example',
      }),
    ),
  };
}
export function assertSnapshot(input: unknown): asserts input is AppState {
  const s = input as AppState;
  if (
    s?.version !== 1 ||
    !s.profile ||
    !s.training ||
    ![
      s.profile.hidden,
      s.training.activities,
      s.training.workouts,
      s.training.routines,
      s.recipes,
      s.meals,
      s.readings,
      s.providers,
    ].every(Array.isArray) ||
    !goals.includes(s.profile.goal) ||
    !levels.includes(s.profile.level) ||
    profileError(s.profile)
  )
    throw new Error(
      'This saved profile needs a compatible version of Formbrio. Your data was left intact.',
    );
}
