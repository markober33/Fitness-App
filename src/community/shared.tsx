import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { RefreshCw } from 'lucide-react-native';
import { useApp } from '../context';
import { IconButton, Txt, useTheme } from '../ui';

export function entryId() {
  if (Platform.OS !== 'web' || typeof globalThis.crypto?.randomUUID === 'function')
    return randomUUID();
  // Older browsers can provide the CSPRNG without the randomUUID helper.
  if (!globalThis.crypto?.getRandomValues) throw new Error('Use a secure browser to share.');
  const data = globalThis.crypto.getRandomValues(new Uint8Array(16));
  data[6] = (data[6] & 0x0f) | 0x40;
  data[8] = (data[8] & 0x3f) | 0x80;
  return Array.from(
    data,
    (byte, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const colors = ['#DEEDFE', '#D1F59A', '#FFE0CA', '#DCD6FC', '#F6D5DD'];
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();
  const index = (name.charCodeAt(0) || 0) % colors.length;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors[index],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt color="#191C20" weight={700} size={size < 38 ? 11 : 14}>
        {initials}
      </Txt>
    </View>
  );
}

export function since(time: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes + 'm ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago';
  return new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function useCommand() {
  const { notify } = useApp();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(task: () => Promise<void>, inline = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not complete this action. Try again.';
      if (inline) setError(message);
      else notify(message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error };
}

export function Refresh() {
  const { refresh, notify } = useApp();
  const { busy, run } = useCommand();
  const t = useTheme();
  return busy ? (
    <Txt size={12} color={t.muted}>
      Refreshing…
    </Txt>
  ) : (
    <IconButton
      icon={RefreshCw}
      label="Refresh community"
      onPress={() =>
        run(async () => {
          await refresh();
          notify('Community refreshed.');
        })
      }
    />
  );
}
