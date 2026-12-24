import type { AppState } from '../model';
import type { TrainingState } from '../training/model';
import type { CommunityAction, CommunityData, Enrollment, Person } from './types';
import { friends } from './network';

const day = 86_400_000;
// A completed training day is worth more than logging many tiny sessions.
// Use UTC day buckets so a flight or device timezone cannot move the window.
export function ratingBreakdown(training: TrainingState, now = Date.now()) {
  const daily = new Map<number, number>();
  const cutoff = Math.floor(now / day) - 27;
  for (const session of [...training.workouts, ...training.activities]) {
    const date = Math.floor(session.time / day);
    if (date < cutoff || session.time > now || !(session.minutes > 0)) continue;
    daily.set(date, (daily.get(date) ?? 0) + session.minutes);
  }
  const duration = [...daily.values()].reduce(
    (sum, minutes) => sum + 5 * Math.floor(Math.min(90, minutes) / 10),
    0,
  );
  const consistency = daily.size * 25;
  return { days: daily.size, duration, consistency, score: Math.min(1000, duration + consistency) };
}

export const rating = (training: TrainingState, now = Date.now()) =>
  ratingBreakdown(training, now).score;
export const tiers = [
  { min: 0, name: 'Bronze' },
  { min: 200, name: 'Silver' },
  { min: 400, name: 'Gold' },
  { min: 650, name: 'Platinum' },
  { min: 850, name: 'Diamond' },
];

export function division(score: number) {
  return tiers.reduce((name, tier) => (score >= tier.min ? tier.name : name), 'Bronze');
}

export function athlete(
  userId: string,
  state: Pick<AppState, 'profile' | 'training'>,
  now = Date.now(),
): Omit<Person, 'verified'> {
  const { profile } = state;
  const share = profile.shareRegion && profile.compete;
  return {
    id: userId,
    name: profile.name.trim(),
    city: share ? profile.city.trim() : '',
    county: share ? profile.county.trim() : '',
    state: share ? profile.state.trim() : '',
    country: share ? profile.country.trim() : '',
    score: profile.compete ? rating(state.training, now) : null,
  };
}

export const scopes = ['World', 'Friends', 'City', 'County', 'State', 'Country'] as const;
export type Scope = (typeof scopes)[number];
export function leaderboard(data: CommunityData, me: Person, scope: Scope, verifiedOnly = false) {
  const match = (a: string, b: string) =>
    !!a.trim() && a.trim().toLowerCase() === b.trim().toLowerCase();
  const ranks = new Map<number | null, number>();
  return data.people
    .filter((p) => {
      if (p.score === null || (verifiedOnly && !p.verified)) return false;
      if (scope === 'World') return true;
      if (scope === 'Friends') return p.id === me.id || friends(data, me.id, p.id);
      const field = scope.toLowerCase() as 'city' | 'county' | 'state' | 'country';
      if (!match(me[field], p[field])) return false;
      if (field !== 'country' && me.country && !match(me.country, p.country)) return false;
      return !((field === 'city' || field === 'county') && me.state && !match(me.state, p.state));
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.name.localeCompare(b.name))
    .map((person, index) => {
      // Use competition ranks: tied athletes share their place, regardless of name.
      const rank = ranks.get(person.score) ?? index + 1;
      ranks.set(person.score, rank);
      return { ...person, rank };
    });
}

export const challenges = [
  { id: 'distance', title: 'Go the distance', caption: 'Cover 25 km in any sport', goal: 250 },
  { id: 'strength', title: 'Eight strong', caption: 'Log 8 strength sessions', goal: 8 },
  { id: 'team', title: 'North vs South', caption: 'Race to 100 team sessions', goal: 100 },
] as const;
export type Challenge = (typeof challenges)[number];
export const monthlyId = (challenge: Challenge, now: number) =>
  challenge.id + '-' + new Date(now).toISOString().slice(0, 7);
export function enrollment(
  userId: string,
  training: TrainingState,
  challenge: Challenge,
  team: string | null,
  now: number,
): Enrollment {
  const date = new Date(now);
  const from = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const current = (item: { time: number }) => item.time >= from && item.time <= now;
  const lifts = training.workouts.filter(current).length;
  const activities = training.activities.filter(current);
  const progress =
    challenge.id === 'distance'
      ? Math.floor(activities.reduce((sum, activity) => sum + activity.km, 0) * 10 + 1e-8)
      : challenge.id === 'strength'
        ? lifts
        : lifts + activities.length;
  return {
    user_id: userId,
    challenge_id: monthlyId(challenge, now),
    team,
    score: Math.min(100000, progress),
  };
}

// Return only the writes needed for this account. Never upload raw logs.
// The profile command removes enrollments atomically on opt-out.
export function scoreUpdates(
  userId: string,
  state: Pick<AppState, 'profile' | 'training'>,
  data: CommunityData,
  now = Date.now(),
): CommunityAction[] {
  const updates: CommunityAction[] = [];
  const next = athlete(userId, state, now);
  const prev = data.people.find((p) => p.id === userId);
  if (!prev || (Object.keys(next) as (keyof typeof next)[]).some((k) => prev[k] !== next[k])) {
    updates.push({ type: 'profile', data: next });
  }
  if (next.score === null) return updates;
  for (const challenge of challenges) {
    const old = data.enrollments.find(
      (e) => e.user_id === userId && e.challenge_id === monthlyId(challenge, now),
    );
    if (old) {
      const row = enrollment(userId, state.training, challenge, old.team, now);
      if (old.score !== row.score) updates.push({ type: 'enroll', data: row });
    }
  }
  return updates;
}
