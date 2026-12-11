import { Platform } from 'react-native';
import { create } from 'zustand';

/** Chrome / Edge / Samsung Internet's install event (not in the DOM typings yet). */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export type InstallMethod =
  /** The browser can show its own install dialog (Android Chrome, desktop Chrome/Edge). */
  | 'prompt'
  /** iPhone / iPad: Share, then Add to Home Screen (Safari, and other iOS browsers' share menus). */
  | 'ios'
  /** Already installed, not a browser, or no way to install. */
  | 'none';

type InstallState = { deferred: BeforeInstallPromptEvent | null; installed: boolean };

const useInstallState = create<InstallState>()(() => ({ deferred: null, installed: false }));

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support tells them apart.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

// Listen as early as possible: the browser fires this once, shortly after the page loads.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    useInstallState.setState({ deferred: event as BeforeInstallPromptEvent });
  });
  window.addEventListener('appinstalled', () => {
    useInstallState.setState({ deferred: null, installed: true });
  });
}

/** How this browser can add Nest of Names to the Home Screen, if at all. */
export function useInstallMethod(): InstallMethod {
  const deferred = useInstallState((s) => s.deferred);
  const installed = useInstallState((s) => s.installed);
  if (Platform.OS !== 'web' || installed || isStandalone()) return 'none';
  if (deferred) return 'prompt';
  if (isIos()) return 'ios';
  return 'none';
}

/** Opens the browser's install dialog. Returns true if the person installed it. */
export async function promptInstall(): Promise<boolean> {
  const { deferred } = useInstallState.getState();
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  // The event can be used only once.
  useInstallState.setState({ deferred: null, installed: outcome === 'accepted' });
  return outcome === 'accepted';
}
