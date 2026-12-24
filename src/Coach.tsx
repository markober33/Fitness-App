import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  ArrowRight,
  ArrowRightLeft,
  Bike,
  ChevronRight,
  Clock3,
  Dumbbell,
  Footprints,
  HeartPulse,
  Leaf,
  Play,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

import { mockCoach, planDetails, type PlanName } from './adapters';
import { useApp } from './context';
import { goals, levels, readiness, sameDay, totals, type Profile } from './model';
import { Button, Card, Chip, Heading, Row, Sheet, Stack, Tap, Txt, useTheme, useWide } from './ui';

const sessions: Record<PlanName, { icon: LucideIcon; summary: string; steps: [string, string][] }> =
  {
    'Tempo run': {
      icon: Zap,
      summary: 'Aim for a steady effort, with enough breath for short phrases.',
      steps: [
        ['8 min', 'Start slowly, walking if needed.'],
        ['16 min', 'Settle into a controlled, steady run.'],
        ['6 min', 'Ease back to a jog or walk.'],
      ],
    },
    'Upper body': {
      icon: Dumbbell,
      summary: 'Balance pushing and pulling. Change any starting weight to match your ability.',
      steps: [
        ['Warm up', 'Move your shoulders and rehearse each lift unloaded.'],
        ['6 sets', 'Three sets of bench presses and three of dumbbell rows.'],
        ['2 sets', 'Finish with controlled overhead presses.'],
      ],
    },
    'Easy ride': {
      icon: Bike,
      summary: 'Keep the pace conversational from start to finish.',
      steps: [
        ['5 min', 'Spin in a light gear on a flat stretch.'],
        ['35 min', 'Keep a relaxed cadence and steady effort.'],
        ['5 min', 'Slow down and let your breathing settle.'],
      ],
    },
    'Recovery walk': {
      icon: Footprints,
      summary: 'Keep it light. Take a full rest day if you need one.',
      steps: [
        ['5 min', 'Walk slowly on a familiar route.'],
        ['10 min', 'Choose an easy, comfortable stride.'],
        ['5 min', 'Slow down on the way back.'],
      ],
    },
  };

function Contours() {
  // A line drawing with the same scale and rounded ends as the activity icons.
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -24, right: 0, opacity: 0.32 }}>
      <Svg width={215} height={170} viewBox="0 0 215 170">
        {Array.from({ length: 25 }, (_, i) => (
          <Path
            key={i}
            d={
              'M ' +
              (42 + i * 5) +
              ' -2 C ' +
              (188 + i * 3) +
              ' 50 ' +
              (132 + i * 3) +
              ' 58 ' +
              (230 + i * 3) +
              ' ' +
              (74 + i * 5)
            }
            fill="none"
            stroke="#c0f65a"
            strokeWidth={1.25}
            strokeLinecap="round"
          />
        ))}
      </Svg>
    </View>
  );
}

function SessionPreview({ name, close }: { name: PlanName; close: () => void }) {
  const t = useTheme();
  const { go } = useApp();
  const details = planDetails[name];
  return (
    <Sheet visible onClose={close} title={name}>
      <Txt weight={600}>
        {details.duration} min · {details.detail} · {details.effort}
      </Txt>
      <Txt color={t.muted}>{sessions[name].summary}</Txt>
      {sessions[name].steps.map(([step, action]) => (
        <Row
          key={step + action}
          style={{
            alignItems: 'flex-start',
            paddingTop: 14,
            borderTopWidth: 1,
            borderTopColor: t.line,
          }}
        >
          <Txt weight={700} size={13} style={{ width: 72 }}>
            {step}
          </Txt>
          <Txt style={{ flex: 1 }}>{action}</Txt>
        </Row>
      ))}
      <Button
        label="Start session"
        icon={Play}
        onPress={() => {
          close();
          go('train', details.intent);
        }}
      />
    </Sheet>
  );
}

function Preferences({ close }: { close: () => void }) {
  const { state, update, notify } = useApp();
  const [goal, setGoal] = useState<Profile['goal']>(state.profile.goal);
  const [level, setLevel] = useState<Profile['level']>(state.profile.level);
  const [target, setTarget] = useState(state.profile.target);
  const t = useTheme();
  return (
    <Sheet visible title="Adjust your plan" onClose={close}>
      <Txt color={t.muted}>These preferences also update your profile and weekly goal.</Txt>
      <Txt weight={600}>Main goal</Txt>
      <Row wrap gap={8}>
        {goals.map((g) => (
          <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />
        ))}
      </Row>
      <Txt weight={600}>Experience</Txt>
      <Row wrap gap={8}>
        {levels.map((l) => (
          <Chip key={l} label={l} selected={level === l} onPress={() => setLevel(l)} />
        ))}
      </Row>
      <Txt weight={600}>Training days per week</Txt>
      <Row wrap gap={6}>
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <Chip key={n} label={String(n)} selected={target === n} onPress={() => setTarget(n)} />
        ))}
      </Row>
      <Button
        label="Update plan"
        onPress={() => {
          update((s) => ({ ...s, profile: { ...s.profile, goal, level, target } }));
          close();
          notify('Updated your plan and profile.');
        }}
      />
    </Sheet>
  );
}

function Signals({ now, minutes }: { now: number; minutes: number }) {
  const { state, go } = useApp();
  const t = useTheme();
  const score = readiness(state, now);
  const today = state.readings.find((r) => sameDay(r.time, now));
  const count = state.meals.filter((m) => sameDay(m.time, now)).length;
  const nutrition = totals(state.meals, now);
  const signals = [
    {
      title: 'Training',
      icon: Dumbbell,
      value: minutes ? minutes + ' min over the last 7 days' : 'No recent sessions',
      action: () => go('train'),
    },
    {
      title: 'Recovery',
      icon: HeartPulse,
      value: today
        ? today.sleep + ' h sleep · ' + score + '/100 recovery'
        : 'Log a reading to refine your plan',
      action: () => go('recovery', today ? undefined : 'log'),
    },
    {
      title: 'Nutrition',
      icon: Utensils,
      value: count
        ? nutrition.kcal + ' kcal · ' + nutrition.protein + ' g protein today'
        : 'Log a meal to track today’s intake',
      action: () => go('nutrition'),
    },
  ];
  return (
    <Card>
      <Heading title="Your training context" />
      {signals.map(({ title, value, icon: Icon, action }) => (
        <Tap label={'Open ' + title} key={title} onPress={action}>
          <Row style={{ minHeight: 48 }}>
            <View style={{ borderRadius: 14, backgroundColor: t.soft, padding: 10 }}>
              <Icon size={19} color={t.ink} />
            </View>
            <Stack style={{ flex: 1 }} gap={2}>
              <Txt weight={600}>{title}</Txt>
              <Txt size={13} color={t.muted}>
                {value}
              </Txt>
            </Stack>
            <ChevronRight color={t.muted} size={17} />
          </Row>
        </Tap>
      ))}
      <Txt size={13} color={t.muted}>
        Your suggestions use your profile, recent training and recovery. Food totals are shown for
        reference.
      </Txt>
    </Card>
  );
}

export function Coach() {
  const t = useTheme();
  const wide = useWide();
  const { state, go } = useApp();
  const [preview, setPreview] = useState<PlanName | null>(null);
  const [alternatives, setAlternatives] = useState(false);
  const [settings, setSettings] = useState(false);
  const now = Date.now();
  const { days, order, reason, minutes } = mockCoach.program(state, now);
  const next = order[0];
  const details = planDetails[next];
  const total = days.reduce((sum, day) => sum + (day.name ? planDetails[day.name].duration : 0), 0);

  return (
    <>
      <Stack gap={20} style={{ flexDirection: wide ? 'row' : 'column' }}>
        <Stack gap={20} style={wide ? { flex: 1 } : undefined}>
          <Card
            gap={20}
            style={{ backgroundColor: '#191e17', borderColor: '#273123', overflow: 'hidden' }}
          >
            <Contours />
            <Row gap={7}>
              <Sparkles color={t.lime} size={17} />
              <Txt color={t.lime} weight={700} size={12} style={{ letterSpacing: 1 }}>
                COACH · SIMULATION
              </Txt>
            </Row>
            <Stack gap={6}>
              <Txt size={13} color="#cbd2c7" weight={500}>
                Suggested for today
              </Txt>
              <Txt size={34} weight={700} color="#fff">
                {next}
              </Txt>
              <Row gap={6}>
                <Clock3 size={15} color="#cbd2c7" />
                <Txt color="#e0e5dc" size={14}>
                  {details.duration} min · {details.detail} · {details.effort}
                </Txt>
              </Row>
            </Stack>
            <Txt size={15} color="#e0e5dc">
              {reason}
            </Txt>
            <Row wrap gap={8}>
              <Button
                variant="lime"
                label="Start session"
                icon={Play}
                onPress={() => go('train', details.intent)}
              />
              <Tap
                label="See alternatives"
                onPress={() => setAlternatives(true)}
                style={{ paddingHorizontal: 8, paddingVertical: 12 }}
              >
                <Row gap={6}>
                  <ArrowRightLeft size={16} color="#fff" />
                  <Txt weight={600} color="#fff" size={13}>
                    Other options
                  </Txt>
                </Row>
              </Tap>
            </Row>
          </Card>
          {wide && <Signals now={now} minutes={minutes} />}
        </Stack>
        <Card gap={18} style={wide ? { flex: 1.1 } : undefined}>
          <Row wrap style={{ justifyContent: 'space-between' }}>
            <Heading title="Next 7 days" />
            <Button
              small
              variant="soft"
              icon={SlidersHorizontal}
              label="Adjust plan"
              onPress={() => setSettings(true)}
            />
          </Row>
          <Stack gap={3}>
            <Txt weight={600} size={15}>
              {state.profile.goal} · {state.profile.level}
            </Txt>
            <Txt color={t.muted} size={13}>
              {state.profile.target} {state.profile.target === 1 ? 'session' : 'sessions'} · {total}{' '}
              min planned
            </Txt>
          </Stack>
          <Stack gap={0}>
            {days.map(({ time, name }, i) => {
              const date = new Date(time);
              const Icon = name ? sessions[name].icon : Leaf;
              const caption = name
                ? planDetails[name].duration + ' min · ' + planDetails[name].detail
                : 'No session planned';
              const row = (
                <Row gap={10} style={{ minHeight: 76 }}>
                  <Stack gap={0} style={{ width: 42, alignItems: 'center' }}>
                    <Txt size={12} color={i === 0 ? t.accent : t.muted} weight={600}>
                      {i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' })}
                    </Txt>
                    <Txt weight={700} size={17}>
                      {date.getDate()}
                    </Txt>
                  </Stack>
                  <View
                    style={{
                      alignItems: 'center',
                      justifyContent: 'center',
                      alignSelf: 'stretch',
                      width: 38,
                    }}
                  >
                    <View
                      style={{
                        position: 'absolute',
                        width: 2,
                        top: i === 0 ? '50%' : 0,
                        bottom: i === 6 ? '50%' : 0,
                        backgroundColor: t.line,
                      }}
                    />
                    <View
                      style={{
                        backgroundColor: i === 0 ? t.lime : name ? t.soft : t.card,
                        padding: 9,
                        borderRadius: 22,
                      }}
                    >
                      <Icon size={18} color={i === 0 ? '#161913' : name ? t.ink : t.muted} />
                    </View>
                  </View>
                  <Stack style={{ flex: 1 }} gap={2}>
                    <Txt color={name ? t.ink : t.muted} size={15} weight={600}>
                      {name ?? 'Rest day'}
                    </Txt>
                    <Txt size={13} color={t.muted}>
                      {caption}
                    </Txt>
                  </Stack>
                  {name && <ArrowRight size={17} color={t.muted} />}
                </Row>
              );
              return name ? (
                <Tap
                  key={date.toDateString()}
                  label={
                    'Preview ' +
                    name +
                    ' on ' +
                    date.toLocaleDateString('en-US', { weekday: 'long' })
                  }
                  onPress={() => setPreview(name)}
                >
                  {row}
                </Tap>
              ) : (
                <View key={date.toDateString()}>{row}</View>
              );
            })}
          </Stack>
          <Txt color={t.muted} size={13}>
            This rolling plan updates as you log sessions and recovery. Adjust the effort to how you
            feel.
          </Txt>
        </Card>
        {!wide && <Signals now={now} minutes={minutes} />}
      </Stack>
      <Sheet
        visible={alternatives}
        title="Other options for today"
        onClose={() => setAlternatives(false)}
      >
        {order.slice(1).map((name) => (
          <Tap
            key={name}
            label={'Preview ' + name}
            onPress={() => {
              setAlternatives(false);
              setPreview(name);
            }}
          >
            <Card gap={8} style={{ backgroundColor: t.bg }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt weight={700} size={16}>
                  {name}
                </Txt>
                <Txt color={t.muted} size={13}>
                  {planDetails[name].duration} min
                </Txt>
              </Row>
              <Txt color={t.muted}>{sessions[name].summary}</Txt>
            </Card>
          </Tap>
        ))}
      </Sheet>
      {preview && <SessionPreview name={preview} close={() => setPreview(null)} />}
      {settings && <Preferences close={() => setSettings(false)} />}
    </>
  );
}
