import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BabyGender, LengthPreference, NamingStyle, PopularityLevel } from '@/types/name';
import { persistStorage } from './storage';

export type UserProfile = {
  parentName: string;
  babyGender: BabyGender;
  lastName: string;
  siblings: string[];
  styles: NamingStyle[];
  origins: string[];
  meanings: string[];
  popularity: PopularityLevel;
  length: LengthPreference;
  invitePartner: boolean | null;
};

export const DEFAULT_PROFILE: UserProfile = {
  parentName: '',
  babyGender: 'undecided',
  lastName: '',
  siblings: [],
  styles: [],
  origins: [],
  meanings: [],
  popularity: 'any',
  length: 'any',
  invitePartner: null,
};

type PreferencesState = {
  hydrated: boolean;
  onboardingComplete: boolean;
  /** Web only: the person closed the "add to Home Screen" suggestion. */
  installPromptDismissed: boolean;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  completeOnboarding: () => void;
  restartOnboarding: () => void;
  resetProfile: () => void;
  dismissInstallPrompt: () => void;
};

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      hydrated: false,
      onboardingComplete: false,
      installPromptDismissed: false,
      profile: DEFAULT_PROFILE,
      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      completeOnboarding: () => set({ onboardingComplete: true }),
      restartOnboarding: () => set({ onboardingComplete: false }),
      resetProfile: () => set({ profile: DEFAULT_PROFILE, onboardingComplete: false }),
      dismissInstallPrompt: () => set({ installPromptDismissed: true }),
    }),
    {
      name: 'nestofnames.preferences',
      version: 1,
      storage: persistStorage,
      partialize: (s) => ({
        onboardingComplete: s.onboardingComplete,
        installPromptDismissed: s.installPromptDismissed,
        profile: s.profile,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PreferencesState>;
        return { ...current, ...p, profile: { ...DEFAULT_PROFILE, ...(p.profile ?? {}) } };
      },
      onRehydrateStorage: () => () => {
        usePreferences.setState({ hydrated: true });
      },
    },
  ),
);

/** Gender filter for discovery derived from onboarding. */
export function discoveryGender(g: BabyGender): 'boy' | 'girl' | 'neutral' | 'any' {
  return g === 'undecided' ? 'any' : g;
}
