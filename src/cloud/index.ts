import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import type { Database } from './database';
import { chunkedStorage } from './chunks';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = (
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
)?.trim();
export const cloudEnabled = Boolean(url && key);
let client: SupabaseClient<Database> | undefined;
export function cloud() {
  if (!url || !key) throw new Error('Connect a Supabase project to use cloud accounts.');
  if (!client) {
    const storage =
      Platform.OS === 'web'
        ? undefined
        : chunkedStorage(
            {
              getItem: SecureStore.getItemAsync,
              setItem: (name, value) =>
                SecureStore.setItemAsync(name, value, {
                  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
                }),
              removeItem: SecureStore.deleteItemAsync,
            },
            randomUUID,
          );
    client = createClient<Database>(url, key, {
      auth: { storage, persistSession: true, detectSessionInUrl: false, autoRefreshToken: true },
    });
  }
  return client;
}

export type Account = { id: string; email: string };
function account(session: Session | null): Account | null {
  return session ? { id: session.user.id, email: session.user.email ?? '' } : null;
}

export async function getAccount(): Promise<Account | null> {
  if (!cloudEnabled) return null;
  const { data, error } = await cloud().auth.getSession();
  if (error) throw error;
  return account(data.session);
}

export function onAccountChange(callback: (account: Account | null) => void) {
  if (!cloudEnabled) return () => undefined;
  const auth = cloud().auth;
  const {
    data: { subscription },
  } = auth.onAuthStateChange((_event, session) => callback(account(session)));
  const lifecycle =
    Platform.OS === 'web'
      ? null
      : AppState.addEventListener('change', (state) => {
          if (state === 'active') void auth.startAutoRefresh();
          else void auth.stopAutoRefresh();
        });
  return () => {
    subscription.unsubscribe();
    lifecycle?.remove();
  };
}

export async function signIn(email: string, password: string): Promise<Account> {
  const { data, error } = await cloud().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  const user = account(data.session);
  if (!user) throw new Error('Sign in again to get a new session.');
  return user;
}

export async function signUp(email: string, password: string): Promise<Account | null> {
  const { data, error } = await cloud().auth.signUp({ email: email.trim(), password });
  if (error) throw error;
  // Projects with email confirmation enabled return no session yet.
  return account(data.session);
}

export async function signOut(): Promise<void> {
  const { error } = await cloud().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export class SnapshotConflict extends Error {
  constructor() {
    super('Another device saved a newer version. Reload before saving again.');
    this.name = 'SnapshotConflict';
  }
}

export async function readSnapshot<T>(
  accountId: string,
): Promise<{ data: T; revision: number } | null> {
  const { data, error } = await cloud()
    .from('athlete_snapshots')
    .select('payload,revision')
    .eq('athlete_id', accountId)
    .maybeSingle();
  if (error)
    throw new Error('Could not load your private data. Check your connection and try again.');
  if (!data) return null;
  if (
    !data.payload ||
    typeof data.payload !== 'object' ||
    Array.isArray(data.payload) ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < 1
  ) {
    throw new Error('Your saved profile could not be read. Your data was left intact.');
  }
  // The app checks its version-specific schema before rendering.
  return { data: data.payload as T, revision: data.revision };
}

export async function writeSnapshot<T>(
  accountId: string,
  data: T,
  expectedRevision: number,
): Promise<number> {
  const result = await cloud().rpc('save_snapshot', {
    account_id: accountId,
    snapshot: data,
    expected_revision: expectedRevision,
  });
  if (result.error?.code === 'PT409') throw new SnapshotConflict();
  if (result.error?.code === '23514')
    throw new Error('Your profile is invalid or exceeds the 16 MiB limit.');
  if (result.error || result.data !== expectedRevision + 1)
    throw new Error('Could not save your private data. Check your connection and try again.');
  return result.data;
}
