import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  Check,
  ChevronRight,
  MessageCircle,
  Send,
  UserPlus,
  UserRoundMinus,
} from 'lucide-react-native';
import { useApp } from '../context';
import {
  Button,
  Card,
  Field,
  Heading,
  IconButton,
  Row,
  Sheet,
  Stack,
  Tap,
  Txt,
  useTheme,
} from '../ui';
import { connection, friends, type Person } from './domain';
import { Avatar, entryId, since, useCommand } from './shared';

type Open = { openChat: (person: Person) => void };

export function People({ openChat, compact = false }: Open & { compact?: boolean }) {
  const t = useTheme();
  const { community, userId, dispatch, notify } = useApp();
  const { busy, run } = useCommand();
  const [query, setQuery] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const rows = community.people
    .filter((p) => p.id !== userId && p.name.toLowerCase().includes(query.trim().toLowerCase()))
    .map((person) => {
      const link = connection(community, userId, person.id);
      const incoming = link && !link.accepted && link.recipient === userId;
      return { person, link, incoming, order: incoming ? 0 : link?.accepted ? 1 : link ? 2 : 3 };
    })
    .sort((a, b) => a.order - b.order);
  return (
    <Card gap={14}>
      <Heading title={compact ? 'Your circle' : 'Find athletes'} />
      {!compact && <Field placeholder="Search by name" value={query} onChangeText={setQuery} />}
      {rows.length === 0 && (
        <Txt color={t.muted}>
          {query ? 'No athletes match your search.' : 'No other athletes here yet.'}
        </Txt>
      )}
      {(compact ? rows.slice(0, 4) : rows).map(({ person, link, incoming }) => {
        const cancel = () =>
          run(async () => {
            if (!link) return;
            await dispatch({ type: 'unfriend', data: link });
            setRemoving(null);
            notify(
              link.accepted
                ? 'Friend removed.'
                : incoming
                  ? 'Request declined.'
                  : 'Request canceled.',
            );
          });
        return (
          <Stack
            key={person.id}
            gap={10}
            style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.line }}
          >
            <Row wrap gap={8} style={{ justifyContent: 'space-between' }}>
              <Row style={{ flexGrow: 1, flexBasis: 145, flexShrink: 1 }}>
                <Avatar name={person.name} size={37} />
                <Stack gap={2} style={{ flex: 1 }}>
                  <Txt weight={600}>{person.name}</Txt>
                  <Txt size={12} color={t.muted}>
                    {incoming
                      ? 'Friend request'
                      : link?.accepted
                        ? 'Friends'
                        : link
                          ? 'Request sent'
                          : person.city || 'Athlete'}
                  </Txt>
                </Stack>
              </Row>
              {link?.accepted ? (
                <Row gap={6}>
                  <IconButton
                    label={'Message ' + person.name}
                    icon={MessageCircle}
                    onPress={() => openChat(person)}
                  />
                  {!compact && (
                    <IconButton
                      label={'Remove ' + person.name}
                      icon={UserRoundMinus}
                      onPress={() => setRemoving(person.id)}
                    />
                  )}
                </Row>
              ) : link ? (
                <Row gap={6} wrap>
                  {incoming && (
                    <Button
                      label="Accept"
                      small
                      icon={Check}
                      disabled={busy}
                      onPress={() =>
                        run(async () => {
                          await dispatch({ type: 'friend', data: { ...link, accepted: true } });
                          notify('You and ' + person.name + ' are now friends.');
                        })
                      }
                    />
                  )}
                  <Button
                    label={incoming ? 'Decline' : 'Cancel request'}
                    small
                    variant="outline"
                    disabled={busy}
                    onPress={cancel}
                  />
                </Row>
              ) : (
                <Button
                  label="Add friend"
                  small
                  icon={UserPlus}
                  variant="soft"
                  disabled={busy}
                  onPress={() =>
                    run(async () => {
                      await dispatch({
                        type: 'friend',
                        data: { sender: userId, recipient: person.id, accepted: false },
                      });
                      notify('Friend request sent.');
                    })
                  }
                />
              )}
            </Row>
            {removing === person.id && link?.accepted && (
              <Row wrap>
                <Button
                  label="Remove friend"
                  variant="danger"
                  small
                  disabled={busy}
                  onPress={cancel}
                />
                <Button
                  label="Keep friend"
                  variant="ghost"
                  small
                  onPress={() => setRemoving(null)}
                />
              </Row>
            )}
          </Stack>
        );
      })}
    </Card>
  );
}

export function Inbox({ openChat, find }: { find: () => void } & Open) {
  const { community, userId } = useApp();
  const t = useTheme();
  const peers = community.people
    .filter((p) => p.id !== userId)
    .map((person) => ({
      person,
      latest: community.messages
        .filter(
          (m) =>
            (m.recipient === userId && m.sender === person.id) ||
            (m.sender === userId && m.recipient === person.id),
        )
        .at(-1),
    }))
    .filter((p) => p.latest || friends(community, userId, p.person.id))
    .sort((a, b) => (b.latest?.created_at ?? 0) - (a.latest?.created_at ?? 0));
  return (
    <Card>
      <Heading title="Messages" subtitle="Only friends can send each other messages." />
      {peers.map(({ person, latest }) => (
        <Tap
          key={person.id}
          label={'Chat with ' + person.name}
          onPress={() => openChat(person)}
          style={{ paddingVertical: 12, borderTopWidth: 1, borderColor: t.line }}
        >
          <Row>
            <Avatar name={person.name} />
            <Stack style={{ flex: 1 }} gap={4}>
              <Row wrap style={{ justifyContent: 'space-between' }}>
                <Txt weight={700}>{person.name}</Txt>
                {latest && (
                  <Txt size={12} color={t.muted}>
                    {since(latest.created_at)}
                  </Txt>
                )}
              </Row>
              <Txt color={t.muted} numberOfLines={1}>
                {latest
                  ? (latest.sender === userId ? 'You · ' : '') + latest.body
                  : 'Start a conversation'}
              </Txt>
            </Stack>
            <ChevronRight size={18} color={t.muted} />
          </Row>
        </Tap>
      ))}
      <Button label="Find friends" small variant="soft" onPress={find} />
    </Card>
  );
}

export function Chat({ peer, close }: { peer: Person; close: () => void }) {
  const t = useTheme();
  const { community, userId, dispatch, cloud, refresh } = useApp();
  const [body, setBody] = useState('');
  const { busy, run, error } = useCommand();
  const list = useRef<ScrollView>(null);
  const messages = community.messages.filter(
    (m) =>
      (m.recipient === userId && m.sender === peer.id) ||
      (m.sender === userId && m.recipient === peer.id),
  );
  function send() {
    if (!body.trim()) return;
    return run(async () => {
      await dispatch({
        type: 'message',
        data: {
          id: entryId(),
          body: body.trim(),
          sender: userId,
          recipient: peer.id,
          created_at: Date.now(),
        },
      });
      setBody('');
    }, true);
  }
  return (
    <Sheet title={peer.name} visible onClose={close}>
      {cloud ? (
        <Button
          label="Check for replies"
          small
          variant="outline"
          disabled={busy}
          onPress={() => run(refresh, true)}
        />
      ) : (
        <Txt color={t.muted} size={13}>
          This local conversation stays on your device.
        </Txt>
      )}
      <ScrollView
        ref={list}
        nestedScrollEnabled
        style={{ maxHeight: 300 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{ gap: 12 }}
      >
        {!messages.length && <Txt color={t.muted}>Say hello to {peer.name}.</Txt>}
        {messages.map((m) => (
          <Stack
            key={m.id}
            gap={4}
            style={{
              alignSelf: m.sender === userId ? 'flex-end' : 'flex-start',
              padding: 13,
              backgroundColor: m.sender === userId ? t.lime : t.soft,
              borderRadius: 14,
              maxWidth: '90%',
            }}
          >
            <Txt color={m.sender === userId ? '#10150A' : t.ink}>{m.body}</Txt>
            <Txt size={11} color={m.sender === userId ? '#414E30' : t.muted}>
              {since(m.created_at)}
            </Txt>
          </Stack>
        ))}
      </ScrollView>
      {friends(community, userId, peer.id) ? (
        <Row>
          <View style={{ flex: 1 }}>
            <Field
              placeholder="Write a message"
              value={body}
              onChangeText={setBody}
              onSubmitEditing={send}
              editable={!busy}
              maxLength={1000}
            />
          </View>
          <IconButton
            icon={Send}
            label="Send message"
            disabled={!body.trim() || busy}
            onPress={send}
          />
        </Row>
      ) : (
        <Txt color={t.muted}>Add this athlete as a friend to send messages.</Txt>
      )}
      {error ? <Txt color={t.danger}>{error}</Txt> : null}
    </Sheet>
  );
}
