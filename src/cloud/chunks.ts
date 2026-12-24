// Native keychain values can be limited to 2048 bytes. Use ASCII chunks
// with a small, last-written manifest so interruption cannot publish half
// a session. The backing store must be encrypted (SecureStore on device).
type Vault = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};
type Manifest = { version: string; count: number };

export function chunkedStorage(vault: Vault, newVersion: () => string): Vault {
  async function readKeys(key: string) {
    const raw = await vault.getItem(key);
    if (!raw) return [];
    const { version, count }: Manifest = JSON.parse(raw);
    if (!Number.isInteger(count) || count < 1 || count > 256 || !/^[a-z0-9-]+$/i.test(version)) {
      throw new Error('Your saved session cannot be read. Sign in again.');
    }
    return Array.from({ length: count }, (_, i) => key + '.' + version + '.' + i);
  }
  async function clean(keys: string[]) {
    await Promise.all(keys.map((name) => vault.removeItem(name)));
  }
  return {
    async getItem(key) {
      const keys = await readKeys(key);
      if (!keys.length) return null;
      const chunks = await Promise.all(keys.map((name) => vault.getItem(name)));
      if (chunks.includes(null)) return null;
      return decodeURIComponent(chunks.join(''));
    },
    async setItem(key, value) {
      const old = await readKeys(key);
      const encoded = encodeURIComponent(value);
      const count = Math.max(1, Math.ceil(encoded.length / 1750));
      if (count > 256) throw new Error('Your session is too large to store securely.');
      const version = newVersion();
      const written: string[] = [];
      try {
        for (let i = 0; i < count; i++) {
          const name = key + '.' + version + '.' + i;
          await vault.setItem(name, encoded.slice(i * 1750, (i + 1) * 1750));
          written.push(name);
        }
        await vault.setItem(key, JSON.stringify({ version, count }));
      } catch (error) {
        await clean(written);
        throw error;
      }
      await clean(old);
    },
    async removeItem(key) {
      const keys = await readKeys(key);
      await vault.removeItem(key);
      await clean(keys);
    },
  };
}
