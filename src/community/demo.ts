import { emptyCommunity } from './types';
import { challenges, monthlyId } from './competition';

export function demoCommunity(userId: string, now = Date.now()) {
  const data = emptyCommunity();
  const austin = { city: 'Austin', county: 'Travis', state: 'TX', country: 'USA' };
  const hour = 3_600_000;
  data.people = [
    { id: 'maya', name: 'Maya Chen', ...austin, score: 810, verified: true },
    { id: 'jo', name: 'Jordan Kim', ...austin, city: 'Pflugerville', score: 455, verified: false },
    {
      id: 'eli',
      name: 'Eli Brooks',
      ...austin,
      county: 'Dallas',
      city: 'Dallas',
      score: 605,
      verified: true,
    },
    {
      id: 'sofia',
      name: 'Sofia Costa',
      country: 'Portugal',
      state: 'Porto',
      county: 'Porto',
      city: 'Porto',
      score: 905,
      verified: true,
    },
    {
      id: 'sam',
      name: 'Sam Flores',
      ...austin,
      city: 'Boulder',
      county: 'Boulder',
      state: 'CO',
      score: 320,
      verified: false,
    },
    { id: 'tess', name: 'Tess Ali', ...austin, score: 210, verified: false },
  ];
  data.friendships = [
    { sender: 'maya', recipient: userId, accepted: true },
    { sender: userId, recipient: 'jo', accepted: true },
    { sender: 'tess', recipient: userId, accepted: false },
  ];
  data.groups = [
    { id: 'runners', name: 'First light run club', owner_id: 'maya', private: false },
    { id: 'builders', name: 'Saturday strength', owner_id: 'eli', private: true },
  ];
  data.memberships = [
    { group_id: 'runners', user_id: 'jo', approved: true },
    { group_id: 'runners', user_id: 'sam', approved: true },
  ];
  const common = { media: null, video: false, audience: 'public' as const, group_id: null };
  data.posts = [
    {
      ...common,
      id: 'post1',
      created_at: now - hour * 0.4,
      author_id: 'maya',
      body: 'Kept it simple today. Three lifts, one pair of dumbbells and plenty of time for coffee.',
      attachment: {
        kind: 'routine',
        data: {
          name: 'Full body express',
          id: 'express',
          sets: [
            { exercise: 'Goblet squat', kg: 20, reps: 10 },
            { exercise: 'Dumbbell bench press', kg: 14, reps: 12 },
            { exercise: 'Dumbbell row', kg: 16, reps: 10 },
          ].flatMap((set) => [set, set, set]),
        },
      },
    },
    {
      ...common,
      id: 'post2',
      created_at: now - hour * 1.25,
      author_id: 'jo',
      audience: 'friends',
      body: 'A good one for early training days. Prep it the night before and add the berries in the morning.',
      attachment: {
        kind: 'recipe',
        data: {
          id: 'oats',
          name: 'Blueberry overnight oats',
          servings: 1,
          kcal: 440,
          protein: 28,
          carbs: 57,
          fat: 12,
          ingredients:
            '50 g oats, 150 g Greek yogurt, 80 ml milk, 70 g blueberries, 1 tbsp chia seeds',
          instructions:
            'Mix everything except the berries in a jar. Cover and refrigerate overnight. Top with berries.',
        },
      },
    },
    {
      ...common,
      id: 'post3',
      created_at: now - hour * 2.8,
      author_id: 'maya',
      audience: 'group',
      group_id: 'runners',
      body: 'An easy loop with the sunrise crew. Who’s in for next Saturday?',
      attachment: { kind: 'activity', data: { kind: 'Running', km: 6.3, minutes: 36 } },
    },
    {
      ...common,
      id: 'post4',
      created_at: now - hour * 5.5,
      author_id: 'sofia',
      body: 'Finally broke 25 minutes! A very patient last kilometre made all the difference.',
      attachment: { kind: 'achievement', data: '5 km in 24m 49s' },
    },
  ];
  data.likes = [
    { post_id: 'post1', user_id: 'eli' },
    { post_id: 'post1', user_id: 'sam' },
    { post_id: 'post2', user_id: userId },
    { post_id: 'post3', user_id: 'jo' },
  ];
  data.replies = [
    {
      post_id: 'post1',
      author_id: 'sam',
      id: 'sam1',
      body: 'Perfect for the hotel gym. Saved!',
      created_at: now - hour * 0.15,
    },
  ];
  data.messages = [
    {
      id: 'chat1',
      sender: 'maya',
      recipient: userId,
      body: 'Want to try that dumbbell circuit together this weekend?',
      created_at: now - hour * 0.25,
    },
  ];
  data.enrollments = data.people.flatMap((person, index) =>
    challenges.map((challenge) => ({
      user_id: person.id,
      challenge_id: monthlyId(challenge, now),
      score:
        challenge.id === 'distance'
          ? 220 - 27 * index
          : challenge.id === 'strength'
            ? 8 - index
            : 15 - index,
      team: challenge.id === 'team' ? (index % 2 ? 'North' : 'South') : null,
    })),
  );
  return data;
}
