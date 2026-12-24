import { useState } from 'react';
import { View } from 'react-native';
import {
  ArrowUpRight,
  Award,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Heart,
  MessageCircle,
  Route,
  Send,
  Trash2,
  Utensils,
} from 'lucide-react-native';
import { useApp } from '../context';
import { clock, pace } from '../training/model';
import { Button, Card, Field, IconButton, Row, Stack, Tap, Txt, useTheme } from '../ui';
import { saveFromPost, savedFromPost, type Attachment, type Post } from './domain';
import { MediaView } from './MediaView';
import { removeLocalMedia } from './media';
import { Avatar, entryId, since, useCommand } from './shared';

export function AttachmentView({ item, post }: { item: Attachment; post?: Post }) {
  const { state, update, go, notify } = useApp();
  const t = useTheme();
  const [expanded, setExpanded] = useState(false);
  const routine = item.kind === 'routine' ? item.data : null;
  const recipe = item.kind === 'recipe' ? item.data : null;
  const Icon = routine ? Dumbbell : recipe ? Utensils : item.kind === 'activity' ? Route : Award;
  const accent = routine
    ? '#d0f68d'
    : recipe
      ? '#ffddc3'
      : item.kind === 'activity'
        ? '#cde5ff'
        : '#e4d9fe';
  const saved = post && savedFromPost(state, post);
  const title =
    item.kind === 'achievement'
      ? item.data
      : item.kind === 'activity'
        ? item.data.kind
        : item.data.name;
  const exercises = routine ? [...new Set(routine.sets.map((s) => s.exercise))] : [];
  const subtitle =
    item.kind === 'routine'
      ? `${exercises.length} ${exercises.length === 1 ? 'exercise' : 'exercises'} · ${item.data.sets.length} ${item.data.sets.length === 1 ? 'set' : 'sets'}`
      : item.kind === 'recipe'
        ? `${item.data.kcal} kcal · ${item.data.protein} g protein per serving`
        : item.kind === 'activity'
          ? [item.data.km + ' km', clock(item.data.minutes * 60), pace(item.data)]
              .filter(Boolean)
              .join(' · ')
          : 'Personal achievement';
  return (
    <Stack gap={12} style={{ backgroundColor: t.soft, borderRadius: 16, padding: 15 }}>
      <Row gap={12}>
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 13,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: accent,
          }}
        >
          <Icon color="#1D2319" size={22} />
        </View>
        <Stack gap={3} style={{ flex: 1 }}>
          <Txt weight={700} size={16}>
            {title}
          </Txt>
          <Txt color={t.muted} size={13}>
            {subtitle}
          </Txt>
        </Stack>
      </Row>
      {expanded && routine && (
        <Stack gap={9}>
          {exercises.map((exercise) => (
            <Stack gap={1} key={exercise}>
              <Txt weight={600} size={13}>
                {exercise}
              </Txt>
              <Txt color={t.muted} size={13}>
                {routine.sets
                  .filter((s) => s.exercise === exercise)
                  .map((s) => s.reps + ' × ' + (s.kg ? s.kg + ' kg' : 'bodyweight'))
                  .join('   ·   ')}
              </Txt>
            </Stack>
          ))}
        </Stack>
      )}
      {expanded && recipe && (
        <Stack gap={7}>
          <Txt size={13} weight={600}>
            Makes {recipe.servings} {recipe.servings === 1 ? 'serving' : 'servings'}
          </Txt>
          <Txt size={13}>
            {recipe.carbs} g carbs · {recipe.fat} g fat per serving
          </Txt>
          {!!recipe.ingredients && <Txt size={13}>{recipe.ingredients}</Txt>}
          {!!recipe.instructions && (
            <Txt size={13} color={t.muted}>
              {recipe.instructions}
            </Txt>
          )}
        </Stack>
      )}
      {(recipe || routine) && (
        <Row wrap gap={6} style={{ justifyContent: 'space-between' }}>
          {post &&
            (saved ? (
              <Button
                label={routine ? 'View routine' : 'View recipe'}
                icon={ArrowUpRight}
                variant="outline"
                small
                onPress={() =>
                  routine
                    ? go('train', 'routine:routine-post-' + post.id)
                    : go('nutrition', 'recipe:recipe-post-' + post.id)
                }
              />
            ) : (
              <Button
                label={routine ? 'Save routine' : 'Save recipe'}
                icon={Bookmark}
                small
                onPress={() => {
                  update((s) => saveFromPost(s, post));
                  notify(routine ? 'Routine saved in Train.' : 'Recipe saved in Nutrition.');
                }}
              />
            ))}
          <Button
            small
            label={expanded ? 'Less' : 'Details'}
            variant="ghost"
            icon={expanded ? ChevronUp : ChevronDown}
            onPress={() => setExpanded(!expanded)}
          />
          {saved && (
            <Row gap={4}>
              <Check color={t.accent} size={15} />
              <Txt weight={600} color={t.accent} size={12}>
                Saved
              </Txt>
            </Row>
          )}
        </Row>
      )}
    </Stack>
  );
}

export function PostCard({ post }: { post: Post }) {
  const { community, userId, dispatch, cloud, notify } = useApp();
  const t = useTheme();
  const [show, setShow] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [reply, setReply] = useState('');
  const { run, busy } = useCommand();
  const findName = (id: string) => community.people.find((p) => p.id === id)?.name ?? 'Athlete';
  const author = findName(post.author_id);
  const group = community.groups.find((g) => g.id === post.group_id);
  const visibility = group
    ? group.name + (group.private ? ' · Private' : ' · Public')
    : post.audience === 'friends'
      ? 'Friends'
      : 'Everyone';
  const likes = community.likes.filter((l) => l.post_id === post.id);
  const liked = likes.some((l) => l.user_id === userId);
  const comments = community.replies.filter((r) => r.post_id === post.id);
  const like = () =>
    run(() =>
      dispatch({ type: liked ? 'unlike' : 'like', data: { post_id: post.id, user_id: userId } }),
    );
  function send() {
    if (!reply.trim()) return;
    return run(async () => {
      await dispatch({
        type: 'reply',
        data: {
          id: entryId(),
          post_id: post.id,
          author_id: userId,
          created_at: Date.now(),
          body: reply.trim(),
        },
      });
      setReply('');
    });
  }
  return (
    <Card gap={15}>
      <Row gap={11}>
        <Avatar name={author} />
        <Stack gap={2} style={{ flex: 1 }}>
          <Txt weight={700} size={15}>
            {author}
          </Txt>
          <Txt size={12} color={t.muted}>
            {since(post.created_at)} · {visibility}
          </Txt>
        </Stack>
        {userId === post.author_id && (
          <IconButton label="Delete post" icon={Trash2} onPress={() => setConfirm(!confirm)} />
        )}
      </Row>
      {confirm && (
        <Stack gap={8}>
          <Txt>Delete this post and its replies? Saved copies will remain with their owners.</Txt>
          <Row wrap>
            <Button
              small
              variant="danger"
              label="Confirm delete"
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await dispatch({ type: 'deletePost', id: post.id });
                  if (!cloud && post.media) await removeLocalMedia(post.media);
                  notify('Post deleted.');
                })
              }
            />
            <Button label="Cancel" small variant="ghost" onPress={() => setConfirm(false)} />
          </Row>
        </Stack>
      )}
      <Txt size={15}>{post.body}</Txt>
      {post.media && (
        <MediaView key={post.media} source={post.media} video={post.video} local={!cloud} />
      )}
      {post.attachment && <AttachmentView item={post.attachment} post={post} />}
      <Row
        gap={18}
        wrap
        style={{ borderTopColor: t.line, borderTopWidth: 1, paddingTop: 5, marginBottom: -8 }}
      >
        <Tap
          label={liked ? 'Unlike post' : 'Like post'}
          onPress={like}
          disabled={busy}
          style={{ minHeight: 42, justifyContent: 'center' }}
        >
          <Row gap={7}>
            <Heart size={19} color={liked ? t.danger : t.muted} fill={liked ? t.danger : 'none'} />
            <Txt weight={600} size={13}>
              {likes.length}
            </Txt>
          </Row>
        </Tap>
        <Tap
          label={show ? 'Hide comments' : 'Show comments'}
          onPress={() => setShow(!show)}
          style={{ minHeight: 42, justifyContent: 'center' }}
        >
          <Row gap={7}>
            <MessageCircle size={19} color={t.muted} />
            <Txt weight={600} size={13}>
              {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
            </Txt>
          </Row>
        </Tap>
      </Row>
      {show && (
        <Stack gap={14}>
          {comments.map((r) => (
            <Row key={r.id} style={{ alignItems: 'flex-start' }}>
              <Avatar name={findName(r.author_id)} size={32} />
              <Stack gap={3} style={{ flex: 1 }}>
                <Txt size={13} weight={700}>
                  {findName(r.author_id)}{' '}
                  <Txt size={12} color={t.muted}>
                    {since(r.created_at)}
                  </Txt>
                </Txt>
                <Txt>{r.body}</Txt>
              </Stack>
            </Row>
          ))}
          <Row>
            <View style={{ flex: 1 }}>
              <Field
                placeholder="Add a comment"
                value={reply}
                onChangeText={setReply}
                maxLength={1000}
                onSubmitEditing={send}
                editable={!busy}
              />
            </View>
            <IconButton
              label="Send comment"
              icon={Send}
              disabled={!reply.trim() || busy}
              onPress={send}
            />
          </Row>
        </Stack>
      )}
    </Card>
  );
}
