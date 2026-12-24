import { createContext, useContext } from 'react';
import type { AppState, Profile, Route } from './model';
import type { CommunityData, CommunityAction } from './community/domain';

export type AppContext = {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  userId: string;
  cloud: boolean;
  email: string;
  community: CommunityData;
  dispatch: (action: CommunityAction) => Promise<void>;
  refresh: () => Promise<void>;
  go: (route: Route, intent?: string) => void;
  route: Route;
  intent: string | null;
  clearIntent: () => void;
  notify: (message: string) => void;
  start: (profile: Profile) => void;
  onboard: () => void;
};
export const Context = createContext<AppContext | null>(null);
export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing application context');
  return value;
}
