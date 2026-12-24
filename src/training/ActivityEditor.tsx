import * as Location from 'expo-location';
import { MapPin, Pause, Play, ShieldCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';

import { planDetails } from '../adapters';
import { useApp } from '../context';
import { uid } from '../model';
import { Button, Chip, Field, Row, Sheet, Stack, Txt, useTheme } from '../ui';
import { observe, type Fix, type Tracker } from './distance';
import { clock, logActivity, pace, parseAmount, sports } from './model';

const unavailable =
  'GPS unavailable. Allow location access and try again, or enter your totals below.';

async function subscribe(onFix: (fix: Fix) => void, onError: () => void, canceled: () => boolean) {
  const receive = ({
    coords,
    timestamp,
  }: Pick<Location.LocationObject, 'coords' | 'timestamp'> | GeolocationPosition) => {
    const { latitude, longitude, accuracy } = coords;
    onFix({ latitude, longitude, accuracy, time: timestamp });
  };
  if (Platform.OS === 'web') {
    // Keep the browser watch ID for exact cleanup and handle denied permissions.
    const gps = navigator.geolocation;
    if (!gps) throw new Error(unavailable);
    const id = gps.watchPosition(receive, onError, { enableHighAccuracy: true, timeout: 30000 });
    return () => gps.clearWatch(id);
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted || canceled()) throw new Error(unavailable);
  const sub = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 3, timeInterval: 1500 },
    receive,
    onError,
  );
  return () => sub.remove();
}

export function ActivityEditor({ intent, close }: { intent?: string; close: () => void }) {
  const t = useTheme();
  const { update, notify } = useApp();
  const plan =
    intent === 'easy'
      ? 'Recovery walk'
      : intent === 'Tempo run' || intent === 'Easy ride'
        ? intent
        : null;
  const plannedSport =
    plan === 'Recovery walk' ? 'Walking' : plan === 'Easy ride' ? 'Cycling' : 'Running';
  const [kind, setKind] = useState(plannedSport);
  const [name, setName] = useState(plan ?? kind);
  const [km, setKm] = useState('');
  const [duration, setDuration] = useState('');
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const track = useRef<Tracker>({ meters: 0 });
  const started = useRef<number | null>(null);
  const total = useRef(0);
  const live = useRef(false);
  const [gps, setGps] = useState(false);
  const [id] = useState(() => 'cardio-' + uid());

  // Stop sampling immediately in the background. Never connect the last fix
  // before a pause with the first one after resume.
  function pause(message: string) {
    live.current = false;
    if (started.current !== null) {
      total.current += Math.max(0, Date.now() - started.current);
      started.current = null;
      setElapsed(total.current);
      setDuration(String(Math.round(total.current / 600) / 100));
      setKm(String(Math.round(track.current.meters) / 1000));
      setGps(true);
    }
    track.current = { meters: track.current.meters };
    setStatus(message);
    setRecording(false);
  }

  useEffect(() => {
    if (!recording) return;
    let canceled = false;
    let stop: (() => void) | undefined;
    live.current = true;
    const active = () => live.current && !canceled;
    const fail = () => {
      if (active()) pause(unavailable);
    };
    const timeout = setTimeout(() => {
      if (started.current === null) fail();
    }, 45000);
    subscribe(
      (fix) => {
        if (!active()) return;
        track.current = observe(track.current, fix);
        if (!track.current.anchor) {
          setStatus('Weak signal. Move outdoors for a clearer reading.');
          return;
        }
        if (started.current === null) started.current = Date.now();
        setStatus('Recording · Keep this screen open');
        setKm(String(Math.round(track.current.meters) / 1000));
      },
      fail,
      () => !active(),
    )
      .then((remove) => {
        if (active()) stop = remove;
        else remove();
      })
      .catch(fail);
    const timer = setInterval(() => {
      if (started.current !== null) setElapsed(total.current + Date.now() - started.current);
    }, 500);
    const listener = AppState.addEventListener('change', (mode) => {
      if (mode === 'background' && active()) pause('Paused while the app was in the background.');
    });
    return () => {
      canceled = true;
      clearTimeout(timeout);
      clearInterval(timer);
      listener.remove();
      stop?.();
      track.current = { meters: track.current.meters };
    };
  }, [recording]);

  function start() {
    setStatus('Waiting for a GPS fix…');
    setError('');
    setConfirm(false);
    setRecording(true);
  }
  function switchToManual() {
    if (!gps) return;
    setGps(false);
    setElapsed(0);
    total.current = 0;
    track.current = { meters: 0 };
    setStatus('Manual entry');
  }
  function exit() {
    if (recording) pause('Paused');
    if (km || duration || recording) setConfirm(true);
    else close();
  }
  const distance = parseAmount(km || (kind === 'Other' ? '0' : ''));
  const minutes = gps || recording ? Math.round(elapsed / 1000) / 60 : parseAmount(duration);
  function save() {
    const activity = {
      id,
      time: Date.now(),
      kind,
      name,
      km: distance,
      minutes,
      source: gps ? ('gps' as const) : ('manual' as const),
    };
    try {
      update((s) => ({ ...s, training: logActivity(s.training, activity) }));
      close();
      notify('Activity saved to history');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check your activity details.');
    }
  }
  return (
    <Sheet visible title="Log activity" onClose={exit}>
      {confirm ? (
        <Stack>
          <Txt size={17} weight={700}>
            Discard this activity?
          </Txt>
          <Button label="Keep editing" onPress={() => setConfirm(false)} />
          <Button label="Discard activity" variant="danger" onPress={close} />
        </Stack>
      ) : (
        <>
          {plan && plannedSport === kind && (
            <Txt weight={600} color={t.accent}>
              Target · {planDetails[plan].detail} in {planDetails[plan].duration} min
            </Txt>
          )}
          <Row wrap gap={6}>
            {sports.map((s) => (
              <Chip
                key={s}
                label={s}
                selected={kind === s}
                onPress={() => {
                  if (name === kind || name === plan)
                    setName(s === plannedSport && plan ? plan : s);
                  setKind(s);
                }}
              />
            ))}
          </Row>
          <Field label="Activity name" value={name} maxLength={60} onChangeText={setName} />
          <Stack gap={12} style={{ borderRadius: 18, backgroundColor: t.soft, padding: 16 }}>
            <Row gap={8}>
              <MapPin size={18} color={t.ink} />
              <Txt weight={700}>Outdoor GPS</Txt>
            </Row>
            {(recording || gps) && (
              <Row wrap gap={16}>
                <Txt size={27} weight={800}>
                  {clock(elapsed / 1000)}
                </Txt>
                <Txt size={23} weight={700}>
                  {km || '0'} km
                </Txt>
              </Row>
            )}
            <Txt color={t.muted}>
              {status ||
                'Keep this screen open to measure distance. For pool swims, enter your totals manually.'}
            </Txt>
            {recording ? (
              <Button
                label="Pause GPS"
                icon={Pause}
                variant="lime"
                onPress={() => pause('Paused · Save your totals or resume.')}
              />
            ) : (
              <Button
                label={gps ? 'Resume GPS' : 'Start GPS'}
                icon={Play}
                onPress={start}
                disabled={!gps && (!!km || !!duration)}
              />
            )}
            {!recording && !gps && (!!km || !!duration) && (
              <Txt size={12} color={t.muted}>
                Clear both manual fields to start GPS.
              </Txt>
            )}
            <Row gap={6}>
              <ShieldCheck color={t.accent} size={16} />
              <Txt size={12} style={{ flex: 1 }} color={t.muted}>
                Precise locations are never saved.
              </Txt>
            </Row>
          </Stack>
          {!recording && (
            <>
              <Txt weight={700}>{gps ? 'Review totals' : 'Manual entry'}</Txt>
              {gps && (
                <Txt color={t.muted}>Editing a total switches this to a manual activity.</Txt>
              )}
              <Row gap={10}>
                <View style={{ flex: 1 }}>
                  <Field
                    keyboardType="decimal-pad"
                    label="Distance (km)"
                    placeholder={kind === 'Other' ? 'Optional' : '5.0'}
                    value={km}
                    onChangeText={(v) => {
                      switchToManual();
                      setKm(v);
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    keyboardType="decimal-pad"
                    label="Minutes"
                    placeholder="30"
                    value={duration}
                    onChangeText={(v) => {
                      switchToManual();
                      setDuration(v);
                    }}
                  />
                </View>
              </Row>
            </>
          )}
          {distance > 0 && minutes > 0 && Number.isFinite(minutes / distance) && (
            <Txt weight={600}>Average · {pace({ kind, km: distance, minutes })}</Txt>
          )}
          {error && <Txt color={t.danger}>{error}</Txt>}
          {!recording && <Button label="Save activity" variant="lime" onPress={save} />}
        </>
      )}
    </Sheet>
  );
}
