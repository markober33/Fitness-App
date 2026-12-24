import { useState } from 'react';
import { Platform, Share, Switch } from 'react-native';
import {
  ArrowUpRight,
  ChevronRight,
  LockKeyhole,
  Mail,
  PanelTop,
  Settings2,
  Share2,
  UserRoundPlus,
} from 'lucide-react-native';
import { brand, goals, levels, fresh, profileError, type Profile as Athlete } from './model';
import { useApp } from './context';
import {
  Button,
  Card,
  Chip,
  Field,
  Heading,
  Row,
  Sheet,
  Stack,
  Tap,
  Txt,
  useTheme,
  useWide,
} from './ui';
import { Avatar } from './Identity';
import { cloudEnabled, signIn, signOut, signUp } from './cloud';
import { problem } from './store';
import { Customize } from './Home';

function Preferences({
  value: p,
  onChange,
}: {
  value: Athlete;
  onChange: (value: Athlete) => void;
}) {
  const t = useTheme();
  return (
    <>
      <Field
        label="Display name"
        autoCapitalize="words"
        value={p.name}
        placeholder="Your name"
        maxLength={48}
        onChangeText={(name) => onChange({ ...p, name })}
      />
      <Stack gap={8}>
        <Txt weight={600}>Main goal</Txt>
        <Row wrap gap={6}>
          {goals.map((goal) => (
            <Chip
              label={goal}
              key={goal}
              selected={p.goal === goal}
              onPress={() => onChange({ ...p, goal })}
            />
          ))}
        </Row>
      </Stack>
      <Stack gap={8}>
        <Txt weight={600}>Experience</Txt>
        <Row wrap gap={6}>
          {levels.map((level) => (
            <Chip
              label={level}
              key={level}
              selected={p.level === level}
              onPress={() => onChange({ ...p, level })}
            />
          ))}
        </Row>
      </Stack>
      <Stack gap={8}>
        <Txt weight={600}>Active days per week</Txt>
        <Row wrap gap={6}>
          {[1, 2, 3, 4, 5, 6, 7].map((target) => (
            <Chip
              key={target}
              label={String(target)}
              selected={p.target === target}
              onPress={() => onChange({ ...p, target })}
            />
          ))}
        </Row>
      </Stack>
      <Field
        value={p.calories ? String(p.calories) : ''}
        label="Daily energy target (kcal)"
        keyboardType="number-pad"
        maxLength={5}
        onChangeText={(raw) => {
          if (/^\d*$/.test(raw)) onChange({ ...p, calories: Number(raw) });
        }}
      />
      <Txt size={12} color={t.muted}>
        This is an editable tracking goal. Choose your own target based on your needs.
      </Txt>
    </>
  );
}
export function Onboarding({ required, onClose }: { required: boolean; onClose: () => void }) {
  const { start, cloud } = useApp();
  const t = useTheme();
  const [p, set] = useState({ ...fresh().profile, name: '' });
  const [review, setReview] = useState(false);
  const [error, fail] = useState('');
  return (
    <Sheet
      title={review ? 'Ready to train?' : 'Make ' + brand + ' yours'}
      visible
      onClose={
        required
          ? () => {
              void signOut().catch((e) => fail(problem(e)));
            }
          : onClose
      }
    >
      {!review ? (
        <>
          <Txt color={t.muted}>Set your pace. Your dashboard and weekly plan will follow.</Txt>
          <Preferences value={p} onChange={set} />
          {error && <Txt color={t.danger}>{error}</Txt>}
          <Button
            label="Continue"
            onPress={() => {
              const error = profileError(p);
              if (error) fail(error);
              else {
                fail('');
                setReview(true);
              }
            }}
          />
        </>
      ) : (
        <>
          <Heading
            title={p.name.trim()}
            subtitle={p.goal + ' · ' + p.level + ' · ' + p.target + ' days per week'}
          />
          <Row>
            <LockKeyhole size={22} color={t.accent} />
            <Txt style={{ flex: 1 }}>
              Your training and health logs start private. Competition is off. You choose what to
              post.
            </Txt>
          </Row>
          <Txt color={t.muted}>
            {cloud
              ? 'Your display name is visible to signed-in athletes. This profile syncs with your account.'
              : 'This replaces the entire local demo, including changes, posts and uploads. Your new logs will stay on this device. Clearing app or browser data will remove them.'}
          </Txt>
          <Button
            label={cloud ? 'Create my profile' : 'Replace demo and start'}
            variant="lime"
            onPress={() => start({ ...p, name: p.name.trim() })}
          />
          <Button label="Back to goals" variant="soft" onPress={() => setReview(false)} />
        </>
      )}
    </Sheet>
  );
}
function Account() {
  const { cloud, email, notify, state } = useApp();
  const t = useTheme();
  const [mode, setMode] = useState<'Sign in' | 'Sign up' | null>(null);
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  async function submit() {
    setBusy(true);
    fail('');
    try {
      if (cloud) {
        await signOut();
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(address.trim()) || password.length < 8)
        throw new Error('Enter your email and a password with at least eight characters.');
      if (mode === 'Sign up') {
        if (!(await signUp(address, password))) {
          setPassword('');
          setMode(null);
          notify('Check your email to confirm your account, then sign in.');
        }
      } else await signIn(address, password);
    } catch (e) {
      fail(problem(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Heading
        title={cloud ? 'Cloud account' : state.sample ? 'Demo profile' : 'Local profile'}
        subtitle={
          cloud
            ? email
            : state.sample
              ? 'Explore example logs or replace them with your own data.'
              : 'Your logs stay on this device. Clearing its storage will erase them.'
        }
      />
      {cloud ? (
        <>
          <Button disabled={busy} label="Sign out" variant="outline" onPress={submit} />
          {error && <Txt color={t.danger}>{error}</Txt>}
        </>
      ) : cloudEnabled ? (
        <>
          <Row wrap>
            <Button label="Sign in" icon={Mail} onPress={() => setMode('Sign in')} />
            <Button label="Sign up" variant="soft" onPress={() => setMode('Sign up')} />
          </Row>
          <Sheet
            visible={!!mode}
            title={mode ?? 'Account'}
            onClose={() => {
              setMode(null);
              fail('');
              setPassword('');
            }}
          >
            <Txt color={t.muted}>
              Cloud data is separate from your local profile. Your local data will remain on this
              device.
            </Txt>
            <Field
              label="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              value={address}
              onChangeText={setAddress}
            />
            <Field label="Password" secureTextEntry value={password} onChangeText={setPassword} />
            {error && <Txt color={t.danger}>{error}</Txt>}
            <Button
              disabled={busy}
              label={busy ? 'Working…' : (mode ?? 'Submit')}
              onPress={submit}
            />
          </Sheet>
        </>
      ) : (
        <Txt color={t.muted} size={13}>
          This build uses device storage. Cloud accounts require a configured Supabase connection.
        </Txt>
      )}
    </Card>
  );
}
function Privacy() {
  const {
    state: { profile: p },
    update,
  } = useApp();
  const t = useTheme();
  const [edit, setEdit] = useState<Athlete | null>(null);
  const patch = (values: Partial<Athlete>) =>
    update((s) => ({ ...s, profile: { ...s.profile, ...values } }));
  return (
    <Card>
      <Heading
        title="Privacy and sharing"
        subtitle="Health readings stay private. GPS coordinates are discarded after tracking."
      />
      <Txt weight={600}>Default post audience</Txt>
      <Row wrap>
        {(['private', 'friends', 'public'] as const).map((a) => (
          <Chip
            label={a === 'private' ? 'Ask each time' : a === 'public' ? 'Public' : 'Friends'}
            key={a}
            selected={p.audience === a}
            onPress={() => patch({ audience: a })}
          />
        ))}
      </Row>
      <Row>
        <Stack gap={3} style={{ flex: 1 }}>
          <Txt weight={600}>Competition</Txt>
          <Txt size={13} color={t.muted}>
            Publish your rating and challenge progress. Opting out removes enrollments.
          </Txt>
        </Stack>
        <Switch
          accessibilityLabel="Competition"
          value={p.compete}
          onValueChange={(compete) => patch({ compete, shareRegion: false })}
        />
      </Row>
      {p.compete && (
        <>
          <Row>
            <Stack gap={3} style={{ flex: 1 }}>
              <Txt weight={600}>Share region</Txt>
              <Txt size={13} color={t.muted}>
                Show the places you enter on your athlete profile for regional rankings.
              </Txt>
            </Stack>
            <Switch
              accessibilityLabel="Share region"
              value={p.shareRegion}
              onValueChange={(v) => (v ? setEdit(p) : patch({ shareRegion: false }))}
            />
          </Row>
          <Tap label="Edit region" onPress={() => setEdit(p)}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt color={t.muted} style={{ flex: 1 }}>
                {[p.city, p.county, p.state, p.country].filter(Boolean).join(', ') ||
                  'Enter your region'}
              </Txt>
              <ChevronRight size={18} color={t.muted} />
            </Row>
          </Tap>
        </>
      )}
      {edit && (
        <Sheet visible title="Regional rankings" onClose={() => setEdit(null)}>
          <Txt>
            Only enter places you’re comfortable making visible to other athletes. Leave finer
            details blank to compete more broadly.
          </Txt>
          {(['city', 'county', 'state', 'country'] as const).map((k) => (
            <Field
              key={k}
              label={k[0].toUpperCase() + k.slice(1)}
              value={edit[k]}
              maxLength={64}
              onChangeText={(value) => setEdit({ ...edit, [k]: value })}
            />
          ))}
          <Button
            label="Save and share region"
            disabled={!edit.country.trim()}
            onPress={() => {
              patch({
                shareRegion: true,
                city: edit.city.trim(),
                county: edit.county.trim(),
                state: edit.state.trim(),
                country: edit.country.trim(),
              });
              setEdit(null);
            }}
          />
        </Sheet>
      )}
    </Card>
  );
}
function Invite() {
  const { go, notify } = useApp();
  const [fallback, show] = useState(false);
  const base = Platform.OS === 'web' ? window.location.origin : process.env.EXPO_PUBLIC_WEB_URL;
  const url = base?.replace(/\/$/, '') + '/welcome?ref=athlete';
  async function share() {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(url);
        notify('Invite link copied.');
      } else await Share.share({ message: 'Try ' + brand + ' with me. ' + url });
    } catch {
      show(true);
    }
  }
  return (
    <Card>
      <Heading
        title="Train together"
        subtitle="Share the public preview without exposing your profile or logs."
      />
      <Row wrap>
        <Button
          small
          icon={ArrowUpRight}
          label={'About ' + brand}
          onPress={() => go('welcome')}
          variant="soft"
        />
        {base && (
          <Button
            small
            icon={Share2}
            label={Platform.OS === 'web' ? 'Copy invite link' : 'Invite a friend'}
            onPress={share}
          />
        )}
      </Row>
      {fallback && <Txt selectable>{url}</Txt>}
    </Card>
  );
}
export function Profile() {
  const { state, update, notify, onboard } = useApp();
  const t = useTheme();
  const wide = useWide();
  const [edit, setEdit] = useState<Athlete | null>(null);
  const [custom, setCustom] = useState(false);
  const [error, fail] = useState('');
  const p = state.profile;
  return (
    <Stack gap={18} style={{ flexDirection: wide ? 'row' : 'column' }}>
      <Stack style={wide ? { flex: 1 } : undefined} gap={18}>
        <Card>
          <Row gap={14}>
            <Avatar size={62} />
            <Heading title={p.name} subtitle={p.level + ' · ' + p.goal} />
          </Row>
          <Txt color={t.muted}>
            {p.target} active days a week · {p.calories} kcal a day
          </Txt>
          <Row wrap>
            <Button
              icon={Settings2}
              label="Edit profile"
              onPress={() => {
                setEdit(p);
                fail('');
              }}
            />
            {state.sample && (
              <Button
                variant="lime"
                label="Set up my profile"
                icon={UserRoundPlus}
                onPress={onboard}
              />
            )}
          </Row>
        </Card>
        <Card>
          <Heading title="Appearance" />
          <Row wrap>
            {(['light', 'dark', 'system'] as const).map((theme) => (
              <Chip
                key={theme}
                selected={theme === p.theme}
                label={theme[0].toUpperCase() + theme.slice(1)}
                onPress={() => update((s) => ({ ...s, profile: { ...s.profile, theme } }))}
              />
            ))}
          </Row>
          <Button
            label="Customize home"
            icon={PanelTop}
            variant="soft"
            onPress={() => setCustom(true)}
          />
        </Card>
        <Account />
      </Stack>
      <Stack style={wide ? { flex: 1 } : undefined} gap={18}>
        <Privacy />
        <Invite />
      </Stack>
      {edit && (
        <Sheet visible title="Edit profile" onClose={() => setEdit(null)}>
          <Preferences value={edit} onChange={setEdit} />
          {error && <Txt color={t.danger}>{error}</Txt>}
          <Button
            label="Save profile"
            onPress={() => {
              const msg = profileError(edit);
              if (msg) return fail(msg);
              update((s) => ({ ...s, profile: { ...edit, name: edit.name.trim() } }));
              setEdit(null);
              notify('Profile updated.');
            }}
          />
        </Sheet>
      )}
      <Customize visible={custom} onClose={() => setCustom(false)} />
    </Stack>
  );
}
