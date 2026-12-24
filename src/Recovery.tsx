import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import {
  Activity,
  Bike,
  CircleHelp,
  HeartPulse,
  LockKeyhole,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  CircleDot,
  Smartphone,
  Sparkles,
  Trash2,
  Watch,
  Waves,
  type LucideIcon,
} from 'lucide-react-native';

import { mockWearable } from './adapters';
import { useApp } from './context';
import {
  offsetDay,
  providers,
  readiness,
  readingError,
  recordReading,
  sameDay,
  type Provider,
  type Reading,
} from './model';
import { parseAmount } from './training/model';
import {
  Button,
  Card,
  Chip,
  Field,
  Heading,
  IconButton,
  Row,
  Sheet,
  Stack,
  Tap,
  Txt,
  useTheme,
  useWide,
} from './ui';

const formatDate = (time: number) =>
  new Date(time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const sourceLabel = ({ source }: Reading) =>
  source === 'Manual'
    ? 'Manual entry'
    : source === 'Example'
      ? 'Sample data'
      : source + ' simulation';
const measures = {
  sleep: { name: 'Sleep', unit: 'h', icon: Moon },
  hrv: { name: 'HRV', unit: 'ms', icon: Activity },
  pulse: { name: 'Resting HR', unit: 'bpm', icon: HeartPulse },
};
type Measure = keyof typeof measures;
const keys = Object.keys(measures) as Measure[];
const providerIcons: Record<Provider, LucideIcon> = {
  'Apple HealthKit': HeartPulse,
  'Health Connect': Smartphone,
  Strava: Bike,
  Garmin: Watch,
  Oura: CircleDot,
  WHOOP: Waves,
};
const pale = '#bbc4b6';

function Gauge({ score }: { score: number | null }) {
  const t = useTheme();
  const color = score === null ? pale : score < 65 ? '#ffb47a' : t.lime;
  const arcLength = 2 * Math.PI * 52 * 0.78;
  return (
    <View
      accessibilityLabel={
        score === null ? 'No estimate' : 'Recovery estimate ' + score + ' out of 100'
      }
      style={{ height: 124, width: 124, justifyContent: 'center', alignItems: 'center' }}
    >
      <Svg width={124} height={124} style={{ position: 'absolute' }}>
        <Circle
          cx={62}
          cy={62}
          r={52}
          fill="none"
          stroke="#3a4236"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={[arcLength, 400]}
          transform="rotate(129.6 62 62)"
        />
        {!!score && (
          <Circle
            cx={62}
            cy={62}
            r={52}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={[(arcLength * score) / 100, 400]}
            transform="rotate(129.6 62 62)"
          />
        )}
        {Array.from({ length: 21 }, (_, i) => (
          <Line
            key={i}
            x1={62}
            y1={21}
            x2={62}
            y2={i % 5 === 0 ? 26 : 24}
            stroke={i * 5 <= (score ?? -1) ? color : '#596152'}
            opacity={0.65}
            transform={'rotate(' + (-140.4 + i * 14.04) + ' 62 62)'}
          />
        ))}
      </Svg>
      <Txt size={36} weight={700} color="#fff">
        {score ?? '–'}
      </Txt>
      <Txt size={12} color={pale}>
        of 100
      </Txt>
    </View>
  );
}

function Vitals({ reading, inverted = false }: { reading?: Reading; inverted?: boolean }) {
  const t = useTheme();
  const ink = inverted ? '#fff' : t.ink;
  const muted = inverted ? pale : t.muted;
  return (
    <Row gap={4} style={{ alignItems: 'flex-start' }}>
      {keys.map((key) => {
        const { name, unit, icon: Icon } = measures[key];
        return (
          <Stack key={key} gap={5} style={{ flex: 1 }}>
            <Icon color={muted} size={17} />
            <Txt color={muted} size={12}>
              {name}
            </Txt>
            <Txt color={ink} size={20} weight={700}>
              {reading ? reading[key] : '–'}
              <Txt size={12} color={muted}>
                {' '}
                {unit}
              </Txt>
            </Txt>
          </Stack>
        );
      })}
    </Row>
  );
}

function Trend({ now }: { now: number }) {
  const { state } = useApp();
  const t = useTheme();
  const [metric, setMetric] = useState<Measure>('sleep');
  const [length, setLength] = useState(7);
  const [width, setWidth] = useState(260);
  const dates = Array.from({ length }, (_, i) => offsetDay(now, 1 - length + i));
  const values = dates.map((date) => state.readings.find((r) => sameDay(r.time, date))?.[metric]);
  const known = values.filter((v): v is number => v !== undefined);
  const avg = known.reduce((sum, v) => sum + v, 0) / (known.length || 1);
  const color = metric === 'sleep' ? t.purple : metric === 'hrv' ? t.blue : t.orange;
  const lo = Math.max(0, Math.floor(Math.min(...known, avg)) - 1);
  const hi = Math.ceil(Math.max(...known, avg)) + 1;
  const y = (value: number) => 10 + (100 * (hi - value)) / (hi - lo);
  const x = (i: number) => 6 + ((width - 12) * i) / (length - 1);
  // Use independent segments so missing days stay visible as gaps.
  const line = values
    .map((v, i) =>
      v === undefined ? '' : (values[i - 1] === undefined ? 'M' : 'L') + x(i) + ' ' + y(v),
    )
    .join(' ');
  const area = values
    .map((v, i) => {
      const before = values[i - 1];
      if (before === undefined || v === undefined) return '';
      return (
        'M' +
        x(i - 1) +
        ' 110 L' +
        x(i - 1) +
        ' ' +
        y(before) +
        ' L' +
        x(i) +
        ' ' +
        y(v) +
        ' V110 Z'
      );
    })
    .join(' ');
  return (
    <Card style={{ flexGrow: 1, justifyContent: 'space-between' }}>
      <Row wrap style={{ justifyContent: 'space-between' }}>
        <Heading title="Trends" />
        <Row gap={2} style={{ backgroundColor: t.soft, padding: 3, borderRadius: 20 }}>
          {[7, 14].map((n) => (
            <Tap
              key={n}
              label={'Show ' + n + ' days'}
              onPress={() => setLength(n)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 16,
                backgroundColor: n === length ? t.ink : 'transparent',
              }}
            >
              <Txt size={12} weight={600} color={length === n ? t.card : t.muted}>
                {n} days
              </Txt>
            </Tap>
          ))}
        </Row>
      </Row>
      <Row wrap gap={6}>
        {keys.map((key) => (
          <Chip
            key={key}
            label={measures[key].name}
            selected={metric === key}
            onPress={() => setMetric(key)}
          />
        ))}
      </Row>
      {known.length ? (
        <Stack gap={12}>
          <Row wrap style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Txt size={24} weight={700}>
              {Number(avg.toFixed(1))} {measures[metric].unit}
              <Txt size={13} color={t.muted}>
                {' '}
                average
              </Txt>
            </Txt>
            <Txt size={12} color={t.muted}>
              {known.length} of {length} days logged
            </Txt>
          </Row>
          <Row gap={5}>
            <Stack style={{ height: 120, justifyContent: 'space-between' }}>
              <Txt size={11} color={t.muted}>
                {hi}
              </Txt>
              <Txt size={11} color={t.muted}>
                {lo}
              </Txt>
            </Stack>
            <View
              style={{ flex: 1, overflow: 'hidden' }}
              onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            >
              <Svg width={width} height={120}>
                <Defs>
                  <LinearGradient id="recoveryFill" x1="0%" x2="0%" y1="0%" y2="100%">
                    <Stop offset="0%" stopColor={color} stopOpacity={0.28} />
                    <Stop offset="100%" stopColor={color} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                {[10, 60, 110].map((h) => (
                  <Line key={h} x1={0} y1={h} x2={width} y2={h} stroke={t.line} />
                ))}
                {!!area.trim() && <Path d={area} fill="url(#recoveryFill)" />}
                <Line
                  x1={0}
                  y1={y(avg)}
                  x2={width}
                  y2={y(avg)}
                  stroke={color}
                  strokeOpacity={0.6}
                  strokeDasharray={[3, 5]}
                />
                <Path
                  d={line}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
                {values.map((v, i) =>
                  v === undefined ? null : (
                    <Circle
                      key={i}
                      cx={x(i)}
                      cy={y(v)}
                      r={i === length - 1 ? 4.5 : 3.4}
                      fill={i === length - 1 ? color : t.card}
                      stroke={color}
                      strokeWidth={2}
                    />
                  ),
                )}
              </Svg>
            </View>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            {[0, Math.floor(length / 2), length - 1].map((i) => (
              <Txt key={i} color={t.muted} size={12}>
                {i === length - 1 ? 'Today' : formatDate(dates[i])}
              </Txt>
            ))}
          </Row>
        </Stack>
      ) : (
        <Stack style={{ minHeight: 130, alignItems: 'center', justifyContent: 'center' }}>
          <Activity size={28} color={t.muted} />
          <Txt style={{ textAlign: 'center' }} color={t.muted}>
            Log a reading to see your {measures[metric].name.toLowerCase()} trend.
          </Txt>
        </Stack>
      )}
    </Card>
  );
}

function ManualEntry({ time, onClose }: { time: number; onClose: () => void }) {
  const t = useTheme();
  const { state, update, notify } = useApp();
  const existing = state.readings.find((r) => sameDay(r.time, time));
  const [sleep, setSleep] = useState(existing?.sleep.toString() ?? '');
  const [hrv, setHrv] = useState(existing?.hrv.toString() ?? '');
  const [pulse, setPulse] = useState(existing?.pulse.toString() ?? '');
  const [error, setError] = useState('');
  const submit = () => {
    const reading: Reading = {
      time,
      source: 'Manual',
      sleep: parseAmount(sleep),
      hrv: parseAmount(hrv),
      pulse: parseAmount(pulse),
    };
    const issue = readingError(reading);
    if (issue) {
      setError(issue);
      return;
    }
    update((s) => recordReading(s, reading));
    onClose();
    notify('Saved your recovery reading.');
  };
  return (
    <Sheet visible title={existing ? 'Edit reading' : 'Log reading'} onClose={onClose}>
      <Txt color={t.muted}>
        {formatDate(time)} ·{' '}
        {existing
          ? 'Saving replaces this day’s ' + sourceLabel(existing).toLowerCase() + '.'
          : 'Your health data stays private.'}
      </Txt>
      <Field
        label="Sleep (hours)"
        keyboardType="decimal-pad"
        placeholder="7.5"
        value={sleep}
        onChangeText={setSleep}
        maxLength={5}
      />
      <Field
        label="Heart rate variability (ms)"
        keyboardType="decimal-pad"
        placeholder="60"
        value={hrv}
        onChangeText={setHrv}
        maxLength={6}
      />
      <Field
        label="Resting heart rate (bpm)"
        keyboardType="decimal-pad"
        placeholder="55"
        value={pulse}
        onChangeText={setPulse}
        maxLength={6}
      />
      {error ? (
        <Txt accessibilityRole="alert" color={t.danger}>
          {error}
        </Txt>
      ) : null}
      <Button label="Save reading" onPress={submit} />
    </Sheet>
  );
}

function Wearables({ now }: { now: number }) {
  const { state, update, notify } = useApp();
  const t = useTheme();
  const [source, setSource] = useState<Provider | null>(null);
  const linked = source !== null && state.providers.includes(source);
  const reading = source ? mockWearable.read(source, now) : null;
  const existing = state.readings.some((r) => sameDay(r.time, now));
  function sync() {
    if (!source || !reading) return;
    update((s) =>
      recordReading(
        {
          ...s,
          providers: s.providers.includes(source) ? s.providers : [...s.providers, source],
        },
        reading,
      ),
    );
    setSource(null);
    notify('Saved a simulated ' + source + ' reading.');
  }
  function remove() {
    update((s) => ({ ...s, providers: s.providers.filter((p) => p !== source) }));
    setSource(null);
    notify('Simulator removed. Previous readings are still in your history.');
  }
  return (
    <Card>
      <Heading
        title="Wearables"
        subtitle="Try a simulated sync. No device or account is connected."
      />
      {providers.map((p) => {
        const Icon = providerIcons[p];
        const active = state.providers.includes(p);
        return (
          <Tap key={p} label={p + ' simulator'} onPress={() => setSource(p)}>
            <Row style={{ minHeight: 44 }}>
              <View style={{ backgroundColor: t.soft, padding: 10, borderRadius: 14 }}>
                <Icon color={t.ink} size={20} />
              </View>
              <Stack gap={2} style={{ flex: 1 }}>
                <Txt weight={600}>{p}</Txt>
                {active && (
                  <Txt size={12} color={t.accent}>
                    Simulation enabled
                  </Txt>
                )}
              </Stack>
              <Txt weight={600} color={active ? t.accent : t.muted} size={13}>
                {active ? 'Sync sample' : 'Preview'}
              </Txt>
            </Row>
          </Tap>
        );
      })}
      {source && reading && (
        <Sheet visible title={source + ' simulation'} onClose={() => setSource(null)}>
          <Txt color={t.muted}>
            Preview a sample health import. These are simulated values and will affect your recovery
            estimate and training suggestions.
          </Txt>
          <Card style={{ backgroundColor: t.bg }}>
            <Vitals reading={reading} />
          </Card>
          {existing && <Txt weight={600}>This will replace today’s reading.</Txt>}
          <Button
            icon={RefreshCw}
            label={linked ? 'Sync sample' : 'Enable and sync sample'}
            onPress={sync}
          />
          {linked && <Button label="Remove simulator" onPress={remove} variant="outline" />}
        </Sheet>
      )}
    </Card>
  );
}

function History({ edit }: { edit: (time: number) => void }) {
  const { state, update, notify } = useApp();
  const [limit, setLimit] = useState(5);
  const [remove, setRemove] = useState<Reading | null>(null);
  const t = useTheme();
  return (
    <Card>
      <Heading
        title="Reading history"
        subtitle={
          state.readings.length
            ? 'One private reading per day.'
            : 'Your saved readings will appear here.'
        }
      />
      {state.readings.slice(0, limit).map((r) => (
        <Row
          key={r.time}
          gap={6}
          style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: t.line }}
        >
          <Tap
            label={'Edit ' + formatDate(r.time) + ' reading'}
            style={{ flex: 1 }}
            onPress={() => edit(r.time)}
          >
            <Stack gap={3}>
              <Txt weight={600}>
                {formatDate(r.time)}
                <Txt size={12} color={t.muted}>
                  {' '}
                  · {sourceLabel(r)}
                </Txt>
              </Txt>
              <Txt size={12} color={t.muted}>
                {r.sleep} h · {r.hrv} ms · {r.pulse} bpm
              </Txt>
            </Stack>
          </Tap>
          <IconButton
            icon={Pencil}
            label={'Edit reading for ' + formatDate(r.time)}
            onPress={() => edit(r.time)}
          />
          <IconButton
            icon={Trash2}
            label={'Delete reading for ' + formatDate(r.time)}
            onPress={() => setRemove(r)}
          />
        </Row>
      ))}
      {state.readings.length > limit ? (
        <Button variant="soft" label="Show more" onPress={() => setLimit(limit + 10)} />
      ) : (
        limit > 5 && <Button variant="soft" label="Show fewer" onPress={() => setLimit(5)} />
      )}
      {remove && (
        <Sheet visible title="Delete reading?" onClose={() => setRemove(null)}>
          <Txt color={t.muted}>
            This permanently removes the {formatDate(remove.time)} reading and recalculates your
            estimates.
          </Txt>
          <Button
            variant="danger"
            label="Delete reading"
            onPress={() => {
              update((s) => ({ ...s, readings: s.readings.filter((r) => r.time !== remove.time) }));
              setRemove(null);
              notify('Reading deleted.');
            }}
          />
        </Sheet>
      )}
    </Card>
  );
}

export function Recovery() {
  const { state, intent, clearIntent, go } = useApp();
  const t = useTheme();
  const wide = useWide();
  const now = Date.now();
  const today = state.readings.find((r) => sameDay(r.time, now));
  const score = readiness(state, now);
  const [edit, setEdit] = useState<number | null>(null);
  const [explain, setExplain] = useState(false);
  useEffect(() => {
    if (intent === 'log') {
      setEdit(Date.now());
      clearIntent();
    }
  }, [intent, clearIntent]);
  const ease = score !== null && (score < 65 || (today?.sleep ?? 0) < 6);
  return (
    <>
      <Stack gap={20} style={{ flexDirection: wide ? 'row' : 'column' }}>
        <Stack style={wide ? { flex: 1 } : undefined}>
          <Card
            style={{
              flexGrow: 1,
              backgroundColor: '#191e17',
              borderColor: '#242c21',
              justifyContent: 'space-between',
            }}
          >
            <Row wrap style={{ justifyContent: 'space-between' }}>
              <Row gap={6}>
                <LockKeyhole color={t.lime} size={15} />
                <Txt weight={600} color="#fff">
                  Today’s recovery
                </Txt>
              </Row>
              <Tap
                label="How recovery is calculated"
                onPress={() => setExplain(true)}
                style={{ padding: 8 }}
              >
                <CircleHelp size={20} color={pale} />
              </Tap>
            </Row>
            <Row gap={12}>
              <Gauge score={score} />
              <Stack gap={6} style={{ flex: 1 }}>
                <Txt size={21} weight={700} color="#fff">
                  {score === null ? 'Check in' : ease ? 'Take it easy' : 'On track'}
                </Txt>
                <Txt color={pale} size={13}>
                  {today ? sourceLabel(today) : 'Add sleep, HRV and pulse for an estimate.'}
                </Txt>
              </Stack>
            </Row>
            <Vitals reading={today} inverted />
            <Row wrap gap={8}>
              <Button
                variant="lime"
                icon={today ? Pencil : Plus}
                small
                label={today ? 'Edit reading' : 'Log reading'}
                onPress={() => setEdit(now)}
              />
              <Tap label="View coaching plan" onPress={() => go('coach')} style={{ padding: 10 }}>
                <Row gap={5}>
                  <Sparkles size={16} color={t.lime} />
                  <Txt weight={600} size={13} color="#fff">
                    Coach
                  </Txt>
                </Row>
              </Tap>
            </Row>
          </Card>
        </Stack>
        <Stack style={wide ? { flex: 1.2 } : undefined}>
          <Trend now={now} />
        </Stack>
      </Stack>
      <Stack gap={20} style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'stretch' }}>
        <Stack style={wide ? { flex: 1 } : undefined}>
          <Wearables now={now} />
        </Stack>
        <Stack style={wide ? { flex: 1.2 } : undefined}>
          <History edit={setEdit} />
        </Stack>
      </Stack>
      {edit !== null && <ManualEntry time={edit} onClose={() => setEdit(null)} />}
      <Sheet visible={explain} title="Your recovery estimate" onClose={() => setExplain(false)}>
        <Txt>
          Sleep contributes up to 50 points, reaching its cap at eight hours. Resting heart rate and
          heart rate variability (HRV) each contribute up to 25.
        </Txt>
        <Txt>
          We compare pulse and HRV with your previous 14 days of readings. With no earlier data,
          both start at 20 points. Sample readings count until you replace or remove them.
        </Txt>
        <Txt color={t.muted}>
          These private estimates help you plan training. They cannot assess your health or diagnose
          a condition.
        </Txt>
      </Sheet>
    </>
  );
}
