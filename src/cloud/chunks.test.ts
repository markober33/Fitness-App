import { chunkedStorage } from './chunks';

function vault() {
  const rows = new Map<string, string>();
  let writesLeft = Infinity;
  let revision = 0;
  const storage = chunkedStorage(
    {
      async getItem(key) {
        return rows.get(key) ?? null;
      },
      async setItem(key, value) {
        if (--writesLeft < 0) throw new Error('Full');
        rows.set(key, value);
      },
      async removeItem(key) {
        rows.delete(key);
      },
    },
    () => String(++revision),
  );
  return {
    rows,
    storage,
    failAfter: (n: number) => {
      writesLeft = n;
    },
  };
}

test('native session storage splits long Unicode values and erases old generations', async () => {
  const { storage, rows } = vault();
  expect(await storage.getItem('auth')).toBeNull();
  const original = 'R🌎'.repeat(500);
  await storage.setItem('auth', original);
  expect(Math.max(...Array.from(rows.values(), (value) => value.length))).toBeLessThan(2048);
  expect(await storage.getItem('auth')).toBe(original);
  await storage.setItem('auth', 'updated');
  expect(await storage.getItem('auth')).toBe('updated');
  expect(rows.size).toBe(2);
  await storage.removeItem('auth');
  expect(rows.size).toBe(0);
});
test('failed secure writes preserve prior session, unreadable chunks never create partial sessions', async () => {
  const { storage, rows, failAfter } = vault();
  await storage.setItem('auth', 'old');
  failAfter(2);
  await expect(storage.setItem('auth', 'x'.repeat(4000))).rejects.toThrow('Full');
  expect(await storage.getItem('auth')).toBe('old');
  expect(rows.size).toBe(2);
  rows.delete('auth.1.0');
  expect(await storage.getItem('auth')).toBeNull();
});
