import { create } from 'zustand';

type ToastState = {
  message: string | null;
  /** Increments on every show, so the same message twice restarts the timer. */
  key: number;
  show: (message: string) => void;
  hide: () => void;
};

/** A short, self-dismissing confirmation such as "Link copied". */
export const useToast = create<ToastState>()((set) => ({
  message: null,
  key: 0,
  show: (message) => set((s) => ({ message, key: s.key + 1 })),
  hide: () => set({ message: null }),
}));

export const showToast = (message: string) => useToast.getState().show(message);
