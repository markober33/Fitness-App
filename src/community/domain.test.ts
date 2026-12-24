import {
  athlete,
  choices,
  savedFromPost,
  saveFromPost,
  canRead,
  challenges,
  demoCommunity,
  division,
  enrollment,
  friends,
  leaderboard,
  monthlyId,
  rating,
  ratingBreakdown,
  readAttachment,
  reduceCommunity,
  scoreUpdates,
  type Group,
  type Person,
  type Post,
} from './domain';
import { demo, fresh } from '../model';
import { emptyTraining, upperBody } from '../training/model';

const now = Date.UTC(2026, 3, 2, 12);
const day = 86400000;
const id = 'alex';
const person: Person = {
  id,
  name: 'Alex',
  score: 580,
  verified: false,
  city: 'Austin',
  county: 'Travis',
  state: 'TX',
  country: 'USA',
};
const user = {
  profile: { ...fresh().profile, ...person, compete: true, shareRegion: false },
  training: emptyTraining(),
};
const data = reduceCommunity(demoCommunity(id, now), id, { type: 'profile', data: person });
const lift = (days: number, minutes: number) => ({
  ...upperBody,
  id: String(days),
  time: now - days * day,
  minutes,
});
const activity = {
  id: 'bike',
  name: 'ride',
  kind: 'Cycling',
  km: 3.27,
  minutes: 20,
  time: now,
  source: 'manual' as const,
};

describe('competition', () => {
  it('caps daily duration and total rating, ignores future and expired activity, counts active dates once', () => {
    const training = {
      ...emptyTraining(),
      activities: [activity],
      workouts: [lift(0, 500), lift(27, 12), lift(28, 90), lift(-1, 90)],
    };
    expect(ratingBreakdown(training, now)).toEqual({
      days: 2,
      consistency: 50,
      duration: 50,
      score: 100,
    });
    training.workouts = Array.from({ length: 28 }, (_, d) => lift(d, 90));
    expect(rating(training, now)).toBe(1000);
    expect(division(849)).toBe('Platinum');
    expect(division(850)).toBe('Diamond');
  });
  it('selects opted-in rankings and narrows by geography, verification or accepted friends', () => {
    expect(leaderboard(data, person, 'Friends').map((p) => p.id)).toEqual(['maya', id, 'jo']);
    expect(leaderboard(data, person, 'City').map((p) => p.id)).toEqual(['maya', id, 'tess']);
    expect(leaderboard(data, person, 'County')).toHaveLength(4);
    expect(leaderboard(data, person, 'State')).toHaveLength(5);
    expect(leaderboard(data, person, 'Country')).toHaveLength(6);
    expect(leaderboard(data, person, 'World', true)).toHaveLength(3);
    expect(leaderboard(data, { ...person, city: '' }, 'City')).toEqual([]);
  });
  it('assigns the same place to ties and skips the next rank', () => {
    const tied = reduceCommunity(data, id, { type: 'profile', data: { ...person, score: 810 } });
    expect(leaderboard(tied, person, 'Friends').map((p) => p.rank)).toEqual([1, 1, 3]);
  });
  it('only publishes region by consent, removes enrollments and drops verification on opt-out', () => {
    const entry = enrollment(id, user.training, challenges[0], null, now);
    const enrolled = reduceCommunity(data, id, { type: 'enroll', data: entry });
    const profile = athlete(id, user, now);
    expect(profile.city).toBe('');
    expect(profile.score).toBe(0);
    const off = athlete(
      id,
      { ...user, profile: { ...user.profile, compete: false, shareRegion: true } },
      now,
    );
    expect(off.city).toBe('');
    expect(off.score).toBeNull();
    const updated = reduceCommunity(enrolled, id, {
      type: 'profile',
      data: { ...person, score: null, verified: true } as Person,
    });
    expect(updated.people.find((p) => p.id === id)?.verified).toBe(false);
    expect(updated.enrollments.some((e) => e.user_id === id)).toBe(false);
    expect(() => reduceCommunity(updated, id, { type: 'enroll', data: entry })).toThrow();
  });
  it('counts only the active UTC month, only sends changes and requires explicit teams', () => {
    const training = {
      ...user.training,
      workouts: [lift(1, 20), lift(2, 30)],
      activities: [activity],
    };
    const [distance, strength, team] = challenges.map((c) =>
      enrollment(id, training, c, c.id === 'team' ? 'North' : null, now),
    );
    expect(distance.score).toBe(32);
    expect(strength.score).toBe(1);
    expect(team.score).toBe(2);
    expect(monthlyId(challenges[2], now)).toBe('team-2026-04');
    expect(() =>
      reduceCommunity(data, id, { type: 'enroll', data: { ...team, team: null } }),
    ).toThrow();
    const old = reduceCommunity(data, id, { type: 'enroll', data: { ...team, score: 0 } });
    const updates = scoreUpdates(id, { ...user, training }, old, now);
    expect(updates.map((a) => a.type)).toEqual(['profile', 'enroll']);
    const next = updates.reduce((s, a) => reduceCommunity(s, id, a), old);
    expect(scoreUpdates(id, { ...user, training }, next, now)).toEqual([]);
    expect(next.enrollments.filter((e) => e.user_id === id)).toEqual([team]);
  });
});
describe('social access', () => {
  it('allows only the recipient to accept and allows messages only while connected', () => {
    const request = { sender: id, recipient: 'eli', accepted: false };
    const accepted = { ...request, accepted: true };
    const message = {
      type: 'message' as const,
      data: { ...request, created_at: now, id: 'dm', body: 'Hi!' },
    };
    const pending = reduceCommunity(data, id, { type: 'friend', data: request });
    expect(() => reduceCommunity(pending, id, { type: 'friend', data: accepted })).toThrow();
    expect(() => reduceCommunity(pending, id, message)).toThrow();
    const next = reduceCommunity(pending, 'eli', { type: 'friend', data: accepted });
    expect(friends(next, id, 'eli')).toBe(true);
    const sent = reduceCommunity(next, id, message);
    expect(sent.messages.at(-1)).toEqual(message.data);
    const removed = reduceCommunity(sent, id, { type: 'unfriend', data: accepted });
    expect(() => reduceCommunity(removed, id, message)).toThrow();
  });
  it('requires club owner approval for a private post and hides it again on exit', () => {
    const group: Group = { id: 'cycling', name: 'Cycle', owner_id: id, private: true };
    const club = reduceCommunity(data, id, { type: 'group', data: group });
    const post: Post = {
      ...data.posts[0],
      id: 'private',
      author_id: id,
      audience: 'group',
      group_id: group.id,
    };
    const shared = reduceCommunity(club, id, { type: 'post', data: post });
    const membership = { group_id: group.id, user_id: 'jo', approved: false };
    const approved = { ...membership, approved: true };
    expect(() => reduceCommunity(shared, 'jo', { type: 'join', data: approved })).toThrow();
    const pending = reduceCommunity(shared, 'jo', { type: 'join', data: membership });
    expect(canRead(pending, 'jo', post)).toBe(false);
    expect(() =>
      reduceCommunity(pending, 'jo', { type: 'like', data: { post_id: post.id, user_id: 'jo' } }),
    ).toThrow();
    const joined = reduceCommunity(pending, id, { type: 'join', data: approved });
    expect(canRead(joined, 'jo', post)).toBe(true);
    const left = reduceCommunity(joined, 'jo', { type: 'leave', data: approved });
    expect(canRead(left, 'jo', post)).toBe(false);
  });
  it('validates replies, prevents duplicate likes and cascades deletes only for the author', () => {
    const like = { type: 'like' as const, data: { post_id: 'post1', user_id: id } };
    const liked = reduceCommunity(reduceCommunity(data, id, like), id, like);
    expect(liked.likes.length).toBe(data.likes.length + 1);
    const reply = { id: 'reply', author_id: id, body: ' ', post_id: 'post1', created_at: now };
    expect(() => reduceCommunity(liked, id, { type: 'reply', data: reply })).toThrow();
    const replied = reduceCommunity(liked, id, {
      type: 'reply',
      data: { ...reply, body: 'Thanks' },
    });
    const remove = { type: 'deletePost' as const, id: 'post1' };
    expect(() => reduceCommunity(replied, id, remove)).toThrow();
    const deleted = reduceCommunity(replied, 'maya', remove);
    expect(deleted.likes.some((l) => l.post_id === 'post1')).toBe(false);
    expect(deleted.replies.some((r) => r.post_id === 'post1')).toBe(false);
  });
  it('rejects malformed attachments and strips private fields from saves', () => {
    expect(
      readAttachment({
        kind: 'routine',
        data: { ...upperBody, sets: [{ exercise: 'Pull', kg: NaN, reps: 1 }] },
      }),
    ).toBeNull();
    expect(readAttachment({ kind: 'routine', data: { ...upperBody, time: now } })).toEqual({
      kind: 'routine',
      data: upperBody,
    });
    expect(readAttachment({ kind: 'activity', data: { ...activity, lat: 44 } })).toEqual({
      kind: 'activity',
      data: { kind: 'Cycling', km: 3.27, minutes: 20 },
    });
    for (const post of data.posts) expect(readAttachment(post.attachment)).toEqual(post.attachment);
  });
});

describe('post to plan', () => {
  it('offers all six sources without leaking private IDs, locations, times or portions', () => {
    const list = choices(demo(now));
    expect(new Set(list.map((item) => item.category)).size).toBe(6);
    const meal = list.find((item) => item.category === 'Meal');
    expect(meal?.attachment.data).toMatchObject({ id: 'shared' });
    expect(meal?.attachment.data).not.toHaveProperty('portion');
    const activity = list.find((item) => item.category === 'Activity');
    expect(activity?.attachment.data).not.toHaveProperty('name');
    expect(activity?.attachment.data).not.toHaveProperty('time');
  });
  it('saves independent, editable copies and never overwrites subsequent edits', () => {
    const initial = fresh();
    const [routine, recipe] = data.posts;
    const one = saveFromPost(initial, routine);
    const two = saveFromPost(one, recipe);
    expect(savedFromPost(two, routine)).toBe(true);
    expect(two.recipes[0]).toMatchObject({ id: 'recipe-post-post2', kcal: 440 });
    two.training.routines[0].sets[0].kg = 400;
    expect(saveFromPost(two, routine)).toBe(two);
    expect(routine.attachment?.kind === 'routine' && routine.attachment.data.sets[0].kg).toBe(20);
    expect(initial.training.routines).toEqual([]);
  });
});
