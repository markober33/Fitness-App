import type { AppState } from '../model';
import { clock, records, saveRoutine } from '../training/model';
import { readAttachment, type Attachment, type Post } from './types';

export const categories = ['Workout', 'Routine', 'Activity', 'Recipe', 'Meal', 'Record'] as const;
export type Category = (typeof categories)[number];
export type Choice = { key: string; title: string; category: Category; attachment: Attachment };

export function choices(state: AppState): Choice[] {
  const result: Choice[] = [];
  function add(category: Category, id: string, title: string, value: Attachment) {
    const attachment = readAttachment(value);
    if (!attachment) return;
    if (attachment.kind === 'recipe' || attachment.kind === 'routine')
      attachment.data.id = 'shared';
    result.push({ key: 'share:' + category.toLowerCase() + ':' + id, title, category, attachment });
  }
  const { training } = state;
  for (const r of training.workouts) {
    add('Workout', r.id, r.name + ' · ' + new Date(r.time).toLocaleDateString(), {
      kind: 'routine',
      data: r,
    });
  }
  for (const r of training.routines) add('Routine', r.id, r.name, { kind: 'routine', data: r });
  for (const a of training.activities) {
    add('Activity', a.id, a.kind + ' · ' + a.km + ' km · ' + clock(a.minutes * 60), {
      kind: 'activity',
      data: a,
    });
  }
  for (const r of state.recipes) add('Recipe', r.id, r.name, { kind: 'recipe', data: r });
  for (const m of state.meals) {
    add('Meal', m.id, m.name + ' · ' + m.meal, { kind: 'recipe', data: m });
  }
  for (const record of records(training.workouts)) {
    const label =
      record.exercise +
      ' · ' +
      record.reps +
      ' × ' +
      (record.kg ? record.kg + ' kg' : 'bodyweight');
    add('Record', record.exercise, label, { kind: 'achievement', data: label });
  }
  return result;
}

export function savedFromPost(state: AppState, post: Post) {
  return (
    state.training.routines.some((r) => r.id === 'routine-post-' + post.id) ||
    state.recipes.some((r) => r.id === 'recipe-post-' + post.id)
  );
}

// Link the copy to the post, never to an author-supplied ID. Saving the same
// post twice must not overwrite edits to the recipient's personal version.
export function saveFromPost(state: AppState, post: Post): AppState {
  const item = readAttachment(post.attachment);
  if (savedFromPost(state, post)) return state;
  if (item?.kind === 'routine') {
    return {
      ...state,
      training: saveRoutine(state.training, { ...item.data, id: 'routine-post-' + post.id }),
    };
  }
  if (item?.kind === 'recipe') {
    return {
      ...state,
      recipes: [{ ...item.data, id: 'recipe-post-' + post.id }, ...state.recipes],
    };
  }
  return state;
}
