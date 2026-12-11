import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';

export type Decision = 'like' | 'pass';

export type SavedCombination = {
  id: string;
  first: string;
  middle: string;
  middle2?: string;
  last?: string;
  score: number;
  createdAt: number;
};

type HistoryEntry = { id: string; previous: Decision | undefined };

type InteractionsState = {
  /** Swipe decisions by name id. Synced to the cloud in Phase 2 for partner matching. */
  decisions: Record<string, Decision>;
  /** Hearted names, in the user's ranked order (index 0 = top pick). */
  favorites: string[];
  /** Final shortlist (subset of favorites/likes). */
  shortlist: string[];
  combinations: SavedCombination[];
  history: HistoryEntry[];

  decide: (id: string, decision: Decision) => void;
  undo: () => string | null;
  toggleFavorite: (id: string) => boolean;
  moveFavorite: (id: string, direction: -1 | 1) => void;
  toggleShortlist: (id: string) => void;
  saveCombination: (c: Omit<SavedCombination, 'id' | 'createdAt'>) => SavedCombination;
  removeCombination: (id: string) => void;
  resetPassed: () => void;
  clearAll: () => void;
};

const HISTORY_LIMIT = 50;

export function combinationKey(c: Pick<SavedCombination, 'first' | 'middle' | 'middle2' | 'last'>) {
  return [c.first, c.middle, c.middle2 ?? '', c.last ?? ''].map((s) => s.trim().toLowerCase()).join('|');
}

export const useInteractions = create<InteractionsState>()(
  persist(
    (set, get) => ({
      decisions: {},
      favorites: [],
      shortlist: [],
      combinations: [],
      history: [],

      decide: (id, decision) =>
        set((s) => ({
          decisions: { ...s.decisions, [id]: decision },
          history: [...s.history, { id, previous: s.decisions[id] }].slice(-HISTORY_LIMIT),
        })),

      undo: () => {
        const { history, decisions } = get();
        const last = history[history.length - 1];
        if (!last) return null;
        const next = { ...decisions };
        if (last.previous) next[last.id] = last.previous;
        else delete next[last.id];
        set({ decisions: next, history: history.slice(0, -1) });
        return last.id;
      },

      toggleFavorite: (id) => {
        const isFav = get().favorites.includes(id);
        set((s) => ({
          favorites: isFav ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
          shortlist: isFav ? s.shortlist.filter((f) => f !== id) : s.shortlist,
        }));
        return !isFav;
      },

      moveFavorite: (id, direction) =>
        set((s) => {
          const i = s.favorites.indexOf(id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= s.favorites.length) return s;
          const next = [...s.favorites];
          [next[i], next[j]] = [next[j]!, next[i]!];
          return { favorites: next };
        }),

      toggleShortlist: (id) =>
        set((s) => ({
          shortlist: s.shortlist.includes(id) ? s.shortlist.filter((x) => x !== id) : [...s.shortlist, id],
        })),

      saveCombination: (c) => {
        const key = combinationKey(c);
        const existing = get().combinations.find((x) => combinationKey(x) === key);
        if (existing) return existing;
        const saved: SavedCombination = {
          ...c,
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
        };
        set((s) => ({ combinations: [saved, ...s.combinations] }));
        return saved;
      },

      removeCombination: (id) => set((s) => ({ combinations: s.combinations.filter((c) => c.id !== id) })),

      resetPassed: () =>
        set((s) => ({
          decisions: Object.fromEntries(Object.entries(s.decisions).filter(([, d]) => d === 'like')),
          history: [],
        })),

      clearAll: () => set({ decisions: {}, favorites: [], shortlist: [], combinations: [], history: [] }),
    }),
    {
      name: 'nestofnames.interactions',
      version: 1,
      storage: persistStorage,
      partialize: ({ decisions, favorites, shortlist, combinations, history }) => ({
        decisions,
        favorites,
        shortlist,
        combinations,
        history,
      }),
    },
  ),
);
