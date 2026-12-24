import { foods, readiness, offsetDay, type AppState, type Provider, type Reading } from './model';
import { sessions } from './training/model';

// Deterministic examples keep demos offline. Never inspect or upload a selected photo.
export const mockFoodPhoto = {
  suggest: (selection: string) => {
    if (!selection) throw new Error('Choose a photo first.');
    return [foods[1], foods[4], foods[11]];
  },
};
export const mockWearable = {
  read: (source: Provider, time: number): Reading => ({
    source,
    time,
    sleep: 7.5,
    hrv: 62,
    pulse: 54,
  }),
};
export type PlanName = 'Tempo run' | 'Upper body' | 'Easy ride' | 'Recovery walk';
export const planDetails = {
  'Tempo run': { intent: 'Tempo run', duration: 30, detail: '6 km', effort: 'Moderate' },
  'Upper body': { intent: 'Upper body', duration: 45, detail: '8 sets', effort: 'Strength' },
  'Easy ride': { intent: 'Easy ride', duration: 45, detail: '15 km', effort: 'Easy' },
  'Recovery walk': { intent: 'easy', duration: 20, detail: '1.5 km', effort: 'Easy' },
};
export const mockCoach = {
  program: (state: AppState, now: number) => {
    const { goal, target, level } = state.profile;
    const score = readiness(state, now);
    const shortSleep = state.readings.some(
      (r) => r.time >= new Date(now).setHours(0, 0, 0, 0) && r.sleep < 6,
    );
    const active = sessions(state.training).filter((s) => s.time >= offsetDay(now, -7));
    const loaded =
      active.filter((s) => s.time > now - 36 * 3600000).reduce((sum, s) => sum + s.minutes, 0) >=
      90;
    const ease = shortSleep || (score !== null && score < 65) || loaded;
    const order: PlanName[] =
      goal === 'Build strength'
        ? ['Upper body', 'Easy ride', 'Recovery walk', 'Tempo run']
        : goal === 'Stay active'
          ? ['Recovery walk', 'Easy ride', 'Upper body', 'Tempo run']
          : ['Tempo run', 'Upper body', 'Easy ride', 'Recovery walk'];
    if (level === 'Beginner' && order[0] === 'Tempo run') order.unshift(...order.splice(2, 1));
    if (ease) order.unshift(...order.splice(order.indexOf('Recovery walk'), 1));
    let index = 0;
    const days = Array.from({ length: 7 }, (_, i) => {
      const planned = Math.ceil(((i + 1) * target) / 7) > Math.ceil((i * target) / 7);
      return { time: offsetDay(now, i), name: planned ? order[index++ % order.length] : null };
    });
    const reason = shortSleep
      ? 'You logged less than six hours of sleep. Keep the effort easy or take a rest day.'
      : loaded
        ? 'You logged at least 90 minutes in the last 36 hours. An easy walk can break up harder days.'
        : ease
          ? 'Your recovery estimate is lower today. Choose an easy pace and stop if you feel unwell.'
          : level === 'Beginner'
            ? 'Start at a comfortable effort and leave room to build consistency.'
            : goal === 'Build strength'
              ? 'Lead with strength work and leave a day between sessions for the same muscles.'
              : goal === 'Stay active'
                ? 'Keep it conversational and pick a time you can repeat.'
                : 'Alternate endurance and strength work to spread the load across your week.';
    return { order, days, reason, minutes: Math.round(active.reduce((s, a) => s + a.minutes, 0)) };
  },
};
