import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions, Pressable } from 'react-native';
import { Logo, Avatar } from './Identity';
import {
  House,
  Dumbbell,
  Trophy,
  UsersRound,
  UserRound,
  Utensils,
  HeartPulse,
  Sparkles,
  Plus,
  Bell,
  ChevronRight,
  Settings2,
  Footprints,
  CalendarDays,
  ArrowUpRight,
  Sun,
  Moon,
  Check,
  type LucideIcon,
} from 'lucide-react-native';
import { brand, type Route } from './model';
import { useApp } from './context';
import { Txt, Stack, Row, Sheet, Button, Tap, IconButton, useTheme, light } from './ui';
import { Home } from './Home';
import { Train } from './training/Train';
import { Social } from './community/Social';
import { Compete } from './community/Compete';
import { Nutrition } from './Nutrition';
import { Recovery } from './Recovery';
import { Coach } from './Coach';
import { Profile } from './Profile';

const pages = {
  home: Home,
  train: Train,
  compete: Compete,
  social: Social,
  profile: Profile,
  nutrition: Nutrition,
  recovery: Recovery,
  coach: Coach,
};
const primary = ['home', 'train', 'compete', 'social', 'profile'] as const;
const tools = ['nutrition', 'recovery', 'coach'] as const;
const nav: Record<Route, [string, LucideIcon, string]> = {
  home: ['Home', House, ''],
  train: ['Train', Dumbbell, 'Build strength and track your activities.'],
  compete: ['Compete', Trophy, 'See where you stand and take on challenges.'],
  social: ['Social', UsersRound, 'Catch up with your community.'],
  profile: ['Profile', UserRound, 'Your goals, preferences and privacy.'],
  nutrition: ['Nutrition', Utensils, 'Track meals and build your recipe library.'],
  recovery: ['Recovery', HeartPulse, 'Check in with your sleep and recovery.'],
  coach: ['AI Coach', Sparkles, 'Your adaptive training plan.'],
  welcome: ['Discover', ArrowUpRight, ''],
};
function Rail({ short }: { short: boolean }) {
  const t = useTheme();
  const { route, go, state, update, cloud, onboard } = useApp();
  function link(r: Route) {
    const [title, Icon] = nav[r];
    const active = r === route;
    const color = active ? light.ink : t.dark ? '#c5cac1' : '#50544d';
    return (
      <Pressable
        key={r}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ selected: active }}
        onPress={() => go(r)}
        style={({ pressed }) => ({
          backgroundColor: active ? t.lime : pressed ? t.soft : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: short ? 'center' : 'flex-start',
          gap: 13,
          borderRadius: 13,
          height: 48,
          paddingHorizontal: short ? 0 : 16,
        })}
      >
        <Icon size={21} color={color} strokeWidth={active ? 2.3 : 1.85} />
        {!short && (
          <Txt size={15} weight={active ? 700 : 500} color={color}>
            {title}
          </Txt>
        )}
      </Pressable>
    );
  }
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{
        flexGrow: 0,
        width: short ? 78 : 224,
        backgroundColor: t.card,
        borderRightWidth: 1,
        borderColor: t.line,
      }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: short ? 12 : 16,
        paddingTop: 30,
        paddingBottom: 20,
      }}
    >
      <Tap
        label="Formbrio home"
        onPress={() => go('home')}
        style={{ alignSelf: 'center', marginBottom: 38 }}
      >
        <Logo compact={short} />
      </Tap>
      <Stack gap={5}>{primary.map(link)}</Stack>
      <Stack
        gap={5}
        style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 21, marginTop: 21 }}
      >
        {!short && (
          <Txt
            color={t.muted}
            weight={600}
            size={11}
            style={{ paddingLeft: 16, letterSpacing: 1.4, marginBottom: 5 }}
          >
            TOOLS
          </Txt>
        )}
        {tools.map(link)}
      </Stack>
      <View style={{ flex: 1, minHeight: 42 }} />
      {state.sample && !short && (
        <Tap
          label="Set up my profile"
          onPress={onboard}
          style={{ paddingHorizontal: 12, paddingVertical: 13, marginBottom: 6 }}
        >
          <Row>
            <ArrowUpRight color={t.ink} size={18} />
            <Txt weight={600} size={13}>
              Set up my profile
            </Txt>
          </Row>
        </Tap>
      )}
      <Tap
        label={t.dark ? 'Light mode' : 'Dark mode'}
        onPress={() =>
          update((s) => ({ ...s, profile: { ...s.profile, theme: t.dark ? 'light' : 'dark' } }))
        }
        style={{ padding: 12, marginBottom: 10 }}
      >
        <Row style={{ justifyContent: short ? 'center' : 'flex-start' }}>
          {t.dark ? <Sun color={t.muted} size={19} /> : <Moon color={t.muted} size={19} />}
          {!short && (
            <Txt weight={500} color={t.muted}>
              {t.dark ? 'Light mode' : 'Dark mode'}
            </Txt>
          )}
        </Row>
      </Tap>
      <Tap
        label="Profile settings"
        onPress={() => go('profile')}
        style={{
          borderTopWidth: 1,
          borderColor: t.line,
          paddingTop: 20,
          paddingHorizontal: short ? 0 : 5,
        }}
      >
        <Row style={{ justifyContent: 'center' }}>
          <Avatar />
          {!short && (
            <>
              <Stack gap={2} style={{ flex: 1 }}>
                <Txt numberOfLines={1} size={14} weight={700}>
                  {state.profile.name}
                </Txt>
                <Txt color={t.muted} size={12}>
                  {state.sample ? 'Demo profile' : cloud ? 'Cloud account' : 'On this device'}
                </Txt>
              </Stack>
              <Settings2 color={t.muted} size={18} />
            </>
          )}
        </Row>
      </Tap>
    </ScrollView>
  );
}
function Tabs() {
  const t = useTheme();
  const { route, go } = useApp();
  return (
    <Row
      gap={0}
      style={{
        paddingVertical: 8,
        borderTopWidth: 1,
        borderColor: t.line,
        backgroundColor: t.card,
      }}
    >
      {primary.map((r) => {
        const [title, Icon] = nav[r];
        const active = r === route;
        return (
          <Tap
            key={r}
            label={title}
            onPress={() => go(r)}
            style={{ flex: 1, alignItems: 'center', gap: 3 }}
          >
            <View
              style={{
                paddingVertical: 4,
                paddingHorizontal: 13,
                borderRadius: 18,
                backgroundColor: active ? t.lime : 'transparent',
              }}
            >
              <Icon color={active ? light.ink : t.muted} size={20} />
            </View>
            <Txt size={11} color={active ? t.ink : t.muted} weight={active ? 700 : 500}>
              {title}
            </Txt>
          </Tap>
        );
      })}
    </Row>
  );
}
const actions: [string, LucideIcon, Route, string][] = [
  ['Strength workout', Dumbbell, 'train', 'strength'],
  ['Run or activity', Footprints, 'train', 'activity'],
  ['Meal', Utensils, 'nutrition', 'log'],
  ['Recovery check-in', HeartPulse, 'recovery', 'log'],
];
export function Shell({
  error,
  pending,
  retry,
  reload,
}: {
  error: string;
  pending: boolean;
  retry: () => void;
  reload: () => void;
}) {
  const t = useTheme();
  const { state, route, go, community, userId, cloud } = useApp();
  const { width } = useWindowDimensions();
  const mobile = width < 840;
  const scroll = useRef<ScrollView>(null);
  const [panel, setPanel] = useState<'log' | 'alerts' | 'reload' | null>(null);
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    setPanel(null);
  }, [route]);
  const Page = pages[route === 'welcome' ? 'home' : route];
  const now = new Date();
  const time = now.getHours();
  const greeting =
    width < 350
      ? 'Hi, ' + state.profile.name.split(' ')[0]
      : 'Good ' +
        (time < 12 ? 'morning' : time < 18 ? 'afternoon' : 'evening') +
        ', ' +
        state.profile.name.trim().split(/\s+/)[0];
  const alerts = community.friendships.filter((f) => !f.accepted && f.recipient === userId);
  const inbox = community.messages
    .filter((m) => m.recipient === userId)
    .sort((a, b) => b.created_at - a.created_at);
  const count = alerts.length + inbox.length;
  const home = route === 'home';
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {!mobile && <Rail short={width < 1100} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ alignItems: 'center' }}
        >
          <Stack
            gap={mobile ? 18 : 24}
            style={{
              width: '100%',
              maxWidth: 1304,
              paddingHorizontal: width < 520 ? 16 : width >= 1300 ? 42 : 26,
              paddingTop: mobile ? 18 : 30,
              paddingBottom: 36,
            }}
          >
            <Row gap={8}>
              <Stack style={{ flex: 1 }} gap={5}>
                <Txt
                  size={width < 380 ? 20 : mobile ? 24 : 34}
                  weight={700}
                  style={{ letterSpacing: mobile ? -1 : -1.45 }}
                >
                  {home ? greeting : nav[route][0]}
                </Txt>
                {home ? (
                  <Row gap={6}>
                    <CalendarDays size={15} color={t.muted} />
                    <Txt size={mobile ? 12 : 14} color={t.muted}>
                      {now.toLocaleDateString('en-US', {
                        weekday: mobile ? 'short' : 'long',
                        month: mobile ? 'short' : 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Txt>
                  </Row>
                ) : (
                  <Txt size={mobile ? 12 : 14} color={t.muted}>
                    {nav[route][2]}
                  </Txt>
                )}
              </Stack>
              <View>
                <IconButton
                  icon={Bell}
                  label="Notifications"
                  onPress={() => {
                    setPanel('alerts');
                    setSeen(count);
                  }}
                  style={{
                    backgroundColor: t.card,
                    borderWidth: 1,
                    borderColor: t.line,
                    width: 44,
                    height: 44,
                  }}
                />
                {count > seen && (
                  <View
                    style={{
                      pointerEvents: 'none',
                      position: 'absolute',
                      right: 10,
                      top: 9,
                      height: 9,
                      width: 9,
                      borderRadius: 5,
                      backgroundColor: '#94cf35',
                      borderWidth: 1,
                      borderColor: t.card,
                    }}
                  />
                )}
              </View>
              {mobile ? (
                <IconButton
                  label="Quick log"
                  icon={Plus}
                  onPress={() => setPanel('log')}
                  style={{ backgroundColor: t.lime, width: 44, height: 44 }}
                />
              ) : (
                <Button
                  icon={Plus}
                  label="Quick log"
                  onPress={() => setPanel('log')}
                  style={{ marginLeft: 5 }}
                />
              )}
            </Row>
            {error ? (
              <Stack>
                <Txt color={t.danger}>Changes may be unsaved. {error}</Txt>
                <Row>
                  <Button label="Retry" small onPress={retry} />
                  <Button
                    label="Reload"
                    small
                    variant="outline"
                    onPress={() => setPanel('reload')}
                  />
                </Row>
              </Stack>
            ) : pending && cloud ? (
              <Txt color={t.muted}>Saving to your account…</Txt>
            ) : null}
            <Page />
            {mobile && !home && (
              <Row wrap>
                {tools.map((r) => (
                  <Button
                    key={r}
                    label={nav[r][0]}
                    icon={nav[r][1]}
                    small
                    variant="outline"
                    onPress={() => go(r)}
                  />
                ))}
              </Row>
            )}
            <Row wrap style={{ justifyContent: 'space-between', paddingTop: 4 }}>
              <Tap label="About Formbrio" onPress={() => go('welcome')}>
                <Txt size={12} color={t.muted}>
                  About {brand} ↗
                </Txt>
              </Tap>
              {state.sample && (
                <Button
                  label="Demo · Set up my profile"
                  small
                  variant="ghost"
                  onPress={() => go('profile')}
                />
              )}
            </Row>
          </Stack>
        </ScrollView>
        {mobile && <Tabs />}
      </View>
      <Sheet
        title={
          panel === 'log'
            ? 'Quick log'
            : panel === 'reload'
              ? 'Reload saved version?'
              : 'Notifications'
        }
        visible={!!panel}
        onClose={() => setPanel(null)}
      >
        {panel === 'log' ? (
          actions.map(([name, Icon, r, intent]) => (
            <Tap
              key={name}
              label={name}
              onPress={() => {
                setPanel(null);
                go(r, intent);
              }}
            >
              <Row style={{ padding: 15, borderRadius: 14, backgroundColor: t.soft }}>
                <Icon color={t.ink} size={21} />
                <Txt weight={600} style={{ flex: 1 }}>
                  {name}
                </Txt>
                <ChevronRight color={t.muted} size={17} />
              </Row>
            </Tap>
          ))
        ) : panel === 'reload' ? (
          <>
            <Txt>Any unsaved changes on this device will be lost.</Txt>
            <Button label="Discard changes and reload" variant="danger" onPress={reload} />
          </>
        ) : (
          <>
            {!count && (
              <Row>
                <Check color={t.accent} size={22} />
                <Txt>You’re all caught up.</Txt>
              </Row>
            )}
            {alerts.map((a) => (
              <Txt key={a.sender}>
                {community.people.find((p) => p.id === a.sender)?.name} sent you a friend request.
              </Txt>
            ))}
            {inbox.slice(0, 4).map((m) => (
              <Txt key={m.id}>
                New message from {community.people.find((p) => p.id === m.sender)?.name}
              </Txt>
            ))}
            <Button
              label="Open social"
              onPress={() => {
                setPanel(null);
                go('social');
              }}
            />
          </>
        )}
      </Sheet>
    </View>
  );
}
