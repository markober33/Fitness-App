import { useState } from 'react';
import { Globe, LockKeyhole, Plus } from 'lucide-react-native';
import { useApp } from '../context';
import { Button, Card, Chip, Field, Heading, Row, Sheet, Stack, Txt, useTheme } from '../ui';
import { member, type Group } from './domain';
import { entryId, useCommand } from './shared';

function CreateClub({ close }: { close: () => void }) {
  const { userId, dispatch, notify } = useApp();
  const t = useTheme();
  const { busy, run, error } = useCommand();
  const [name, setName] = useState('');
  const [privateClub, setPrivate] = useState(true);
  return (
    <Sheet visible title="Create a club" onClose={close}>
      <Field label="Club name" value={name} onChangeText={setName} maxLength={64} />
      <Row wrap>
        <Chip
          label="Private"
          icon={LockKeyhole}
          selected={privateClub}
          onPress={() => setPrivate(true)}
        />
        <Chip
          label="Public"
          icon={Globe}
          selected={!privateClub}
          onPress={() => setPrivate(false)}
        />
      </Row>
      <Txt color={t.muted}>
        {privateClub
          ? 'Anyone can discover the club by name. Only members you approve can see posts or publish.'
          : 'Anyone can view club posts and join without approval.'}
      </Txt>
      {error ? <Txt color={t.danger}>{error}</Txt> : null}
      <Button
        label="Create club"
        variant="lime"
        disabled={busy || !name.trim()}
        onPress={() =>
          run(async () => {
            await dispatch({
              type: 'group',
              data: { id: entryId(), owner_id: userId, name: name.trim(), private: privateClub },
            });
            notify('Club created.');
            close();
          }, true)
        }
      />
    </Sheet>
  );
}

function ClubRow({ group, open }: { group: Group; open: (club: Group) => void }) {
  const { community, userId, dispatch, notify } = useApp();
  const { busy, run } = useCommand();
  const t = useTheme();
  const owner = group.owner_id === userId;
  const members = community.memberships.filter((m) => m.group_id === group.id);
  const mine = members.find((m) => m.user_id === userId);
  const joined = member(community, userId, group);
  const name = (id: string) => community.people.find((p) => p.id === id)?.name ?? 'Athlete';
  return (
    <Card>
      <Row>
        {group.private ? (
          <LockKeyhole size={21} color={t.muted} />
        ) : (
          <Globe size={21} color={t.muted} />
        )}
        <Heading
          title={group.name}
          subtitle={
            (group.private ? 'Private' : 'Public') +
            ' · ' +
            (owner
              ? 'You manage this club'
              : mine?.approved
                ? 'Member'
                : mine
                  ? 'Approval pending'
                  : 'Hosted by ' + name(group.owner_id))
          }
        />
      </Row>
      <Row wrap>
        {(joined || !group.private) && (
          <Button label="View posts" small onPress={() => open(group)} />
        )}
        {!owner &&
          (mine ? (
            <Button
              label={joined ? 'Leave club' : 'Cancel request'}
              variant="outline"
              small
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await dispatch({ type: 'leave', data: mine });
                  notify(joined ? 'You left the club.' : 'Request canceled.');
                })
              }
            />
          ) : (
            <Button
              label={group.private ? 'Request access' : 'Join club'}
              small
              variant={group.private ? 'primary' : 'lime'}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await dispatch({
                    type: 'join',
                    data: { group_id: group.id, user_id: userId, approved: !group.private },
                  });
                  notify(
                    group.private
                      ? 'Request sent to the club owner.'
                      : 'You joined ' + group.name + '.',
                  );
                })
              }
            />
          ))}
      </Row>
      {owner &&
        members.map((m) => (
          <Row
            wrap
            key={m.user_id}
            style={{
              justifyContent: 'space-between',
              borderTopWidth: 1,
              borderTopColor: t.line,
              paddingTop: 12,
            }}
          >
            <Txt weight={600}>
              {name(m.user_id)} · {m.approved ? 'Member' : 'Requested access'}
            </Txt>
            <Row wrap>
              {!m.approved && (
                <Button
                  label="Approve"
                  small
                  disabled={busy}
                  onPress={() =>
                    run(() => dispatch({ type: 'join', data: { ...m, approved: true } }))
                  }
                />
              )}
              <Button
                label={m.approved ? 'Remove member' : 'Decline'}
                small
                variant="outline"
                disabled={busy}
                onPress={() => run(() => dispatch({ type: 'leave', data: m }))}
              />
            </Row>
          </Row>
        ))}
    </Card>
  );
}

export function Clubs({ open }: { open: (club: Group) => void }) {
  const { community } = useApp();
  const t = useTheme();
  const [show, setShow] = useState(false);
  const [query, setQuery] = useState('');
  const groups = community.groups.filter((g) =>
    g.name.toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <Stack gap={16}>
      <Row wrap>
        <Stack style={{ flexGrow: 1, flexBasis: 180, flexShrink: 1 }}>
          <Field placeholder="Search clubs" value={query} onChangeText={setQuery} />
        </Stack>
        <Button label="New club" icon={Plus} onPress={() => setShow(true)} />
      </Row>
      {groups.map((g) => (
        <ClubRow key={g.id} group={g} open={open} />
      ))}
      {!groups.length && (
        <Txt color={t.muted}>
          {query ? 'No clubs match your search.' : 'Create the first club.'}
        </Txt>
      )}
      {show && <CreateClub close={() => setShow(false)} />}
    </Stack>
  );
}
