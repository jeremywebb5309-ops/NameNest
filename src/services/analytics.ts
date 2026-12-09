/**
 * Privacy-conscious analytics facade.
 *
 * Phase 1 uses a development logger only — nothing leaves the device.
 * Rules (enforced by the type below): events carry IDs and counts, never raw
 * personal names, family last names, or sibling names typed by the user.
 * A real provider (e.g. PostHog) can be plugged in via `setAnalyticsProvider`.
 */
export type AnalyticsEvent =
  | { name: 'app_opened' }
  | { name: 'onboarding_completed'; skipped: boolean; answered: number }
  | { name: 'name_viewed'; nameId: string }
  | { name: 'name_liked'; nameId: string }
  | { name: 'name_rejected'; nameId: string }
  | { name: 'name_saved'; nameId: string }
  | { name: 'combination_generated'; count: number }
  | { name: 'combination_saved' }
  | { name: 'name_shared'; nameId: string }
  | { name: 'search_performed'; filterCount: number }
  | { name: 'partner_invited' }
  | { name: 'premium_viewed' };

export interface AnalyticsProvider {
  track(event: AnalyticsEvent): void;
}

const devProvider: AnalyticsProvider = {
  track(event) {
    if (__DEV__ && process.env.EXPO_PUBLIC_ANALYTICS_DEBUG === '1') {
      console.log('[analytics]', event);
    }
  },
};

let provider: AnalyticsProvider = devProvider;

export function setAnalyticsProvider(p: AnalyticsProvider) {
  provider = p;
}

export function track(event: AnalyticsEvent) {
  try {
    provider.track(event);
  } catch {
    // Analytics must never break the app.
  }
}
