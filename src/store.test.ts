import AsyncStorage from '@react-native-async-storage/async-storage';
import { readSnapshot, writeSnapshot } from './cloud';
import { readCommunity, writeCommunity } from './cloud/social';
import { emptyCommunity } from './community/domain';
import { AthleteStore } from './store';
import { fresh } from './model';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));
jest.mock('./cloud', () => ({ readSnapshot: jest.fn(), writeSnapshot: jest.fn() }));
jest.mock('./cloud/social', () => ({ readCommunity: jest.fn(), writeCommunity: jest.fn() }), {
  virtual: true,
});
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(readCommunity).mockResolvedValue(emptyCommunity());
});

test('a new hosted account never imports sample logs or accesses local storage', async () => {
  const store = new AthleteStore({ id: 'one', email: 'one@example.org' });
  jest.mocked(readSnapshot).mockResolvedValue(null);
  jest.mocked(writeSnapshot).mockResolvedValueOnce(1).mockResolvedValueOnce(2);
  await store.load();
  expect(store.get().firstRun).toBe(true);
  expect(writeCommunity).not.toHaveBeenCalled();
  store.start(fresh().profile);
  store.update((state) => ({ ...state, profile: { ...state.profile, name: 'Pace' } }));
  await store.refresh();
  expect(writeSnapshot).toHaveBeenLastCalledWith('one', store.get().state, 1);
  expect(AsyncStorage.getItem).not.toHaveBeenCalled();
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  expect(store.get().state.meals).toHaveLength(0);
});
test('failed save surfaces an error, retry preserves the loaded revision', async () => {
  const store = new AthleteStore({ id: 'two', email: 'two@example.org' });
  jest.mocked(readSnapshot).mockResolvedValue({ data: fresh(), revision: 4 });
  jest.mocked(writeSnapshot).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(5);
  await store.load();
  store.update((state) => ({ ...state, profile: { ...state.profile, target: 6 } }));
  await store.refresh();
  expect(store.get().error).toBe('offline');
  store.retry();
  await store.refresh();
  expect(store.get().error).toBe('');
  expect(writeSnapshot).toHaveBeenLastCalledWith('two', store.get().state, 4);
});
test('starting fresh replaces example content and retires demo connections', async () => {
  const store = new AthleteStore(null);
  await store.load();
  expect(store.get().state.sample).toBe(true);
  store.start(fresh().profile);
  await store.refresh();
  expect(store.get().community.people.map((p) => p.name)).toEqual(['Athlete']);
  expect(store.get().state.sample).toBe(false);
  expect(store.get().community.messages).toEqual([]);
  expect(writeSnapshot).not.toHaveBeenCalled();
});
