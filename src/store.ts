import AsyncStorage from '@react-native-async-storage/async-storage';
import { assertSnapshot, fresh, type AppState, type Profile } from './model';
import {
  emptyCommunity,
  reduceCommunity,
  scoreUpdates,
  type CommunityAction,
  type CommunityData,
} from './community/domain';
import { type Account, readSnapshot, writeSnapshot } from './cloud';
import { readCommunity, writeCommunity } from './cloud/social';
import { restore, serial, storageKey, syncLocal } from './persistence';

export type Data = {
  state: AppState;
  community: CommunityData;
  error: string;
  pending: boolean;
  firstRun: boolean;
};
export const problem = (e: unknown) =>
  e instanceof Error ? e.message : 'Unable to save changes. Please try again.';

export class AthleteStore {
  private queue = serial();
  private listeners = new Set<() => void>();
  private revision = 0;
  private changes = 0;
  private data: Data = {
    state: fresh(),
    community: emptyCommunity(),
    firstRun: false,
    pending: false,
    error: '',
  };
  constructor(readonly account: Account | null) {}
  get = () => this.data;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  private patch(fields: Partial<Data>) {
    this.data = { ...this.data, ...fields };
    this.listeners.forEach((f) => f());
  }
  async load() {
    if (this.account) {
      const saved = await readSnapshot<AppState>(this.account.id);
      if (saved) assertSnapshot(saved.data);
      this.revision = saved?.revision ?? 0;
      this.patch({
        state: saved?.data ?? fresh(),
        community: await readCommunity(),
        firstRun: !saved,
      });
      if (saved) await this.publish(saved.data);
    } else {
      const local = await restore(AsyncStorage);
      this.patch(local);
      await AsyncStorage.setItem(storageKey, JSON.stringify(local));
    }
  }
  private async publish(state: AppState) {
    if (!this.account) return;
    const actions = scoreUpdates(this.account.id, state, this.data.community);
    for (const a of actions) await writeCommunity(a);
    if (actions.length) this.patch({ community: await readCommunity() });
  }
  private save() {
    const { state, community } = this.data;
    const op = ++this.changes;
    this.patch({ pending: true });
    return this.queue(async () => {
      try {
        if (this.account) {
          this.revision = await writeSnapshot(this.account.id, state, this.revision);
          await this.publish(state);
        } else {
          await AsyncStorage.setItem(storageKey, JSON.stringify({ state, community }));
        }
        if (op === this.changes) this.patch({ error: '', pending: false });
      } catch (e) {
        if (op === this.changes) this.patch({ error: problem(e), pending: false });
        throw e;
      }
    });
  }
  retry = () => {
    void this.save().catch(() => undefined);
  };
  update = (fn: (current: AppState) => AppState) => {
    const state = fn(this.data.state);
    const community = this.account ? this.data.community : syncLocal(state, this.data.community);
    this.patch({ state, community });
    this.retry();
  };
  start = (profile: Profile) => {
    if (!this.account) this.patch({ community: emptyCommunity() });
    this.patch({ firstRun: false });
    this.update(() => fresh(profile));
  };
  refresh = () =>
    this.queue(async () => {
      if (this.account) this.patch({ community: await readCommunity() });
      else this.patch({ community: syncLocal(this.data.state, this.data.community) });
    });
  dispatch = async (action: CommunityAction) => {
    if (this.account) {
      await this.queue(async () => {
        await writeCommunity(action);
        this.patch({ community: await readCommunity() });
      });
    } else {
      const community = reduceCommunity(this.data.community, 'me', action);
      this.patch({ community });
      await this.save();
    }
  };
}
