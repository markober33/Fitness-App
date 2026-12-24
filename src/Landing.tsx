import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  ArrowUpRight,
  Bike,
  Dumbbell,
  Footprints,
  HeartPulse,
  Minus,
  Plus,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';

import { planDetails, type PlanName } from './adapters';
import { useApp } from './context';
import { art } from './Home';
import { Logo } from './Identity';
import { brand } from './model';
import { Button, Card, Row, Stack, Tap, Txt, light, useTheme, useWide } from './ui';

const sessions: [PlanName, string, LucideIcon][] = [
  ['Tempo run', 'Run', Footprints],
  ['Upper body', 'Lift', Dumbbell],
  ['Easy ride', 'Ride', Bike],
];
const features: [LucideIcon, string, string][] = [
  [
    Dumbbell,
    'Train across sports',
    'Track a run with GPS, log your working sets and see both count toward one weekly goal.',
  ],
  [
    HeartPulse,
    'Plan around recovery',
    'Log a meal, check your sleep and see when an easy walk might fit better than intervals.',
  ],
  [
    Trophy,
    'Bring a training partner',
    'Turn a friend’s workout into your next routine. Join a monthly challenge together or race the leaderboard.',
  ],
];
const comparisons = [
  [
    'A running app plus a lifting log',
    'See distance, training time and lifting volume in one four-week view.',
  ],
  [
    'A screenshot in a group chat',
    'Save a shared routine with every set intact and adjust the weights as you go.',
  ],
  [
    'A separate food diary',
    'Save a recipe from the feed and log the portion you ate, including its calories and macros.',
  ],
];
const questions = [
  [
    'Can I start without a gym or a wearable?',
    'Yes. Log a walk, build a bodyweight routine or enter sleep manually. You can record time and distance without turning on GPS.',
  ],
  [
    'What can other people see?',
    'Your health readings stay private. Location fixes are used to total distance and discarded. You choose what to post, who can see it and whether to join rankings or share a region.',
  ],
  [
    'What happens when I try the demo?',
    'Explore a sample athlete and a local community on this device. Starting your own profile clears sample progress, including any edits, so you can build your own history.',
  ],
  [
    'Does this preview connect to my watch?',
    'The available wearable connections use simulated readings. Coaching and food-photo suggestions also use examples and local rules. Review suggestions before logging anything.',
  ],
  [
    'Do I need a subscription?',
    'No. Training, meal logging and challenges are free. Premium is a proposal. There is no checkout or automatic renewal.',
  ],
];

function Hero({ begin, label }: { begin: () => void; label: string }) {
  const { width } = useWindowDimensions();
  const { state, go } = useApp();
  const t = useTheme();
  const compact = width < 740;
  const [plan, setPlan] = useState<PlanName>('Tempo run');
  const detail = planDetails[plan];
  const titleSize = Math.min(90, Math.round(width * (compact ? 0.112 : 0.064)), compact ? 61 : 90);
  const inset = compact ? 20 : Math.min(72, Math.round(width * 0.049));
  // Anchor the athlete to the right as the panoramic art crops on tablets.
  const crop = compact ? 48 : Math.max(0, 117 - width / 10);
  const black = '#0d100d';
  return (
    <View style={{ backgroundColor: black, borderRadius: compact ? 22 : 30, overflow: 'hidden' }}>
      <View
        style={
          compact
            ? { height: Math.min(320, width * 0.61), marginBottom: -45, overflow: 'hidden' }
            : StyleSheet.absoluteFill
        }
      >
        <Image
          source={art[plan]}
          style={{ height: '100%', width: `${100 + crop}%`, left: `${-crop}%` }}
          resizeMode="cover"
        />
        {compact ? (
          <LinearGradient
            colors={['transparent', black]}
            style={[StyleSheet.absoluteFill, { top: '50%' }]}
          />
        ) : (
          <>
            <LinearGradient
              colors={['#090b08ce', '#090b0870', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 0.8, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={['transparent', black]}
              style={[StyleSheet.absoluteFill, { top: '62%' }]}
            />
          </>
        )}
      </View>
      <Stack
        gap={compact ? 16 : 24}
        style={{
          paddingHorizontal: inset,
          paddingTop: compact ? 0 : inset,
          paddingBottom: compact ? 26 : 58,
        }}
      >
        <Txt color={t.lime} weight={700} size={11} style={{ letterSpacing: 1.7 }}>
          HYBRID TRAINING
        </Txt>
        <Txt
          accessibilityRole="header"
          weight={800}
          size={titleSize}
          color="#fff"
          style={{ lineHeight: Math.ceil(titleSize * 1.03), letterSpacing: -titleSize * 0.06 }}
        >
          Run today.{'\n'}Lift tomorrow.
        </Txt>
        <Txt
          size={compact ? 15 : 18}
          color="#e7ebe3"
          style={{
            maxWidth: compact ? '100%' : 460,
            width: compact ? '100%' : '56%',
            lineHeight: compact ? 22 : 27,
          }}
        >
          Keep your runs, lifts, meals and recovery in one place. Pick a session that fits today and
          share the ones worth repeating.
        </Txt>
        <Row wrap gap={compact ? 10 : 24}>
          <Button label={label} icon={ArrowRight} variant="lime" onPress={begin} />
          {state.sample && (
            <Tap label="Explore demo" onPress={() => go('home')} style={{ paddingVertical: 13 }}>
              <Row gap={5}>
                <Txt color="#fff" weight={600}>
                  Explore demo
                </Txt>
                <ArrowUpRight size={17} color={t.lime} />
              </Row>
            </Tap>
          )}
        </Row>
      </Stack>
      <Stack
        gap={16}
        style={{
          borderTopWidth: 1,
          borderColor: '#ffffff45',
          marginHorizontal: inset,
          paddingVertical: compact ? 20 : 26,
          flexDirection: compact ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: compact ? 'stretch' : 'center',
        }}
      >
        <Row gap={6} wrap>
          {sessions.map(([name, action, Icon]) => {
            const selected = plan === name;
            const color = selected ? light.ink : '#fff';
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Preview ' + action.toLowerCase()}
                accessibilityState={{ selected }}
                key={name}
                onPress={() => setPlan(name)}
                style={({ pressed }) => ({
                  borderRadius: 30,
                  backgroundColor: selected ? '#fff' : '#ffffff18',
                  opacity: pressed ? 0.7 : 1,
                  paddingVertical: 12,
                  paddingHorizontal: compact ? 10 : 16,
                })}
              >
                <Row gap={5}>
                  <Icon size={16} color={color} />
                  <Txt color={color} size={13} weight={600}>
                    {action}
                  </Txt>
                </Row>
              </Pressable>
            );
          })}
        </Row>
        <Tap label={'Open ' + plan + ' log'} onPress={() => go('train', detail.intent)}>
          <Row gap={15} style={{ justifyContent: 'space-between' }}>
            <Stack
              gap={3}
              style={{ alignItems: compact ? 'flex-start' : 'flex-end', flexShrink: 1 }}
            >
              <Txt size={18} weight={700} color="#fff">
                {plan}
              </Txt>
              <Txt size={13} color="#d1d6cd">
                {detail.detail} · {detail.duration} min · {detail.effort}
              </Txt>
            </Stack>
            <View style={{ backgroundColor: t.lime, padding: 11, borderRadius: 30 }}>
              <ArrowUpRight size={20} color={light.ink} />
            </View>
          </Row>
        </Tap>
      </Stack>
    </View>
  );
}

function FAQ() {
  const t = useTheme();
  const [expanded, setExpanded] = useState<number | null>(null);
  return (
    <Stack gap={0}>
      {questions.map(([question, answer], i) => {
        const active = expanded === i;
        const Sign = active ? Minus : Plus;
        return (
          <View key={question} style={{ borderTopWidth: 1, borderColor: t.line }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={question}
              accessibilityState={{ expanded: active }}
              onPress={() => setExpanded(active ? null : i)}
              style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1, paddingVertical: 21 })}
            >
              <Row gap={14}>
                <Txt size={17} weight={600} style={{ flex: 1 }}>
                  {question}
                </Txt>
                <Sign size={21} color={t.ink} />
              </Row>
            </Pressable>
            {active && (
              <Txt
                size={16}
                color={t.muted}
                style={{ paddingBottom: 22, maxWidth: 720, lineHeight: 24 }}
              >
                {answer}
              </Txt>
            )}
          </View>
        );
      })}
    </Stack>
  );
}

export function Landing() {
  const { state, go, onboard } = useApp();
  const t = useTheme();
  const wide = useWide();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  const positions = useRef({ Compare: 0, Pricing: 0, FAQ: 0 });
  const begin = state.sample ? onboard : () => go('home');
  const label = state.sample ? 'Start free' : 'Open dashboard';
  const title = wide ? 36 : 28;
  const gutter = wide ? 36 : 16;
  const gap = wide ? 64 : 40;

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ alignItems: 'center', paddingBottom: 32 }}>
      <Stack gap={0} style={{ width: '100%', maxWidth: 1392, paddingHorizontal: gutter }}>
        <Row style={{ paddingVertical: wide ? 24 : 16, justifyContent: 'space-between' }}>
          <Tap label={'Open ' + brand} onPress={() => go('home')}>
            <Logo compact={width < 355} />
          </Tap>
          {wide && (
            <Row gap={32}>
              {(['Compare', 'Pricing', 'FAQ'] as const).map((section) => (
                <Tap
                  key={section}
                  label={section}
                  onPress={() =>
                    scroll.current?.scrollTo({
                      y: Math.max(0, positions.current[section] - 28),
                      animated: true,
                    })
                  }
                  style={{ paddingVertical: 12 }}
                >
                  <Txt weight={600}>{section}</Txt>
                </Tap>
              ))}
            </Row>
          )}
          <Button
            small={!wide}
            label={state.sample ? 'Explore demo' : 'Open dashboard'}
            onPress={() => go('home')}
          />
        </Row>
        <Hero begin={begin} label={label} />
        <Stack
          gap={wide ? 36 : 24}
          style={{
            marginVertical: gap,
            flexDirection: wide ? 'row' : 'column',
            paddingHorizontal: wide ? 12 : 4,
          }}
        >
          {features.map(([Icon, heading, text]) => (
            <Stack key={heading} gap={10} style={{ flex: wide ? 1 : undefined }}>
              <View
                style={{
                  backgroundColor: t.lime,
                  alignSelf: 'flex-start',
                  padding: 10,
                  borderRadius: 13,
                }}
              >
                <Icon color={light.ink} size={23} />
              </View>
              <Txt size={22} weight={700}>
                {heading}
              </Txt>
              <Txt size={15} color={t.muted} style={{ lineHeight: 23 }}>
                {text}
              </Txt>
            </Stack>
          ))}
        </Stack>
        <View
          onLayout={(e) => {
            positions.current.Compare = e.nativeEvent.layout.y;
          }}
        >
          <Card gap={20} style={{ padding: wide ? 40 : 20 }}>
            <Txt size={title} weight={700}>
              Skip the retyping.
            </Txt>
            {comparisons.map(([alternative, difference]) => (
              <Stack
                key={alternative}
                gap={wide ? 20 : 8}
                style={{
                  borderTopWidth: 1,
                  borderColor: t.line,
                  paddingTop: 20,
                  flexDirection: wide ? 'row' : 'column',
                }}
              >
                <Txt color={t.muted} size={16} style={{ flex: wide ? 0.8 : undefined }}>
                  {alternative}
                </Txt>
                <Row style={{ flex: wide ? 1.4 : undefined, alignItems: 'flex-start' }}>
                  <ArrowRight size={20} color={t.accent} />
                  <Txt weight={600} size={16} style={{ flex: 1 }}>
                    {difference}
                  </Txt>
                </Row>
              </Stack>
            ))}
          </Card>
        </View>
        <View
          style={{ marginVertical: gap }}
          onLayout={(e) => {
            positions.current.Pricing = e.nativeEvent.layout.y;
          }}
        >
          <Stack gap={20}>
            <Txt weight={700} size={title}>
              Start with the essentials.
            </Txt>
            <Stack gap={16} style={{ flexDirection: wide ? 'row' : 'column' }}>
              <Card
                style={{ flex: wide ? 1 : undefined, borderColor: t.lime, backgroundColor: t.lime }}
              >
                <Txt weight={700} color={light.ink} size={14}>
                  {brand} Free
                </Txt>
                <Txt size={34} weight={800} color={light.ink}>
                  $0
                </Txt>
                <Txt size={16} color={light.ink}>
                  Log workouts and meals, track recovery, save shared routines and join challenges.
                </Txt>
                <Button
                  label={label}
                  onPress={begin}
                  icon={ArrowRight}
                  style={{ alignSelf: 'flex-start' }}
                />
              </Card>
              <Card style={{ flex: wide ? 1 : undefined }}>
                <Txt weight={700} size={14}>
                  Premium · Planned
                </Txt>
                <Txt size={30} weight={700}>
                  $9.99 / month
                </Txt>
                <Txt size={16}>
                  Or $79.99 / year. Proposed features include deeper analytics, expanded food
                  recognition and personalized coaching.
                </Txt>
                <Txt color={t.muted}>Pricing may change. No payment is collected.</Txt>
              </Card>
            </Stack>
          </Stack>
        </View>
        <View
          onLayout={(e) => {
            positions.current.FAQ = e.nativeEvent.layout.y;
          }}
        >
          <Stack gap={22} style={{ flexDirection: wide ? 'row' : 'column' }}>
            <Txt size={title} weight={700} style={{ flex: wide ? 0.85 : undefined }}>
              Before you start
            </Txt>
            <View style={{ flex: wide ? 1.55 : undefined }}>
              <FAQ />
            </View>
          </Stack>
        </View>
        <Row
          wrap
          style={{
            justifyContent: 'space-between',
            marginTop: gap,
            paddingTop: 24,
            borderTopWidth: 1,
            borderColor: t.line,
          }}
        >
          <Logo />
          <Button label={label} variant="lime" icon={ArrowRight} onPress={begin} />
        </Row>
      </Stack>
    </ScrollView>
  );
}
