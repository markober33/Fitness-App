import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ArrowLeft, ArrowUpRight, Plus, Trophy } from 'lucide-react-native';
import { useApp } from '../context';
import { Button, Card, Chip, Heading, Row, Stack, Txt, useTheme, useWide } from '../ui';
import { canRead, friends, member, type Group, type Person } from './domain';
import { Clubs } from './Clubs';
import { Composer, type Draft } from './Composer';
import { Chat, Inbox, People } from './People';
import { PostCard } from './Post';
import { Refresh } from './shared';

const tabs = ['Feed', 'People', 'Clubs', 'Inbox'] as const;
type Tab = (typeof tabs)[number];
const views = ['All posts', 'Friends', 'Mine'] as const;

export function Social() {
  const { state, cloud, community, userId, intent, clearIntent, go } = useApp();
  const t = useTheme();
  const wide = useWide();
  const [tab, setTab] = useState<Tab>('Feed');
  const [view, setView] = useState<(typeof views)[number]>('All posts');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [peer, setPeer] = useState<Person | null>(null);
  const [club, setClub] = useState<Group | null>(null);
  const [limit, setLimit] = useState(10);
  useEffect(() => {
    if (!intent) return;
    if (intent.startsWith('share:')) setDraft({ intent });
    clearIntent();
  }, [intent, clearIntent]);
  function select(next: Tab) {
    setClub(null);
    setTab(next);
    setView('All posts');
    setLimit(10);
  }
  const posts = community.posts.filter((p) => {
    if (!canRead(community, userId, p)) return false;
    if (club) return p.group_id === club.id;
    if (view === 'Mine') return p.author_id === userId;
    return view === 'All posts' || friends(community, userId, p.author_id);
  });
  const canPost = !club || member(community, userId, club);
  return (
    <Stack gap={16}>
      <Row wrap gap={8} style={{ justifyContent: 'space-between' }}>
        <Row wrap gap={6}>
          {tabs.map((name) => (
            <Chip key={name} label={name} selected={tab === name} onPress={() => select(name)} />
          ))}
        </Row>
        <Row>
          <Refresh />
          {canPost && (
            <Button label="New post" icon={Plus} onPress={() => setDraft({ groupId: club?.id })} />
          )}
        </Row>
      </Row>
      {!cloud && (
        <Txt color={t.muted} size={13}>
          {state.sample
            ? 'Sample community · posts and messages stay on this device.'
            : 'Local feed · a hosted account enables sharing and chat with other athletes.'}
        </Txt>
      )}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20, alignItems: 'flex-start' }}>
        <Stack gap={16} style={wide ? { flex: 1.7 } : { width: '100%' }}>
          {tab === 'Feed' ? (
            <>
              {club ? (
                <Card>
                  <Heading
                    title={club.name}
                    subtitle={
                      club.private
                        ? 'Private club'
                        : canPost
                          ? 'Public club'
                          : 'Join from Clubs to publish here.'
                    }
                  />
                  <Button
                    label="Back to clubs"
                    variant="soft"
                    small
                    icon={ArrowLeft}
                    onPress={() => select('Clubs')}
                  />
                </Card>
              ) : (
                <Row wrap gap={5}>
                  {views.map((name) => (
                    <Button
                      key={name}
                      label={name}
                      variant={view === name ? 'primary' : 'ghost'}
                      small
                      onPress={() => {
                        setView(name);
                        setLimit(10);
                      }}
                    />
                  ))}
                </Row>
              )}
              {posts.length === 0 && (
                <Card>
                  <Heading
                    title="No posts here yet"
                    subtitle={
                      view === 'Friends'
                        ? 'Find athletes to get new updates from your friends.'
                        : 'Choose another feed or share your own progress.'
                    }
                  />
                  <Button
                    label={view === 'Friends' ? 'Find friends' : 'Browse clubs'}
                    variant="outline"
                    onPress={() => select(view === 'Friends' ? 'People' : 'Clubs')}
                  />
                </Card>
              )}
              {posts.slice(0, limit).map((post) => (
                <PostCard post={post} key={post.id} />
              ))}
              {posts.length > limit && (
                <Button
                  label="Show more posts"
                  variant="outline"
                  onPress={() => setLimit(limit + 10)}
                />
              )}
            </>
          ) : tab === 'People' ? (
            <People openChat={setPeer} />
          ) : tab === 'Inbox' ? (
            <Inbox openChat={setPeer} find={() => select('People')} />
          ) : (
            <Clubs
              open={(group) => {
                select('Feed');
                setClub(group);
              }}
            />
          )}
        </Stack>
        {wide && (
          <Stack gap={16} style={{ flex: 1 }}>
            {tab !== 'People' && <People compact openChat={setPeer} />}
            <Card style={{ backgroundColor: '#191C1D', borderColor: '#191C1D' }}>
              <Trophy size={28} color={t.lime} />
              <Txt weight={700} size={19} color="#FFFFFF">
                Train together
              </Txt>
              <Txt color="#CFD4CC">Join a team or see how your rating compares with friends.</Txt>
              <Button
                label="Explore challenges"
                small
                variant="lime"
                icon={ArrowUpRight}
                onPress={() => go('compete')}
              />
            </Card>
          </Stack>
        )}
      </View>
      {draft && (
        <Composer
          draft={draft}
          close={() => setDraft(null)}
          sent={() => {
            setDraft(null);
            select('Feed');
          }}
        />
      )}
      {peer && <Chat peer={peer} close={() => setPeer(null)} />}
    </Stack>
  );
}
