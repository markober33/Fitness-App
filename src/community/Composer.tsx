import { useEffect, useMemo, useState } from 'react';
import { ChevronUp, ImagePlus, Paperclip, Send, X } from 'lucide-react-native';
import { useApp } from '../context';
import { Button, Chip, Field, Row, Sheet, Stack, Txt, useTheme } from '../ui';
import { categories, choices, member, type Category, type Choice } from './domain';
import { chooseMedia, MediaView, releaseUrl, storeMedia, type Picked } from './MediaView';
import { entryId, useCommand } from './shared';
import { AttachmentView } from './Post';

export type Draft = { intent?: string; groupId?: string };
export function Composer({
  draft,
  close,
  sent,
}: {
  draft: Draft;
  close: () => void;
  sent: () => void;
}) {
  const t = useTheme();
  const { state, community, userId, cloud, dispatch, notify } = useApp();
  const list = useMemo(() => choices(state), [state]);
  const [selected, setSelected] = useState<Choice | undefined>(() =>
    list.find((item) => item.key === draft.intent),
  );
  const [caption, setCaption] = useState('');
  const [audience, setAudience] = useState<string>(draft.groupId ?? state.profile.audience);
  const [show, setShow] = useState(false);
  const [category, setCategory] = useState<Category>(
    selected?.category ?? list[0]?.category ?? 'Workout',
  );
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<Picked | null>(null);
  const { busy, error, run } = useCommand();
  const groups = community.groups.filter((g) => member(community, userId, g));
  const group = groups.find((g) => g.id === audience);
  const privateDefault = audience === 'private';
  const matches = list.filter(
    (c) => c.category === category && c.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  useEffect(() => () => releaseUrl(picked?.uri), [picked]);
  function submit() {
    return run(async () => {
      const id = entryId();
      const visible = audience === 'public' || audience === 'friends' ? audience : 'group';
      if (visible === 'group' && !group) throw new Error('Choose an audience.');
      const body =
        caption.trim() ||
        (selected
          ? selected.category === 'Activity'
            ? 'Shared an activity.'
            : 'Shared a ' + selected.category.toLowerCase() + '.'
          : picked?.video
            ? 'Shared a video.'
            : 'Shared a photo.');
      const media = picked ? await storeMedia(cloud, id, picked) : null;
      await dispatch({
        type: 'post',
        data: {
          id,
          author_id: userId,
          body,
          created_at: Date.now(),
          audience: visible,
          group_id: group?.id ?? null,
          attachment: selected?.attachment ?? null,
          media,
          video: !!picked?.video,
        },
      });
      sent();
      notify(cloud ? 'Post shared.' : 'Post saved in the local feed.');
    }, true);
  }
  return (
    <Sheet
      title="New post"
      visible
      onClose={() => {
        if (!busy) close();
      }}
    >
      <Field
        label="Caption"
        editable={!busy}
        multiline
        placeholder="What did you work on today?"
        value={caption}
        onChangeText={setCaption}
        maxLength={1000}
      />
      {selected && (
        <Stack gap={6}>
          <AttachmentView item={selected.attachment} />
          <Button
            label="Remove attachment"
            small
            variant="ghost"
            icon={X}
            disabled={busy}
            onPress={() => setSelected(undefined)}
          />
        </Stack>
      )}
      {picked && (
        <Stack gap={6}>
          <MediaView source={picked.uri} video={picked.video} />
          {picked.video && (
            <Txt color={t.danger} size={13}>
              Video files can contain GPS metadata. Remove location details before sharing.
            </Txt>
          )}
          <Button
            label="Remove media"
            small
            variant="ghost"
            icon={X}
            disabled={busy}
            onPress={() => setPicked(null)}
          />
        </Stack>
      )}
      <Row wrap gap={8}>
        <Button
          label={show ? 'Hide library' : selected ? 'Change attachment' : 'Attach a log'}
          variant="soft"
          small
          disabled={busy}
          icon={show ? ChevronUp : Paperclip}
          onPress={() => setShow(!show)}
        />
        {!picked && (
          <Button
            label="Photo or video"
            small
            variant="soft"
            icon={ImagePlus}
            disabled={busy}
            onPress={() =>
              run(async () => {
                const item = await chooseMedia();
                if (item) setPicked(item);
              }, true)
            }
          />
        )}
      </Row>
      {show && (
        <Stack>
          <Row gap={6} wrap>
            {categories.map((name) => (
              <Chip
                key={name}
                label={name}
                selected={category === name}
                onPress={() => {
                  setCategory(name);
                  setSearch('');
                }}
              />
            ))}
          </Row>
          <Field placeholder="Search your library" value={search} onChangeText={setSearch} />
          {matches.length === 0 ? (
            <Txt color={t.muted}>
              No matches in this category. Try another entry from your library.
            </Txt>
          ) : (
            matches.map((choice, index) => (
              <Button
                key={choice.key + index}
                label={choice.title}
                small
                variant="outline"
                disabled={busy}
                onPress={() => {
                  setSelected(choice);
                  setShow(false);
                }}
              />
            ))
          )}
        </Stack>
      )}
      <Stack gap={9}>
        <Txt weight={700}>Who can see this?</Txt>
        <Row wrap gap={7}>
          <Chip
            label="Friends"
            selected={audience === 'friends'}
            disabled={busy}
            onPress={() => setAudience('friends')}
          />
          <Chip
            label="Everyone"
            selected={audience === 'public'}
            disabled={busy}
            onPress={() => setAudience('public')}
          />
          {groups.map((g) => (
            <Chip
              key={g.id}
              label={g.name}
              selected={audience === g.id}
              disabled={busy}
              onPress={() => setAudience(g.id)}
            />
          ))}
        </Row>
        <Txt size={13} color={t.muted}>
          {privateDefault
            ? 'Your default is private. Choose an audience to share this post.'
            : group
              ? group.private
                ? 'Only approved club members can view this post.'
                : 'This club is public. All athletes can see this post.'
              : audience === 'friends'
                ? 'Visible to accepted friends.'
                : 'Visible to all athletes.'}
          {!cloud ? ' Local posts stay on this device.' : ''}
        </Txt>
        {selected && (
          <Txt size={12} color={t.muted}>
            Shared routines and recipes can be saved independently. No GPS route or health reading
            is attached.
          </Txt>
        )}
      </Stack>
      {error ? <Txt color={t.danger}>{error}</Txt> : null}
      <Button
        label={busy ? 'Working…' : 'Publish post'}
        icon={Send}
        variant="lime"
        disabled={busy || privateDefault || (!caption.trim() && !selected && !picked)}
        onPress={submit}
      />
    </Sheet>
  );
}
