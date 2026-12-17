import { create } from 'zustand';
import type { ZoneId } from '../data/zones';
import {
  apiClient,
  type ManagedCoreQuestion,
  type RunHistoryItem,
  type UserAccount,
} from '../services/apiClient';

import type { CharacterSkin } from '../engine/spriteManager';

export type ScreenId =
  | 'auth'
  | 'lobby'
  | 'zones'
  | 'arena'
  | 'lab'
  | 'leaderboard'
  | 'profile'
  | 'admin'
  | 'settings';

export type GravityPreset = 9.8 | 1.6 | -9.8;
export type FrictionPreset = 0.8 | 0.05;
export type MirrorAnglePreset = 30 | 45 | 60;

export interface AppSettings {
  muted: boolean;
  bgmVolume: number;
  sfxVolume: number;
  showFps: boolean;
  mobileControls: 'auto' | 'always' | 'off';
  controlScheme: 'wasd' | 'arrows';
  characterSkin: CharacterSkin;
}

export interface LevelProgressEntry {
  stars: number;
  bestTimeSec: number;
  minClones: number;
}

const SETTINGS_KEY = 'chrono-lab-settings-v1';
const PROGRESS_KEY = 'chrono-lab-progress-v1';
const USER_KEY = 'chrono-lab-active-user-v1';
const HISTORY_KEY = 'chrono-lab-run-history-v1';

const DEFAULT_SETTINGS: AppSettings = {
  muted: false,
  bgmVolume: 70,
  sfxVolume: 85,
  showFps: true,
  mobileControls: 'auto',
  controlScheme: 'wasd',
  characterSkin: 'Mask Dude',
};

const GUEST_USER: UserAccount = {
  id: 'guest-local',
  username: 'guest',
  displayName: 'Khách Du Hành',
  avatar: 'scientist',
  role: 'guest',
  createdAt: new Date().toISOString().slice(0, 10),
};

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function readRawLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function readSafeUser(): UserAccount {
  const parsed = readRawLS<Partial<UserAccount>>(USER_KEY, GUEST_USER);
  if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.username) {
    return GUEST_USER;
  }
  return {
    ...GUEST_USER,
    ...parsed,
  };
}

function readSafeProgress(): Record<string, LevelProgressEntry> {
  const raw = readRawLS<Record<string, Partial<LevelProgressEntry>>>(PROGRESS_KEY, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const normalized: Record<string, LevelProgressEntry> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v && typeof v === 'object') {
      normalized[k] = {
        stars: typeof v.stars === 'number' ? v.stars : 0,
        bestTimeSec: typeof v.bestTimeSec === 'number' ? v.bestTimeSec : 0,
        minClones: typeof v.minClones === 'number' ? v.minClones : 0,
      };
    }
  }
  return normalized;
}

function readSafeHistory(): RunHistoryItem[] {
  const raw = readRawLS<unknown>(HISTORY_KEY, []);
  return Array.isArray(raw) ? (raw as RunHistoryItem[]) : [];
}

function writeLS(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

interface AppState {
  screen: ScreenId;
  activeLevelId: string;
  activeChallengeCode: string | null;
  cssLandscape: boolean;
  settings: AppSettings;
  user: UserAccount;
  levelProgress: Record<string, LevelProgressEntry>;
  runHistory: RunHistoryItem[];
  customQuestions: ManagedCoreQuestion[];

  setScreen: (screen: ScreenId) => void;
  setCssLandscape: (enabled: boolean) => void;
  selectLevelOnMap: (levelId: string) => void;
  openLevel: (levelId: string, challengeCode?: string | null) => void;

  setUser: (user: UserAccount) => void;
  syncCloudData: () => Promise<void>;
  enterAsGuest: () => void;
  logoutToGuest: () => void;
  updateAvatar: (avatar: UserAccount['avatar']) => void;

  recordLevelCompletion: (payload: {
    levelId: string;
    levelCode: string;
    levelName: string;
    zoneId: ZoneId;
    stars: number;
    timeSec: number;
    clonesUsed: number;
    coreWrongAttempts: number;
  }) => void;

  upsertCustomQuestion: (q: ManagedCoreQuestion) => void;
  deleteCustomQuestion: (id: string) => void;

  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleMute: () => void;
}

const INITIAL_USER = readSafeUser();

export const useAppStore = create<AppState>((set, get) => ({
  screen: INITIAL_USER.role === 'guest' ? 'auth' : 'lobby',
  activeLevelId: 'm-1',
  activeChallengeCode: null,
  cssLandscape: false,
  settings: readLS(SETTINGS_KEY, DEFAULT_SETTINGS),
  user: INITIAL_USER,
  levelProgress: readSafeProgress(),
  runHistory: readSafeHistory(),
  customQuestions: apiClient.loadCustomQuestions(),

  setScreen: (screen) =>
    set((s) => ({
      screen,
      cssLandscape: screen === 'arena' || screen === 'lab' ? s.cssLandscape : false,
    })),
  setCssLandscape: (enabled) => set({ cssLandscape: enabled }),
  selectLevelOnMap: (levelId) => set({ activeLevelId: levelId }),
  openLevel: (levelId, challengeCode = null) =>
    set({ activeLevelId: levelId, activeChallengeCode: challengeCode, screen: 'arena' }),

  setUser: (user) => {
    writeLS(USER_KEY, user);
    set((s) => ({
      user,
      screen: s.screen === 'auth' ? 'lobby' : s.screen,
    }));
    void get().syncCloudData();
  },

  syncCloudData: async () => {
    const [cloudProgress, cloudQuestions] = await Promise.all([
      apiClient.fetchUserProgress(),
      apiClient.fetchCustomQuestions(),
    ]);

    set((state) => {
      let nextProgress = state.levelProgress;
      let nextHistory = state.runHistory;

      if (cloudProgress) {
        const merged = { ...state.levelProgress };
        for (const p of cloudProgress.progress) {
          const prev = merged[p.levelId];
          merged[p.levelId] = {
            stars: Math.max(prev?.stars ?? 0, p.stars),
            bestTimeSec: prev ? Math.min(prev.bestTimeSec, p.bestTimeSec) : p.bestTimeSec,
            minClones: prev ? Math.min(prev.minClones, p.minClones) : p.minClones,
          };
        }
        nextProgress = merged;
        writeLS(PROGRESS_KEY, nextProgress);

        if (cloudProgress.history.length > 0) {
          nextHistory = cloudProgress.history.slice(0, 15);
          writeLS(HISTORY_KEY, nextHistory);
        }
      }

      return {
        levelProgress: nextProgress,
        runHistory: nextHistory,
        customQuestions: cloudQuestions,
      };
    });
  },

  enterAsGuest: () => {
    apiClient.clearToken();
    writeLS(USER_KEY, GUEST_USER);
    set({ user: GUEST_USER, screen: 'lobby' });
  },

  logoutToGuest: () => {
    apiClient.clearToken();
    writeLS(USER_KEY, GUEST_USER);
    set({ user: GUEST_USER, screen: 'auth' });
  },

  updateAvatar: (avatar) =>
    set((state) => {
      const next = { ...state.user, avatar };
      writeLS(USER_KEY, next);
      void apiClient.updateAvatar(avatar);
      return { user: next };
    }),

  recordLevelCompletion: (payload) => {
    const state = get();
    const prev = state.levelProgress[payload.levelId];
    const roundedTime = Math.round(payload.timeSec * 10) / 10;

    const nextEntry: LevelProgressEntry = {
      stars: Math.max(prev?.stars ?? 0, payload.stars),
      bestTimeSec:
        prev?.bestTimeSec !== undefined
          ? Math.min(prev.bestTimeSec, roundedTime)
          : roundedTime,
      minClones:
        prev?.minClones !== undefined
          ? Math.min(prev.minClones, payload.clonesUsed)
          : payload.clonesUsed,
    };

    const nextProgress = { ...state.levelProgress, [payload.levelId]: nextEntry };
    writeLS(PROGRESS_KEY, nextProgress);

    const historyItem: RunHistoryItem = {
      id: `run-${Date.now()}`,
      levelId: payload.levelId,
      levelCode: payload.levelCode,
      levelName: payload.levelName,
      zoneId: payload.zoneId,
      stars: payload.stars,
      clonesUsed: payload.clonesUsed,
      timeSec: roundedTime,
      coreWrongAttempts: payload.coreWrongAttempts,
      completedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [historyItem, ...state.runHistory].slice(0, 15);
    writeLS(HISTORY_KEY, nextHistory);

    if (state.activeChallengeCode) {
      void apiClient.submitChallengeResult(state.activeChallengeCode, state.user, {
        timeSec: roundedTime,
        clonesUsed: payload.clonesUsed,
        stars: payload.stars,
      });
    }

    void apiClient.saveProgress({
      ...payload,
      timeSec: roundedTime,
    });

    set({ levelProgress: nextProgress, runHistory: nextHistory });
  },

  upsertCustomQuestion: (q) =>
    set((state) => {
      const exists = state.customQuestions.some((item) => item.id === q.id);
      const next = exists
        ? state.customQuestions.map((item) => (item.id === q.id ? q : item))
        : [q, ...state.customQuestions];
      apiClient.saveCustomQuestions(next);
      void apiClient.upsertCustomQuestionRemote(q);
      return { customQuestions: next };
    }),

  deleteCustomQuestion: (id) =>
    set((state) => {
      const next = state.customQuestions.filter((item) => item.id !== id);
      apiClient.saveCustomQuestions(next);
      void apiClient.deleteCustomQuestionRemote(id);
      return { customQuestions: next };
    }),

  updateSettings: (patch) =>
    set((state) => {
      const next = { ...state.settings, ...patch };
      writeLS(SETTINGS_KEY, next);
      return { settings: next };
    }),

  toggleMute: () =>
    set((state) => {
      const next = { ...state.settings, muted: !state.settings.muted };
      writeLS(SETTINGS_KEY, next);
      return { settings: next };
    }),
}));
