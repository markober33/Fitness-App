import type { Recipe } from '../model';
import type { Activity, Routine } from '../training/model';

export type Person = {
  id: string;
  name: string;
  city: string;
  county: string;
  state: string;
  country: string;
  score: number | null;
  verified: boolean;
};
export type Attachment =
  | { kind: 'recipe'; data: Recipe }
  | { kind: 'routine'; data: Routine }
  | { kind: 'activity'; data: Pick<Activity, 'kind' | 'km' | 'minutes'> }
  | { kind: 'achievement'; data: string };
export type Post = {
  id: string;
  author_id: string;
  created_at: number;
  audience: 'public' | 'friends' | 'group';
  group_id: string | null;
  body: string;
  attachment: Attachment | null;
  media: string | null;
  video: boolean;
};
export type Friendship = { sender: string; recipient: string; accepted: boolean };
export type Group = { id: string; name: string; owner_id: string; private: boolean };
export type Membership = { group_id: string; user_id: string; approved: boolean };
export type Like = { post_id: string; user_id: string };
export type Reply = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: number;
};
export type Message = {
  id: string;
  sender: string;
  recipient: string;
  body: string;
  created_at: number;
};
export type Enrollment = {
  user_id: string;
  challenge_id: string;
  team: string | null;
  score: number;
};
export type CommunityData = {
  people: Person[];
  posts: Post[];
  friendships: Friendship[];
  groups: Group[];
  memberships: Membership[];
  likes: Like[];
  replies: Reply[];
  messages: Message[];
  enrollments: Enrollment[];
};
export type CommunityAction =
  | { type: 'profile'; data: Omit<Person, 'verified'> }
  | { type: 'post'; data: Post }
  | { type: 'deletePost'; id: string }
  | { type: 'friend' | 'unfriend'; data: Friendship }
  | { type: 'group'; data: Group }
  | { type: 'join' | 'leave'; data: Membership }
  | { type: 'like' | 'unlike'; data: Like }
  | { type: 'reply'; data: Reply }
  | { type: 'message'; data: Message }
  | { type: 'enroll' | 'withdraw'; data: Enrollment };

export function emptyCommunity(): CommunityData {
  return {
    people: [],
    posts: [],
    friendships: [],
    groups: [],
    memberships: [],
    likes: [],
    replies: [],
    messages: [],
    enrollments: [],
  };
}

const object = (input: unknown): input is Record<string, unknown> =>
  !!input && typeof input === 'object' && !Array.isArray(input);
const numeric = (input: unknown, min: number, max: number): input is number =>
  typeof input === 'number' && Number.isFinite(input) && input >= min && input <= max;
const text = (input: unknown, max: number, optional = false): input is string =>
  typeof input === 'string' && (optional || input.trim().length > 0) && input.length <= max;

// Whitelist fields at both boundaries. A meal's time and portion, the route of
// an activity and any extra fields from untrusted posts never follow a save.
export function readAttachment(input: unknown): Attachment | null {
  if (!object(input)) return null;
  const data = input.data;
  if (input.kind === 'achievement' && text(data, 160)) {
    return { kind: 'achievement', data };
  }
  if (!object(data)) return null;
  if (input.kind === 'activity') {
    const { kind, km, minutes } = data;
    if (text(kind, 60) && numeric(km, 0, 5000) && numeric(minutes, 0.01, 10080)) {
      return { kind: 'activity', data: { kind, km, minutes } };
    }
    return null;
  }
  const { id, name } = data;
  if (!text(id, 120) || !text(name, 120)) return null;
  if (
    input.kind === 'routine' &&
    name.length <= 60 &&
    Array.isArray(data.sets) &&
    data.sets.length > 0 &&
    data.sets.length <= 100
  ) {
    const sets: Routine['sets'] = [];
    for (const set of data.sets) {
      if (
        !object(set) ||
        !text(set.exercise, 60) ||
        !numeric(set.reps, 1, 500) ||
        !Number.isInteger(set.reps) ||
        !numeric(set.kg, 0, 1000)
      )
        return null;
      sets.push({ exercise: set.exercise, reps: set.reps, kg: set.kg });
    }
    return { kind: 'routine', data: { id, name, sets } };
  }
  if (input.kind === 'recipe') {
    const { servings, ingredients, instructions, kcal, protein, carbs, fat } = data;
    if (
      text(ingredients, 4000, true) &&
      text(instructions, 4000, true) &&
      numeric(servings, 0.01, 1000) &&
      numeric(kcal, 0, 20000) &&
      numeric(protein, 0, 5000) &&
      numeric(carbs, 0, 5000) &&
      numeric(fat, 0, 5000)
    ) {
      return {
        kind: 'recipe',
        data: { id, name, servings, ingredients, instructions, kcal, protein, carbs, fat },
      };
    }
  }
  return null;
}
