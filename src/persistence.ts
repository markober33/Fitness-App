import { assertSnapshot, demo, type AppState } from './model';
import {
  demoCommunity,
  reduceCommunity,
  scoreUpdates,
  type CommunityData,
} from './community/domain';

export type LocalData = { state: AppState; community: CommunityData };
export type Store = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

export const storageKey = 'formbrio.local.v1';
export function syncLocal(state: AppState, community: CommunityData) {
  return scoreUpdates('me', state, community).reduce(
    (c, a) => reduceCommunity(c, 'me', a),
    community,
  );
}
export async function restore(store: Store): Promise<LocalData> {
  const text = await store.getItem(storageKey);
  const data: LocalData = text
    ? JSON.parse(text)
    : { state: demo(), community: demoCommunity('me') };
  assertSnapshot(data.state);
  return { state: data.state, community: syncLocal(data.state, data.community) };
}

// Serialize mutations, including retries after failures. A rejected operation
// remains visible to its caller without poisoning subsequent operations.
export function serial() {
  let tail = Promise.resolve();
  return (job: () => Promise<void>) => {
    const result = tail.then(job);
    tail = result.catch(() => undefined);
    return result;
  };
}
