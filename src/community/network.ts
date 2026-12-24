import { readAttachment } from './types';
import type { CommunityAction, CommunityData, Group, Post } from './types';

export function connection(data: CommunityData, one: string, two: string) {
  return data.friendships.find(
    (row) =>
      (row.sender === one && row.recipient === two) ||
      (row.sender === two && row.recipient === one),
  );
}
export function friends(data: CommunityData, one: string, two: string) {
  return connection(data, one, two)?.accepted === true;
}
export function member(data: CommunityData, id: string, group: Group) {
  return (
    id === group.owner_id ||
    data.memberships.some((m) => m.group_id === group.id && m.user_id === id && m.approved)
  );
}
export function canRead(data: CommunityData, id: string, post: Post) {
  if (post.author_id === id || post.audience === 'public') return true;
  if (post.audience === 'friends') return friends(data, post.author_id, id);
  const group = data.groups.find((g) => g.id === post.group_id);
  return !!group && (!group.private || member(data, id, group));
}

function ensure(ok: unknown, message = 'You don’t have access to that action.'): asserts ok {
  if (!ok) throw new Error(message);
}
function validText(raw: string, limit = 1000) {
  ensure(raw.trim() && raw.length <= limit, 'Enter between 1 and ' + limit + ' characters.');
}

// This reducer mirrors the access rules for the single-user example. It is
// deliberately not an authorization boundary for hosted data (PostgreSQL is).
export function reduceCommunity(
  state: CommunityData,
  actor: string,
  action: CommunityAction,
): CommunityData {
  const self = state.people.find((p) => p.id === actor);
  if (action.type === 'profile') {
    const p = action.data;
    ensure(actor === p.id);
    validText(p.name, 48);
    ensure(
      [p.city, p.county, p.state, p.country].every((area) => area.length <= 64),
      'Region names are limited to 64 characters.',
    );
    ensure(p.score === null || (Number.isInteger(p.score) && p.score >= 0 && p.score <= 1000));
    return {
      ...state,
      people: [
        ...state.people.filter((old) => old.id !== actor),
        {
          ...p,
          ...(p.score === null ? { city: '', county: '', state: '', country: '' } : {}),
          verified: !!self?.verified && p.score === self.score,
        },
      ],
      enrollments:
        p.score === null ? state.enrollments.filter((e) => e.user_id !== actor) : state.enrollments,
    };
  }
  ensure(self, 'Set up your profile to join the community.');
  function visible(postId: string) {
    const post = state.posts.find((p) => p.id === postId);
    ensure(post && canRead(state, actor, post), 'Post is no longer available.');
  }
  switch (action.type) {
    case 'post': {
      const post = action.data;
      validText(post.body);
      ensure(post.author_id === actor && !state.posts.some((p) => p.id === post.id));
      if (post.audience === 'group') {
        const group = state.groups.find((g) => g.id === post.group_id);
        ensure(group && member(state, actor, group), 'Join this club before posting.');
      } else {
        ensure(!post.group_id);
      }
      const attachment = readAttachment(post.attachment);
      ensure(!post.attachment || attachment, 'Check this attachment before sharing.');
      return { ...state, posts: [{ ...post, attachment }, ...state.posts] };
    }
    case 'deletePost':
      ensure(state.posts.some((p) => p.id === action.id && p.author_id === actor));
      return {
        ...state,
        posts: state.posts.filter((p) => p.id !== action.id),
        likes: state.likes.filter((l) => l.post_id !== action.id),
        replies: state.replies.filter((r) => r.post_id !== action.id),
      };
    case 'friend':
    case 'unfriend': {
      const { sender, recipient, accepted } = action.data;
      const old = connection(state, sender, recipient);
      ensure(sender !== recipient && (actor === sender || actor === recipient));
      ensure([sender, recipient].every((id) => state.people.some((p) => p.id === id)));
      const others = state.friendships.filter((f) => f !== old);
      if (action.type === 'unfriend') return { ...state, friendships: others };
      if (accepted) {
        ensure(actor === recipient && old?.recipient === actor && !old.accepted);
      } else {
        ensure(actor === sender && !old, 'A connection already exists.');
      }
      return { ...state, friendships: [action.data, ...others] };
    }
    case 'group': {
      const group = action.data;
      ensure(group.owner_id === actor && !state.groups.some((g) => g.id === group.id));
      validText(group.name, 64);
      return { ...state, groups: [group, ...state.groups] };
    }
    case 'join':
    case 'leave': {
      const m = action.data;
      const group = state.groups.find((g) => g.id === m.group_id);
      ensure(group && group.owner_id !== m.user_id);
      const old = state.memberships.find(
        (item) => item.group_id === m.group_id && item.user_id === m.user_id,
      );
      const others = state.memberships.filter((item) => item !== old);
      if (action.type === 'leave') {
        ensure(actor === m.user_id || actor === group.owner_id);
        return { ...state, memberships: others };
      }
      if (old) ensure(!old.approved && actor === group.owner_id && m.approved);
      else ensure(m.user_id === actor && m.approved === !group.private);
      return { ...state, memberships: [m, ...others] };
    }
    case 'like':
    case 'unlike': {
      const like = action.data;
      ensure(like.user_id === actor);
      visible(like.post_id);
      const others = state.likes.filter((l) => l.user_id !== actor || l.post_id !== like.post_id);
      return { ...state, likes: action.type === 'like' ? [like, ...others] : others };
    }
    case 'reply': {
      const reply = action.data;
      ensure(reply.author_id === actor && !state.replies.some((r) => r.id === reply.id));
      visible(reply.post_id);
      validText(reply.body);
      return { ...state, replies: [...state.replies, reply] };
    }
    case 'message': {
      const message = action.data;
      ensure(
        message.sender === actor && friends(state, actor, message.recipient),
        'Only friends can exchange messages.',
      );
      ensure(!state.messages.some((m) => m.id === message.id));
      validText(message.body);
      return { ...state, messages: [...state.messages, message] };
    }
    case 'enroll':
    case 'withdraw': {
      const entry = action.data;
      ensure(actor === entry.user_id);
      const others = state.enrollments.filter(
        (e) => e.user_id !== actor || e.challenge_id !== entry.challenge_id,
      );
      if (action.type === 'withdraw') return { ...state, enrollments: others };
      ensure(self.score !== null, 'Enable ratings to enter a challenge.');
      ensure(/^(team|distance|strength)-\d{4}-(0[1-9]|1[0-2])$/.test(entry.challenge_id));
      ensure(
        entry.challenge_id.startsWith('team-')
          ? entry.team === 'North' || entry.team === 'South'
          : entry.team === null,
      );
      ensure(Number.isInteger(entry.score) && entry.score >= 0 && entry.score <= 100000);
      return { ...state, enrollments: [entry, ...others] };
    }
  }
}
