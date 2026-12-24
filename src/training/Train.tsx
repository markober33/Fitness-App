import {
  ArrowUpRight,
  Bike,
  ChevronRight,
  CirclePlus,
  Dumbbell,
  Footprints,
  MapPinned,
  Pencil,
  Play,
  Route,
  Share2,
  Timer,
  Trophy,
  Waves,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ImageBackground, View, useWindowDimensions } from 'react-native';

import { useApp } from '../context';
import { offsetDay, uid } from '../model';
import {
  Button,
  Card,
  Chip,
  Heading,
  IconButton,
  Row,
  Sheet,
  Stack,
  Tap,
  Txt,
  useTheme,
  useWide,
} from '../ui';
import { ActivityEditor } from './ActivityEditor';
import { StrengthEditor } from './StrengthEditor';
import {
  clock,
  pace,
  records,
  saveRoutine,
  sessions,
  upperBody,
  type Routine,
  type Session,
  type Workout,
} from './model';

type Panel =
  | { type: 'strength' | 'routine'; template?: Routine }
  | { type: 'activity'; intent?: string }
  | { type: 'session'; session: Session }
  | { type: 'template'; template: Routine };
type Section = 'Overview' | 'History' | 'Records';
type Open = (panel: Panel) => void;

function shortDate(time: number) {
  return new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
const icons: Record<string, LucideIcon> = {
  Strength: Dumbbell,
  Cycling: Bike,
  Swimming: Waves,
  Running: Route,
  Walking: Footprints,
};

function Start({ activity, open }: { activity?: boolean; open: Open }) {
  const wide = useWide();
  const { width } = useWindowDimensions();
  const t = useTheme();
  const label = activity ? 'Log activity' : 'Log strength';
  const Icon = activity ? MapPinned : Dumbbell;
  return (
    <Tap
      label={label}
      onPress={() => open({ type: activity ? 'activity' : 'strength' })}
      style={{
        flex: width >= 660 ? 1 : undefined,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#101210',
      }}
    >
      <ImageBackground
        source={activity ? require('../../assets/ride.png') : require('../../assets/lift.png')}
        imageStyle={{ width: '100%', height: '100%' }}
        style={{
          width: '100%',
          aspectRatio: 2.75,
          minHeight: wide ? 158 : 124,
          justifyContent: 'space-between',
          padding: wide ? 24 : 18,
        }}
      >
        <Icon color={t.lime} size={23} />
        <Stack gap={3}>
          <Row gap={7}>
            <Txt size={wide ? 27 : 22} color="#fff" weight={700}>
              {label}
            </Txt>
            <ArrowUpRight color={t.lime} size={21} />
          </Row>
          <Txt size={13} color="#e4e6e0">
            {activity ? 'GPS or manual entry' : 'Sets, reps and load'}
          </Txt>
        </Stack>
      </ImageBackground>
    </Tap>
  );
}

function RoutineList({ open }: { open: Open }) {
  const { state } = useApp();
  const t = useTheme();
  const wide = useWide();
  return (
    <Card gap={0}>
      <Row style={{ justifyContent: 'space-between', paddingBottom: 14 }} wrap>
        <Heading title="My routines" />
        <Button
          small
          icon={CirclePlus}
          label="New routine"
          variant="soft"
          onPress={() => open({ type: 'routine' })}
        />
      </Row>
      {!state.training.routines.length && (
        <Txt color={t.muted}>
          Save a favorite workout here to reuse its exercises, reps and weights.
        </Txt>
      )}
      {state.training.routines.map((template) => (
        <Row
          key={template.id}
          gap={8}
          style={{ paddingVertical: 14, borderTopWidth: 1, borderColor: t.line }}
        >
          <Tap
            label={'View ' + template.name}
            style={{ flex: 1 }}
            onPress={() => open({ type: 'template', template })}
          >
            <Stack gap={3}>
              <Row gap={4}>
                <Txt weight={700} size={16} style={{ flexShrink: 1 }}>
                  {template.name}
                </Txt>
                <ChevronRight size={16} color={t.muted} />
              </Row>
              <Txt color={t.muted} size={13}>
                {template.sets.length} {template.sets.length === 1 ? 'set' : 'sets'} ·{' '}
                {Array.from(new Set(template.sets.map((s) => s.exercise))).join(', ')}
              </Txt>
            </Stack>
          </Tap>
          {wide && (
            <IconButton
              label={'Edit ' + template.name}
              icon={Pencil}
              onPress={() => open({ type: 'routine', template })}
            />
          )}
          <Button
            label="Start"
            icon={Play}
            variant="lime"
            small
            onPress={() => open({ type: 'strength', template })}
          />
        </Row>
      ))}
    </Card>
  );
}

function History({ open, preview, more }: { open: Open; preview?: boolean; more?: () => void }) {
  const { state } = useApp();
  const t = useTheme();
  const [kind, setKind] = useState('All');
  const [limit, setLimit] = useState(12);
  const all = sessions(state.training);
  const choices = ['All', ...new Set(all.map((s) => s.kind))];
  const filtered =
    kind === 'All' || !choices.includes(kind) ? all : all.filter((s) => s.kind === kind);
  return (
    <Card gap={0}>
      <Row wrap style={{ justifyContent: 'space-between', paddingBottom: 14 }}>
        <Heading title={preview ? 'Recent sessions' : 'Training history'} />
        {more && <Button label="View all" small variant="ghost" onPress={more} />}
      </Row>
      {!preview && choices.length > 1 && (
        <Row wrap gap={6} style={{ paddingBottom: 14 }}>
          {choices.map((c) => (
            <Chip
              key={c}
              label={c}
              selected={kind === c || (!choices.includes(kind) && c === 'All')}
              onPress={() => {
                setKind(c);
                setLimit(12);
              }}
            />
          ))}
        </Row>
      )}
      {!all.length && (
        <Txt color={t.muted}>Your first logged workout or activity will appear here.</Txt>
      )}
      {filtered.slice(0, preview ? 4 : limit).map((session) => {
        const Icon = icons[session.kind] ?? Timer;
        return (
          <Tap
            key={session.id}
            label={'Open ' + session.name}
            onPress={() => open({ type: 'session', session })}
            style={{ borderTopWidth: 1, borderColor: t.line, paddingVertical: 14 }}
          >
            <Row>
              <View style={{ padding: 10, backgroundColor: t.soft, borderRadius: 14 }}>
                <Icon size={18} color={t.ink} />
              </View>
              <Stack style={{ flex: 1 }} gap={2}>
                <Txt size={15} weight={700}>
                  {session.name}
                </Txt>
                <Txt size={13} color={t.muted}>
                  {shortDate(session.time)} · {clock(session.minutes * 60)}
                </Txt>
              </Stack>
              <Txt weight={600} size={13} style={{ maxWidth: '38%' }}>
                {session.km
                  ? session.km + ' km'
                  : session.kg
                    ? session.kg.toLocaleString() + ' kg'
                    : session.kind}
              </Txt>
              <ChevronRight size={16} color={t.muted} />
            </Row>
          </Tap>
        );
      })}
      {!preview && filtered.length > limit && (
        <Button label="Show more" variant="soft" onPress={() => setLimit(limit + 12)} />
      )}
    </Card>
  );
}

function Analytics() {
  const { state } = useApp();
  const t = useTheme();
  const wide = useWide();
  const best = records(state.training.workouts);
  const all = sessions(state.training);
  const today = new Date().setHours(0, 0, 0, 0);
  const intervals = Array.from({ length: 4 }, (_, i) => {
    const from = offsetDay(today, i * 7 - 27);
    const to = offsetDay(from, 7);
    const week = all.filter((s) => s.time >= from && s.time < to);
    return {
      from,
      to: to - 1,
      minutes: Math.round(week.reduce((n, s) => n + s.minutes, 0)),
      volume: Math.round(week.reduce((n, s) => n + s.kg, 0)),
      distance: Math.round(week.reduce((n, s) => n + s.km, 0) * 10) / 10,
    };
  });
  const [metric, setMetric] = useState<'minutes' | 'volume' | 'distance'>('minutes');
  const max = Math.max(1, ...intervals.map((i) => i[metric]));
  return (
    <Stack
      gap={18}
      style={{
        flexDirection: wide ? 'row' : 'column',
        alignItems: wide ? 'flex-start' : 'stretch',
      }}
    >
      <Card style={{ flex: wide ? 1 : undefined }}>
        <Heading title="Four-week trend" subtitle="Weekly totals ending today" />
        <Row gap={6} wrap>
          {(['minutes', 'volume', 'distance'] as const).map((key) => (
            <Chip
              key={key}
              label={{ minutes: 'Minutes', volume: 'Volume', distance: 'Distance' }[key]}
              onPress={() => setMetric(key)}
              selected={metric === key}
            />
          ))}
        </Row>
        {intervals.map((i, index) => (
          <Stack key={i.from} gap={7}>
            <Row style={{ justifyContent: 'space-between' }} wrap>
              <Txt size={13} color={t.muted}>
                {shortDate(i.from)} – {shortDate(i.to)}
              </Txt>
              <Txt weight={700}>
                {i[metric].toLocaleString()}{' '}
                {{ minutes: 'min', volume: 'kg', distance: 'km' }[metric]}
              </Txt>
            </Row>
            <View style={{ backgroundColor: t.soft, borderRadius: 8, height: 12 }}>
              <View
                style={{
                  backgroundColor: index === 3 ? t.lime : t.muted,
                  width: ((100 * i[metric]) / max + '%') as `${number}%`,
                  height: 12,
                  borderRadius: 8,
                }}
              />
            </View>
          </Stack>
        ))}
        <Txt size={13} color={t.muted}>
          Volume adds up reps × weight across all sets. Distance combines every sport.
        </Txt>
      </Card>
      <Card style={{ flex: wide ? 1 : undefined }}>
        <Heading
          title="Personal records"
          subtitle="Your heaviest set for each exercise. More reps break a tie."
        />
        {!best.length && (
          <Txt color={t.muted}>Log a strength workout to see your first record.</Txt>
        )}
        {best.map((r) => (
          <Row key={r.exercise} style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 12 }}>
            <Trophy color={t.accent} size={20} />
            <Stack style={{ flex: 1 }} gap={2}>
              <Txt weight={600}>{r.exercise}</Txt>
              <Txt size={13} color={t.muted}>
                {shortDate(r.time)}
              </Txt>
            </Stack>
            <Txt weight={700} style={{ maxWidth: '42%' }}>
              {r.kg ? r.kg + ' kg × ' + r.reps : r.reps + ' reps'}
            </Txt>
          </Row>
        ))}
      </Card>
    </Stack>
  );
}

function Detail({
  panel,
  open,
  close,
}: {
  panel: Extract<Panel, { type: 'template' | 'session' }>;
  open: Open;
  close: () => void;
}) {
  const t = useTheme();
  const { state, update, notify, go } = useApp();
  const [confirm, setConfirm] = useState(false);
  const session = panel.type === 'session' ? panel.session : null;
  const item = panel.type === 'template' ? panel.template : panel.session;
  const lift = state.training.workouts.find((w) => w.id === item.id);
  const template = panel.type === 'template' ? panel.template : lift;
  const activity = state.training.activities.find((a) => a.id === item.id);
  const type = panel.type === 'template' ? 'routine' : lift ? 'workout' : 'activity';
  function remove() {
    update((s) => ({
      ...s,
      training: {
        ...s.training,
        routines:
          type === 'routine'
            ? s.training.routines.filter((r) => r.id !== item.id)
            : s.training.routines,
        workouts:
          type === 'workout'
            ? s.training.workouts.filter((w) => w.id !== item.id)
            : s.training.workouts,
        activities:
          type === 'activity'
            ? s.training.activities.filter((a) => a.id !== item.id)
            : s.training.activities,
      },
    }));
    close();
    notify(type === 'routine' ? 'Routine deleted' : 'Session deleted');
  }
  function copy(workout: Workout) {
    const routine = { ...workout, id: 'routine-' + uid() };
    update((s) => ({ ...s, training: saveRoutine(s.training, routine) }));
    close();
    notify('Saved to my routines');
  }
  return (
    <Sheet visible title={item.name} onClose={close}>
      {confirm ? (
        <>
          <Txt weight={700} size={17}>
            Delete this {type}?
          </Txt>
          <Txt color={t.muted}>
            This removes the entry from your personal log. Previously shared copies stay in the
            feed.
          </Txt>
          <Button label="Keep it" variant="soft" onPress={() => setConfirm(false)} />
          <Button label="Confirm delete" variant="danger" onPress={remove} />
        </>
      ) : (
        <>
          {session && (
            <Txt color={t.muted}>
              {new Date(session.time).toLocaleDateString()} · {session.kind} ·{' '}
              {clock(session.minutes * 60)}
            </Txt>
          )}
          {activity && (
            <>
              <Txt size={25} weight={700}>
                {activity.km} km
              </Txt>
              {!!activity.km && <Txt weight={600}>Average · {pace(activity)}</Txt>}
              <Txt color={t.muted}>
                {activity.source === 'gps' ? 'GPS distance · No location saved' : 'Manual entry'}
              </Txt>
            </>
          )}
          {template && (
            <>
              <Txt size={18} weight={700}>
                {template.sets.length} {template.sets.length === 1 ? 'set' : 'sets'}
                {session ? ' · ' + session.kg.toLocaleString() + ' kg volume' : ''}
              </Txt>
              {template.sets.map((set, i) => (
                <Row key={i} gap={8}>
                  <Txt color={t.muted}>{i + 1}</Txt>
                  <Txt style={{ flex: 1 }}>{set.exercise}</Txt>
                  <Txt weight={600}>
                    {set.reps} × {set.kg} kg
                  </Txt>
                </Row>
              ))}
              <Button
                label={lift ? 'Repeat workout' : 'Start routine'}
                variant="lime"
                icon={Play}
                onPress={() => open({ type: 'strength', template })}
              />
              {lift ? (
                <Button label="Save as routine" variant="soft" onPress={() => copy(lift)} />
              ) : (
                <Button
                  label="Edit routine"
                  variant="soft"
                  icon={Pencil}
                  onPress={() => open({ type: 'routine', template })}
                />
              )}
            </>
          )}
          <Button
            label={'Share ' + type}
            variant="outline"
            icon={Share2}
            onPress={() => {
              close();
              go('social', 'share:' + type + ':' + item.id);
            }}
          />
          <Button label={'Delete ' + type} variant="ghost" onPress={() => setConfirm(true)} />
        </>
      )}
    </Sheet>
  );
}

export function Train() {
  const { state, intent, clearIntent } = useApp();
  const wide = useWide();
  const { width } = useWindowDimensions();
  const [section, setSection] = useState<Section>('Overview');
  const [panel, open] = useState<Panel | null>(null);
  const close = () => open(null);
  useEffect(() => {
    if (!intent) return;
    if (intent.startsWith('routine:')) {
      const template = state.training.routines.find((entry) => entry.id === intent.slice(8));
      setSection('Overview');
      if (template) open({ type: 'template', template });
    } else if (intent.startsWith('session:')) {
      const session = sessions(state.training).find((entry) => entry.id === intent.slice(8));
      setSection('History');
      if (session) open({ type: 'session', session });
    } else if (intent === 'history') setSection('History');
    else if (intent === 'records') setSection('Records');
    else if (intent === 'strength') open({ type: 'strength' });
    else if (intent === 'Upper body') {
      const template = state.training.routines.find((r) => r.id === upperBody.id) ?? {
        ...upperBody,
        sets: upperBody.sets.map((s) => ({ ...s, kg: 0 })),
      };
      open({ type: 'strength', template });
    } else if (['easy', 'Tempo run', 'Easy ride', 'activity'].includes(intent))
      open({ type: 'activity', intent });
    clearIntent();
  }, [intent, clearIntent, state.training]);

  return (
    <>
      <Stack gap={wide ? 18 : 12} style={{ flexDirection: width >= 660 ? 'row' : 'column' }}>
        <Start open={open} />
        <Start activity open={open} />
      </Stack>
      <Row gap={6} wrap>
        {(['Overview', 'History', 'Records'] as const).map((tab) => (
          <Chip key={tab} selected={section === tab} label={tab} onPress={() => setSection(tab)} />
        ))}
      </Row>
      {section === 'Overview' && (
        <Stack
          gap={18}
          style={{
            flexDirection: wide ? 'row' : 'column',
            alignItems: wide ? 'flex-start' : 'stretch',
          }}
        >
          <View style={{ flex: wide ? 1.15 : undefined }}>
            <RoutineList open={open} />
          </View>
          <View style={{ flex: wide ? 1 : undefined }}>
            <History preview open={open} more={() => setSection('History')} />
          </View>
        </Stack>
      )}
      {section === 'History' && <History open={open} />}
      {section === 'Records' && <Analytics />}
      {(panel?.type === 'routine' || panel?.type === 'strength') && (
        <StrengthEditor
          routine={panel.type === 'routine'}
          template={panel.template}
          close={close}
        />
      )}
      {panel?.type === 'activity' && <ActivityEditor intent={panel.intent} close={close} />}
      {(panel?.type === 'template' || panel?.type === 'session') && (
        <Detail panel={panel} open={open} close={close} />
      )}
    </>
  );
}
