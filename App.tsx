import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { getAccount, onAccountChange, signOut, type Account } from './src/cloud';
import { AthleteStore, problem } from './src/store';
import { Context } from './src/context';
import { nativeRoute, routes, type Route, type Profile, brand } from './src/model';
import { Button, Txt, Theme, dark, light } from './src/ui';
import { Shell } from './src/Shell';
import { Onboarding } from './src/Profile';
import { clearLocalMedia } from './src/community/media';
import { Landing } from './src/Landing';

const web = Platform.OS === 'web';
function readPath(): Route {
  if (!web) return 'home';
  return routes.find((r) => '/' + r === window.location.pathname.replace(/\/$/, '')) ?? 'home';
}

function Application({ store, reload }: { store: AthleteStore; reload: () => void }) {
  const { state, community, error, pending, firstRun } = useSyncExternalStore(
    store.subscribe,
    store.get,
  );
  const scheme = useColorScheme();
  const t =
    (state.profile.theme === 'system' ? scheme : state.profile.theme) === 'dark' ? dark : light;
  const [route, setRoute] = useState<Route>(readPath);
  const [intent, setIntent] = useState<string | null>(null);
  const [toast, notify] = useState('');
  const [setup, setSetup] = useState(firstRun);
  const go = useCallback((dest: Route, action?: string) => {
    if (web && readPath() !== dest)
      window.history.pushState(null, '', dest === 'home' ? '/' : '/' + dest);
    setRoute(dest);
    setIntent(action ?? null);
  }, []);
  const clearIntent = useCallback(() => setIntent(null), []);
  useEffect(() => {
    if (web) return;
    let live = true;
    const handle = ({ url }: { url: string }) => {
      const route = nativeRoute(url);
      if (live && route) go(route);
    };
    const listener = Linking.addEventListener('url', handle);
    void Linking.getInitialURL()
      .then((url) => {
        if (url) handle({ url });
      })
      .catch(() => {
        if (live) notify('Unable to open this link.');
      });
    return () => {
      live = false;
      listener.remove();
    };
  }, [go]);
  useEffect(() => {
    if (web) {
      const pop = () => {
        setRoute(readPath());
        setIntent(null);
      };
      window.addEventListener('popstate', pop);
      return () => window.removeEventListener('popstate', pop);
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route === 'home') return false;
      go('home');
      return true;
    });
    return () => sub.remove();
  }, [go, route]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => notify(''), 3200);
    return () => clearTimeout(timeout);
  }, [toast]);
  useEffect(() => {
    if (web)
      document.title =
        route === 'welcome'
          ? brand + ' | Lift, run and recover together'
          : brand + ' · ' + route[0].toUpperCase() + route.slice(1);
  }, [route]);
  function start(profile: Profile) {
    store.start(profile);
    if (!store.account)
      void clearLocalMedia().catch(() =>
        notify('Could not clear local attachments. Check device storage.'),
      );
    go('home');
    setSetup(false);
  }
  return (
    <Theme.Provider value={t}>
      <Context.Provider
        value={{
          state,
          update: store.update,
          userId: store.account?.id ?? 'me',
          email: store.account?.email ?? '',
          cloud: !!store.account,
          community,
          dispatch: store.dispatch,
          refresh: store.refresh,
          route,
          go,
          intent,
          clearIntent,
          notify,
          start,
          onboard: () => setSetup(true),
        }}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
          <StatusBar style={t.dark ? 'light' : 'dark'} />
          {route === 'welcome' ? (
            <Landing />
          ) : (
            <Shell error={error} retry={store.retry} pending={pending} reload={reload} />
          )}
          {setup && <Onboarding required={firstRun} onClose={() => setSetup(false)} />}
          {toast ? (
            <View
              accessibilityLiveRegion="polite"
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                bottom: 100,
                alignSelf: 'center',
                borderRadius: 18,
                paddingHorizontal: 18,
                paddingVertical: 12,
                maxWidth: '90%',
                backgroundColor: t.ink,
              }}
            >
              <Txt weight={600} color={t.card}>
                {toast}
              </Txt>
            </View>
          ) : null}
        </SafeAreaView>
      </Context.Provider>
    </Theme.Provider>
  );
}

export default function App() {
  const [fonts, fontError] = useFonts({
    InterRegular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
    InterMedium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    InterSemi: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
    InterBold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
    InterExtra: require('@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf'),
  });
  const [store, setStore] = useState<AthleteStore>();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const reload = () => setAttempt((a) => a + 1);
  useEffect(() => {
    let alive = true;
    let active: AthleteStore | undefined;
    let unsubscribe = () => {};
    setError('');
    setStore(undefined);
    function open(account: Account | null) {
      if (!alive || (active && active.account?.id === account?.id)) return;
      const current = new AthleteStore(account);
      active = current;
      setStore(undefined);
      setError('');
      void current
        .load()
        .then(() => {
          if (alive && active === current) setStore(current);
        })
        .catch((e) => {
          if (alive && active === current) setError(problem(e));
        });
    }
    getAccount()
      .then((a) => {
        if (!alive) return;
        open(a);
        unsubscribe = onAccountChange(open);
      })
      .catch((e) => {
        if (alive) setError(problem(e));
      });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [attempt]);
  return (
    <SafeAreaProvider>
      {store && (fonts || fontError) ? (
        <Application key={store.account?.id ?? 'local'} store={store} reload={reload} />
      ) : (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: light.bg,
            gap: 16,
            padding: 24,
          }}
        >
          {error ? (
            <>
              <Txt size={20} weight={700}>
                Couldn’t open {brand}
              </Txt>
              <Txt>{error}</Txt>
              <Button label="Retry" onPress={reload} />
              {/account|sign in|connection/i.test(error) && (
                <Button
                  variant="soft"
                  label="Sign out"
                  onPress={() => void signOut().catch((e) => setError(problem(e)))}
                />
              )}
            </>
          ) : (
            <ActivityIndicator accessibilityLabel="Loading athlete" color={light.ink} />
          )}
        </View>
      )}
    </SafeAreaProvider>
  );
}
