import { useState } from 'react';
import { View } from 'react-native';
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flag,
  Medal,
  Route,
  Trophy,
  UsersRound,
} from 'lucide-react-native';
import { useApp } from '../context';
import { Button, Card, Chip, Heading, Row, Stack, Txt, useTheme, useWide } from '../ui';
import {
  athlete,
  challenges,
  division,
  enrollment,
  leaderboard,
  monthlyId,
  ratingBreakdown,
  scopes,
  tiers,
  type Challenge,
  type Scope,
} from './domain';
import { Avatar, Refresh, useCommand } from './shared';

function Meter({ value, color, track }: { value: number; color: string; track?: string }) {
  const t = useTheme();
  const percentage = Math.min(100, Math.max(0, value * 100));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percentage) }}
      style={{ height: 8, backgroundColor: track ?? t.line, borderRadius: 8, overflow: 'hidden' }}
    >
      <View
        style={{ height: 8, width: `${percentage}%`, borderRadius: 8, backgroundColor: color }}
      />
    </View>
  );
}

function Rating() {
  const t = useTheme();
  const { state, update, go } = useApp();
  const [open, setOpen] = useState(false);
  const { score, days, duration, consistency } = ratingBreakdown(state.training);
  const next = tiers.find((tier) => tier.min > score);
  const active = state.profile.compete;
  return (
    <Stack gap={12}>
      <Card
        style={{ backgroundColor: '#191C1D', borderColor: '#26292A', overflow: 'hidden' }}
        gap={18}
      >
        <Row wrap style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Medal size={21} color={t.lime} />
            <Txt weight={700} size={14} color="#FFFFFF">
              {active ? division(score) + ' division' : 'Private rating'}
            </Txt>
          </Row>
          <Txt size={12} color="#C7CBD1">
            Last 28 days
          </Txt>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Row gap={8} style={{ alignItems: 'baseline' }}>
              <Txt size={48} color={t.lime} weight={800} style={{ letterSpacing: -2 }}>
                {score}
              </Txt>
              <Txt size={17} color="#C7CBD1" weight={500}>
                / 1,000
              </Txt>
            </Row>
            <Txt size={13} color="#FFFFFF">
              {days} {days === 1 ? 'active day' : 'active days'}
            </Txt>
          </View>
          <Trophy size={66} color={t.lime} strokeWidth={1.3} />
        </Row>
        <Stack gap={9}>
          <Meter value={score / 1000} color={t.lime} track="#414645" />
          <Txt size={13} color="#D9DDDF">
            {next ? next.min - score + ' points to ' + next.name : 'Diamond achieved'}
          </Txt>
        </Stack>
      </Card>
      {!active && (
        <Card gap={12}>
          <Heading title="Join the leaderboard" />
          <Txt color={t.muted}>
            Publish your name and rating to other athletes. Your personal training log stays
            private.
            {state.profile.shareRegion ? ' Your profile also permits sharing your region.' : ''}
          </Txt>
          <Button
            label="Enable ratings"
            icon={Trophy}
            variant="lime"
            onPress={() => update((s) => ({ ...s, profile: { ...s.profile, compete: true } }))}
          />
        </Card>
      )}
      <Row wrap style={{ justifyContent: 'space-between' }}>
        <Button
          label="How scoring works"
          icon={open ? ChevronUp : ChevronDown}
          variant="ghost"
          small
          onPress={() => setOpen(!open)}
        />
        <Button label="Privacy settings" small variant="ghost" onPress={() => go('profile')} />
      </Row>
      {open && (
        <Card gap={10}>
          <Txt weight={700}>Your score breakdown</Txt>
          <Txt>
            {consistency} points for showing up · {duration} for time
          </Txt>
          <Txt size={13} color={t.muted}>
            Earn 25 points once per active day, plus 5 for every 10 minutes up to 90 minutes per
            day. The last 28 UTC days count, capped at 1,000 points. Scores update when you open the
            app or log a session.
          </Txt>
          <Txt weight={600} size={13}>
            {tiers.map((tier) => tier.name + ' ' + tier.min).join('   ·   ')}
          </Txt>
          <Txt color={t.muted} size={13}>
            A check mark means a reviewer verified that rating. A change to the score clears the
            check. All other ratings and challenge results are self-reported.
          </Txt>
        </Card>
      )}
    </Stack>
  );
}

function Standings() {
  const t = useTheme();
  const { community, state, userId, go } = useApp();
  const [scope, setScope] = useState<Scope>('World');
  const [verified, setVerified] = useState(false);
  const [limit, setLimit] = useState(10);
  const me = community.people.find((p) => p.id === userId) ?? {
    ...athlete(userId, state),
    verified: false,
  };
  const people = leaderboard(community, me, scope, verified);
  const rank = people.find((p) => p.id === userId)?.rank;
  const missing =
    scope !== 'World' &&
    scope !== 'Friends' &&
    !me[scope.toLowerCase() as 'city' | 'state' | 'county' | 'country'];
  return (
    <Card gap={16}>
      <Row style={{ justifyContent: 'space-between' }} wrap>
        <Heading title="Leaderboard" />
        <Refresh />
      </Row>
      <Row gap={7} wrap>
        {scopes.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={scope === item}
            onPress={() => {
              setScope(item);
              setLimit(10);
            }}
          />
        ))}
      </Row>
      <Row wrap style={{ justifyContent: 'space-between' }}>
        <Button
          label="Verified only"
          icon={verified ? Check : BadgeCheck}
          variant={verified ? 'primary' : 'outline'}
          small
          onPress={() => setVerified(!verified)}
        />
        {rank !== undefined && (
          <Txt size={13} weight={600}>
            Your rank #{rank}
          </Txt>
        )}
      </Row>
      {missing ? (
        <Stack>
          <Txt color={t.muted}>
            To compare by {scope.toLowerCase()}, enable ratings and share your {scope.toLowerCase()}{' '}
            in Profile.
          </Txt>
          <Button label="Edit profile" variant="outline" small onPress={() => go('profile')} />
        </Stack>
      ) : people.length === 0 ? (
        <Txt color={t.muted}>No athletes match these filters yet.</Txt>
      ) : (
        <Stack gap={2}>
          {people.slice(0, limit).map((p) => {
            const you = p.id === userId;
            return (
              <Row
                key={p.id}
                gap={10}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 7,
                  backgroundColor: you ? t.soft : 'transparent',
                  borderRadius: 12,
                }}
              >
                <Txt weight={700} size={13} color={t.muted} style={{ minWidth: 17 }}>
                  {p.rank}
                </Txt>
                <Avatar name={p.name} size={34} />
                <View style={{ flex: 1 }}>
                  <Row gap={4}>
                    <Txt weight={700} style={{ flexShrink: 1 }}>
                      {p.name}
                      {you ? ' (you)' : ''}
                    </Txt>
                    {p.verified && (
                      <BadgeCheck accessibilityLabel="Verified rating" size={16} color={t.accent} />
                    )}
                  </Row>
                  <Txt size={12} color={t.muted}>
                    {division(p.score ?? 0)}
                  </Txt>
                </View>
                <Txt weight={700} size={16}>
                  {p.score}
                </Txt>
              </Row>
            );
          })}
          {people.length > limit && (
            <Button
              label="Show more athletes"
              variant="soft"
              onPress={() => setLimit(limit + 20)}
            />
          )}
        </Stack>
      )}
      <Row gap={6}>
        <BadgeCheck color={t.accent} size={16} />
        <Txt size={12} color={t.muted} style={{ flex: 1 }}>
          Verified rating · all other ratings are self-reported.
        </Txt>
      </Row>
    </Card>
  );
}

function ChallengeCard({ challenge, now }: { challenge: Challenge; now: number }) {
  const t = useTheme();
  const { community, state, userId, dispatch, notify } = useApp();
  const { run, busy } = useCommand();
  const entries = community.enrollments.filter((e) => e.challenge_id === monthlyId(challenge, now));
  const current = entries.find((e) => e.user_id === userId);
  const teamEvent = challenge.id === 'team';
  const distance = challenge.id === 'distance';
  const Icon = teamEvent ? UsersRound : distance ? Route : Dumbbell;
  const color = teamEvent ? t.purple : distance ? t.blue : t.orange;
  function enter(team: string | null) {
    return run(async () => {
      await dispatch({
        type: 'enroll',
        data: enrollment(userId, state.training, challenge, team, Date.now()),
      });
      notify(team ? 'Joined Team ' + team + '.' : 'Challenge joined.');
    });
  }
  function scoreLabel(value: number) {
    return distance
      ? (value / 10).toFixed(1) + ' km'
      : value + (value === 1 ? ' session' : ' sessions');
  }
  return (
    <Card gap={14}>
      <Row>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: t.soft,
          }}
        >
          <Icon size={24} color={color} />
        </View>
        <Stack gap={3} style={{ flex: 1 }}>
          <Txt size={17} weight={700}>
            {challenge.title}
          </Txt>
          <Txt size={13} color={t.muted}>
            {challenge.caption}
          </Txt>
        </Stack>
      </Row>
      {teamEvent
        ? (['North', 'South'] as const).map((team) => {
            const total = entries
              .filter((e) => e.team === team)
              .reduce((sum, e) => sum + e.score, 0);
            return (
              <Stack key={team} gap={7}>
                <Row style={{ justifyContent: 'space-between' }} wrap>
                  <Txt weight={600} size={13}>
                    {team}
                    {current?.team === team ? ' · your team' : ''}
                  </Txt>
                  <Txt size={13} color={t.muted}>
                    {total >= challenge.goal ? 'Goal met · ' : ''}
                    {total} / {challenge.goal}
                  </Txt>
                </Row>
                <Meter
                  value={total / challenge.goal}
                  color={team === 'North' ? t.blue : t.orange}
                />
              </Stack>
            );
          })
        : current && (
            <Stack gap={7}>
              <Txt size={13} weight={600}>
                {current.score >= challenge.goal ? 'Goal met · ' : ''}
                {scoreLabel(current.score)} of {scoreLabel(challenge.goal)}
              </Txt>
              <Meter value={current.score / challenge.goal} color={color} />
            </Stack>
          )}
      <Row style={{ justifyContent: 'space-between' }} wrap>
        <Txt size={13} color={t.muted}>
          {entries.length} joined{current && teamEvent ? ' · You added ' + current.score : ''}
        </Txt>
        {current ? (
          <Button
            label="Leave challenge"
            small
            variant="outline"
            disabled={busy}
            onPress={() =>
              run(async () => {
                await dispatch({ type: 'withdraw', data: current });
                notify('Left challenge.');
              })
            }
          />
        ) : !state.profile.compete ? (
          <Txt color={t.muted} size={13}>
            Enable ratings to join
          </Txt>
        ) : teamEvent ? (
          <Row gap={8} wrap>
            {['North', 'South'].map((team) => (
              <Button
                key={team}
                small
                label={'Join ' + team}
                onPress={() => enter(team)}
                disabled={busy}
              />
            ))}
          </Row>
        ) : (
          <Button
            label="Join challenge"
            small
            icon={Flag}
            onPress={() => enter(null)}
            disabled={busy}
          />
        )}
      </Row>
    </Card>
  );
}

export function Compete() {
  const { state, cloud } = useApp();
  const wide = useWide();
  const t = useTheme();
  const now = Date.now();
  const month = new Date(now).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
  return (
    <Stack gap={18}>
      {!cloud && (
        <Txt color={t.muted} size={13}>
          {state.sample
            ? 'Sample standings and verification badges. Changes stay on this device.'
            : 'Local standings only. A hosted account enables competition with other athletes.'}
        </Txt>
      )}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20, alignItems: 'flex-start' }}>
        <Stack gap={18} style={wide ? { flex: 1.15 } : { width: '100%' }}>
          <Rating />
          <Standings />
        </Stack>
        <Stack gap={14} style={wide ? { flex: 1 } : { width: '100%' }}>
          <Heading
            title={month + ' challenges'}
            subtitle="Joining publishes this month’s progress. Earlier sessions count too. Scores are self-reported and reset on the first day of the month (UTC)."
          />
          {challenges.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} now={now} />
          ))}
        </Stack>
      </View>
    </Stack>
  );
}
