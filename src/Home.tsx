import { useState } from 'react';
import { View, Image, useWindowDimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as Gradient, Stop, Path, Circle } from 'react-native-svg';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  SlidersHorizontal,
  Dumbbell,
  Timer,
  Route as RouteIcon,
  ChartNoAxesColumn,
  HeartPulse,
  Flame,
  Moon,
  Footprints,
  Bike,
  Activity,
  Trophy,
  Check,
  Target,
  Play,
  Sparkles,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';
import { useApp } from './context';
import { week, totals, readiness, sameDay, widgets, type Widget, offsetDay } from './model';
import { mockCoach, planDetails, type PlanName } from './adapters';
import { sessions } from './training/model';
import { rating, division, leaderboard } from './community/domain';
import { Button, Card, Row, Stack, Tap, Txt, Sheet, useWide, useTheme, light } from './ui';

export const art: Record<PlanName, number> = {
  'Tempo run': require('../assets/tempo.png'),
  'Upper body': require('../assets/lift.png'),
  'Easy ride': require('../assets/ride.png'),
  'Recovery walk': require('../assets/tempo.png'),
};

function Hero() {
  const { state, go } = useApp();
  const t = useTheme();
  const [index, setIndex] = useState(0);
  const { order } = mockCoach.program(state, Date.now());
  const plan = order[index];
  const info = planDetails[plan];
  const { width } = useWindowDimensions();
  const small = width < 540;
  // Wide images place the subject at 74% of the source. Keep it just
  // inside the right edge even when cover crops to a phone-shaped card.
  const [frame, measure] = useState({ width: 0, height: 0 });
  const scaledWidth = Math.max(frame.width, frame.height * 2.54);
  const shift = Math.min(0, frame.width * 0.8 - scaledWidth * 0.744);

  const Detail = plan === 'Upper body' ? Dumbbell : RouteIcon;
  return (
    <View
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        measure({ width, height });
      }}
      style={{
        borderRadius: 21,
        overflow: 'hidden',
        backgroundColor: '#171917',
        flex: width >= 840 ? 2 : undefined,
        minHeight: small ? 246 : 276,
        justifyContent: 'space-between',
        padding: small ? 21 : 30,
      }}
    >
      <Image
        source={art[plan]}
        resizeMode="cover"
        style={[
          StyleSheet.absoluteFill,
          { width: scaledWidth || '100%', height: '100%', left: shift },
        ]}
      />
      <LinearGradient
        colors={['rgba(8,11,6,0.51)', 'rgba(8,11,6,0.04)', 'rgba(7,10,6,0.53)']}
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
      />
      {small && (
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          colors={['#090909ac', '#09090942', '#09090908']}
          style={StyleSheet.absoluteFill}
        />
      )}
      <Row gap={7}>
        <View style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: t.lime }} />
        <Txt size={11} weight={700} color={t.lime} style={{ letterSpacing: 1.65 }}>
          TODAY’S SESSION
        </Txt>
      </Row>
      <Stack gap={11} style={{ marginVertical: 26 }}>
        <Txt color="#fff" weight={700} size={small ? 34 : 44} style={{ letterSpacing: -1.8 }}>
          {plan}
        </Txt>
        <Row wrap gap={small ? 11 : 19}>
          <Row gap={6}>
            <Timer size={17} color="#fff" />
            <Txt color="#fff" weight={500} size={13}>
              {info.duration} min
            </Txt>
          </Row>
          <Row gap={6}>
            <Detail size={17} color="#fff" />
            <Txt color="#fff" size={13} weight={500}>
              {info.detail}
            </Txt>
          </Row>
          <Row gap={6}>
            <ChartNoAxesColumn size={17} color="#fff" />
            <Txt color="#fff" size={13} weight={500}>
              {info.effort}
            </Txt>
          </Row>
        </Row>
      </Stack>
      <Row style={{ justifyContent: 'space-between' }}>
        <Tap
          label="Start session"
          onPress={() => go('train', info.intent)}
          style={{
            backgroundColor: t.lime,
            borderRadius: 32,
            paddingHorizontal: small ? 16 : 21,
            paddingVertical: 14,
          }}
        >
          <Row gap={9}>
            <Play fill={light.ink} color={light.ink} size={15} />
            <Txt color={light.ink} weight={700}>
              Start session
            </Txt>
          </Row>
        </Tap>
        <Row gap={8}>
          {[ChevronLeft, ChevronRight].map((Icon, i) => (
            <Tap
              key={i}
              label={i ? 'Next suggestion' : 'Previous suggestion'}
              onPress={() => setIndex((index + (i ? 1 : -1) + order.length) % order.length)}
              style={{
                backgroundColor: '#181a1880',
                borderColor: '#ffffff68',
                borderWidth: 1,
                width: 38,
                height: 38,
                borderRadius: 25,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Icon color="#fff" size={20} />
            </Tap>
          ))}
        </Row>
      </Row>
    </View>
  );
}
function Progress() {
  const { state, go } = useApp();
  const t = useTheme();
  const daily = week(state, Date.now());
  const count = daily.filter((d) => d.count).length;
  const max = Math.max(45, ...daily.map((d) => d.minutes));
  const minutes = Math.round(daily.reduce((sum, d) => sum + d.minutes, 0));
  const wide = useWide();
  return (
    <Tap
      label="View weekly progress"
      style={{ flex: wide ? 1.13 : undefined, minWidth: wide ? 286 : 0 }}
      onPress={() => go('train', 'history')}
    >
      <Card
        gap={13}
        style={{ flex: 1, paddingHorizontal: wide ? 23 : 18, justifyContent: 'space-between' }}
      >
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt weight={700} size={18} style={{ letterSpacing: -0.6 }}>
            Weekly progress
          </Txt>
          <ArrowUpRight color={t.muted} size={19} />
        </Row>
        <Row gap={5} style={{ alignItems: 'baseline' }}>
          <Txt weight={700} size={33}>
            {count}
          </Txt>
          <Txt weight={500} color={t.muted} size={19}>
            / {state.profile.target}
          </Txt>
          <Txt size={13} color={t.muted}>
            active days
          </Txt>
        </Row>
        <Row gap={10} style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {daily.map((d, i) => {
            const label = new Date(d.time).toLocaleDateString('en-US', { weekday: 'short' });
            return (
              <Stack key={d.time} style={{ flex: 1, alignItems: 'center' }} gap={6}>
                <View
                  accessibilityLabel={label + ' ' + Math.round(d.minutes) + ' minutes'}
                  style={{
                    height: wide ? 68 : 48,
                    width: '82%',
                    maxWidth: 27,
                    backgroundColor: t.soft,
                    borderRadius: 6,
                    justifyContent: 'flex-end',
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: d.minutes ? Math.max(4, ((wide ? 68 : 48) * d.minutes) / max) : 0,
                      backgroundColor: t.lime,
                      borderRadius: 6,
                    }}
                  />
                </View>
                <Txt size={11} weight={i === 6 ? 700 : 500} color={i === 6 ? t.ink : t.muted}>
                  {label[0]}
                </Txt>
              </Stack>
            );
          })}
        </Row>
        <Row gap={6}>
          <Timer size={15} color={t.muted} />
          <Txt size={12} weight={500} color={t.muted}>
            {Math.floor(minutes / 60)}h {minutes % 60}m trained in the last 7 days
          </Txt>
        </Row>
      </Card>
    </Tap>
  );
}
function Trend({ values, color }: { values: number[]; color: string }) {
  const low = Math.min(...values) - 2;
  const high = Math.max(...values) + 2;
  const points = values.map((v, i) => [
    (i * 236) / (values.length - 1),
    50 - ((v - low) * 47) / (high - low),
  ]);
  let path = 'M0 ' + points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    path += ' C' + mid + ' ' + py + ' ' + mid + ' ' + y + ' ' + x + ' ' + y;
  }
  return (
    <Svg height={55} width="100%" viewBox="-3 -3 246 61" preserveAspectRatio="none">
      <Defs>
        <Gradient id="pulseFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity=".35" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </Gradient>
      </Defs>
      <Path d={path + ' L236 57 L0 57Z'} fill="url(#pulseFill)" />
      <Path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <Circle cx={236} cy={points[points.length - 1][1]} r={3.6} fill={color} />
    </Svg>
  );
}
function Metric({
  label,
  icon: Icon,
  color,
  onPress,
  number,
  unit,
  children,
}: {
  label: string;
  icon: LucideIcon;
  color: string;
  onPress: () => void;
  number: string;
  unit: string;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const wide = useWide();
  return (
    <Tap
      label={'View ' + label.toLowerCase()}
      onPress={onPress}
      style={{ flex: wide ? 1 : undefined, minWidth: 0 }}
    >
      <Card style={{ flex: 1, padding: wide ? 20 : 17, justifyContent: 'space-between' }} gap={13}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={9}>
            <View style={{ padding: 8, borderRadius: 11, backgroundColor: color + '1e' }}>
              <Icon size={19} color={color} strokeWidth={2.2} />
            </View>
            <Txt size={16} weight={600}>
              {label}
            </Txt>
          </Row>
          <ArrowUpRight size={17} color={t.muted} />
        </Row>
        <Row gap={6} wrap style={{ alignItems: 'baseline' }}>
          <Txt size={30} weight={700}>
            {number}
          </Txt>
          <Txt color={t.muted} weight={500} size={13}>
            {unit}
          </Txt>
        </Row>
        {children}
      </Card>
    </Tap>
  );
}
function Snapshot() {
  const { state, go } = useApp();
  const t = useTheme();
  const wide = useWide();
  const now = Date.now();
  const score = readiness(state, now);
  const r = state.readings.find((a) => sameDay(a.time, now));
  const stats = totals(state.meals, now);
  const hidden = state.profile.hidden;
  const target = state.profile.calories;
  const sleep = Math.round((r?.sleep ?? 0) * 60);
  const green = t.dark ? '#a0e354' : '#6bb529';
  const sleepSeries = state.readings.slice(0, 14).reverse();
  const history = sleepSeries.map((d) => readiness(state, d.time) ?? 0);
  return (
    <Stack gap={16} style={{ flexDirection: wide ? 'row' : 'column' }}>
      {!hidden.includes('Recovery') && (
        <Metric
          label="Recovery"
          icon={HeartPulse}
          color={green}
          onPress={() => go('recovery')}
          number={score === null ? '—' : score + '%'}
          unit={
            score === null
              ? 'Check in'
              : score >= 80
                ? 'Well recovered'
                : score >= 65
                  ? 'Moderate'
                  : 'Take it easy'
          }
        >
          {history.length >= 2 ? (
            <Trend values={history} color={green} />
          ) : (
            <Txt color={t.muted}>Log two days to see your trend.</Txt>
          )}
        </Metric>
      )}
      {!hidden.includes('Nutrition') && (
        <Metric
          label="Nutrition"
          icon={Flame}
          color={t.orange}
          onPress={() => go('nutrition')}
          number={Math.round(stats.kcal).toLocaleString('en-US')}
          unit={'/ ' + target.toLocaleString('en-US') + ' kcal'}
        >
          <Stack gap={10}>
            <View style={{ height: 9, borderRadius: 10, backgroundColor: t.soft }}>
              <View
                style={{
                  height: '100%',
                  borderRadius: 10,
                  backgroundColor: t.orange,
                  width: (Math.min(100, (stats.kcal * 100) / target) + '%') as `${number}%`,
                }}
              />
            </View>
            <Row style={{ justifyContent: 'space-between' }}>
              {(['Protein', 'Carbs', 'Fat'] as const).map((k, i) => (
                <Stack gap={1} key={k}>
                  <Txt size={11} color={t.muted}>
                    {k}
                  </Txt>
                  <Txt size={13} weight={600}>
                    {Math.round([stats.protein, stats.carbs, stats.fat][i])}g
                  </Txt>
                </Stack>
              ))}
            </Row>
          </Stack>
        </Metric>
      )}
      {!hidden.includes('Sleep') && (
        <Metric
          label="Sleep"
          icon={Moon}
          color={t.purple}
          onPress={() => go('recovery')}
          number={r ? Math.floor(sleep / 60) + 'h ' + (sleep % 60) + 'm' : '—'}
          unit={r ? 'Last night' : 'Add a reading'}
        >
          {sleepSeries.length ? (
            <Row gap={5} style={{ height: 55, alignItems: 'flex-end' }}>
              {sleepSeries.map((d, i) => (
                <View
                  key={d.time}
                  style={{
                    height: Math.max(3, Math.min(54, d.sleep * 6.4)),
                    flex: 1,
                    borderRadius: 4,
                    backgroundColor: i === sleepSeries.length - 1 ? t.purple : t.purple + '78',
                  }}
                />
              ))}
            </Row>
          ) : (
            <Txt color={t.muted}>Your sleep trend will appear here.</Txt>
          )}
        </Metric>
      )}
    </Stack>
  );
}
export function Customize({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, update } = useApp();
  const t = useTheme();
  return (
    <Sheet visible={visible} title="Customize home" onClose={onClose}>
      {widgets.map((w) => {
        const hidden = state.profile.hidden;
        const show = !hidden.includes(w);
        return (
          <Tap
            key={w}
            label={(show ? 'Hide ' : 'Show ') + w}
            onPress={() =>
              update((s) => ({
                ...s,
                profile: {
                  ...s.profile,
                  hidden: show ? [...hidden, w] : hidden.filter((v) => v !== w),
                },
              }))
            }
          >
            <Row
              style={{
                justifyContent: 'space-between',
                padding: 13,
                backgroundColor: t.soft,
                borderRadius: 13,
              }}
            >
              <Txt weight={500}>{w}</Txt>
              <View
                style={{
                  borderRadius: 8,
                  width: 24,
                  height: 24,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: show ? t.lime : t.card,
                }}
              >
                {show && <Check size={17} color={light.ink} />}
              </View>
            </Row>
          </Tap>
        );
      })}
      <Button label="Done" onPress={onClose} />
    </Sheet>
  );
}
export function Home() {
  const { state, go, community, userId, onboard } = useApp();
  const t = useTheme();
  const wide = useWide();
  const { width } = useWindowDimensions();
  const [custom, setCustom] = useState(false);
  const mine = community.people.find((p) => p.id === userId);
  const top = mine ? leaderboard(community, mine, 'Friends') : [];
  const score = rating(state.training);
  const latest = sessions(state.training).slice(0, 3);
  const visible = (w: Widget) => !state.profile.hidden.includes(w);
  const now = Date.now();
  return (
    <>
      <Stack gap={18} style={{ flexDirection: wide ? 'row' : 'column' }}>
        <Hero />
        <Progress />
      </Stack>
      {!wide && (
        <Row wrap style={{ justifyContent: 'center' }}>
          {(
            [
              ['Nutrition', Utensils, 'nutrition'],
              ['Recovery', HeartPulse, 'recovery'],
              ['AI Coach', Sparkles, 'coach'],
            ] as const
          ).map(([name, Icon, route]) => (
            <Button
              key={name}
              label={name}
              icon={width < 368 ? undefined : Icon}
              style={width < 368 ? { paddingHorizontal: 10 } : undefined}
              onPress={() => go(route)}
              small
              variant="outline"
            />
          ))}
        </Row>
      )}
      <Stack gap={13}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt size={21} weight={700}>
            Daily snapshot
          </Txt>
          <Tap label="Customize" onPress={() => setCustom(true)} style={{ paddingVertical: 7 }}>
            <Row gap={7}>
              <SlidersHorizontal color={t.muted} size={16} />
              <Txt weight={500} size={13} color={t.muted}>
                Customize
              </Txt>
            </Row>
          </Tap>
        </Row>
        {visible('Recovery') || visible('Nutrition') || visible('Sleep') ? (
          <Snapshot />
        ) : (
          <Button label="Add a metric" variant="outline" onPress={() => setCustom(true)} />
        )}
      </Stack>
      <Stack gap={17} style={{ flexDirection: wide ? 'row' : 'column' }}>
        {visible('Recent activity') && (
          <Card style={{ flex: wide ? 1.55 : undefined }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt size={18} weight={700}>
                Recent activity
              </Txt>
              <Tap label="View all" onPress={() => go('train', 'history')}>
                <Row gap={4}>
                  <Txt size={13} weight={500} color={t.muted}>
                    View all
                  </Txt>
                  <ArrowRight size={15} color={t.muted} />
                </Row>
              </Tap>
            </Row>
            {latest.length ? (
              latest.map((a, i) => {
                const Icon =
                  a.kind === 'Strength'
                    ? Dumbbell
                    : a.kind === 'Cycling'
                      ? Bike
                      : a.kind === 'Running'
                        ? Footprints
                        : Activity;
                return (
                  <Tap
                    key={a.id}
                    label={'Open ' + a.name}
                    onPress={() => go('train', 'session:' + a.id)}
                  >
                    <Row
                      style={{
                        borderTopWidth: i ? 1 : 0,
                        borderColor: t.line,
                        paddingTop: i ? 13 : 0,
                      }}
                    >
                      <View style={{ padding: 11, borderRadius: 13, backgroundColor: t.soft }}>
                        <Icon size={20} color={t.ink} />
                      </View>
                      <Stack gap={3} style={{ flex: 1 }}>
                        <Txt weight={600}>{a.name}</Txt>
                        <Txt size={12} color={t.muted}>
                          {sameDay(a.time, now)
                            ? 'Today'
                            : sameDay(a.time, offsetDay(now, -1))
                              ? 'Yesterday'
                              : new Date(a.time).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}{' '}
                          · {Math.round(a.minutes)} min
                        </Txt>
                      </Stack>
                      <Txt weight={600} size={13}>
                        {a.km ? a.km + ' km' : a.kg ? a.kg.toLocaleString('en-US') + ' kg' : a.kind}
                      </Txt>
                      <ChevronRight size={16} color={t.muted} />
                    </Row>
                  </Tap>
                );
              })
            ) : (
              <>
                <Txt color={t.muted}>Your first workout or activity will appear here.</Txt>
                <Button label="Open training" onPress={() => go('train')} />
              </>
            )}
          </Card>
        )}
        {visible('Competition') && (
          <Card style={{ flex: wide ? 1 : undefined }}>
            <Tap label="Open competition" onPress={() => go('compete')}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt weight={700} size={18}>
                  Friends leaderboard
                </Txt>
                <ArrowUpRight size={18} color={t.muted} />
              </Row>
            </Tap>
            {state.profile.compete ? (
              <>
                <Row gap={6}>
                  <Trophy size={16} color={t.orange} />
                  <Txt weight={600} size={13}>
                    {division(score)} division
                  </Txt>
                  <Txt color={t.muted} size={13}>
                    · {score} pts
                  </Txt>
                </Row>
                {top.slice(0, 3).map((p, i) => (
                  <Row key={p.id}>
                    <Txt weight={600} color={t.muted} size={13}>
                      {p.rank}
                    </Txt>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: [
                          t.purple + '2c',
                          t.blue + '27',
                          t.lime + (t.dark ? '36' : '99'),
                        ][i],
                      }}
                    >
                      <Txt weight={700} size={11}>
                        {p.name
                          .split(' ')
                          .map((str) => str[0])
                          .slice(0, 2)
                          .join('')}
                      </Txt>
                    </View>
                    <Txt style={{ flex: 1 }} numberOfLines={1} weight={600}>
                      {p.id === userId ? 'You' : p.name}
                    </Txt>
                    <Txt weight={600}>{p.score}</Txt>
                  </Row>
                ))}
              </>
            ) : (
              <>
                <Txt color={t.muted}>
                  Track consistency across sports and join a team when you’re ready.
                </Txt>
                <Button
                  label="Explore challenges"
                  icon={Target}
                  variant="soft"
                  onPress={() => go('compete')}
                />
              </>
            )}
          </Card>
        )}
      </Stack>
      {!wide && state.sample && (
        <Button label="Set up my profile" onPress={onboard} variant="lime" />
      )}
      <Customize visible={custom} onClose={() => setCustom(false)} />
    </>
  );
}
