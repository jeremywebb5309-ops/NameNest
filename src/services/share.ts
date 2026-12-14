import { Platform, Share } from 'react-native';
import { showToast } from '@/store/toast';
import type { BabyName } from '@/types/name';

/** The site address on the web (works on preview hosts too); empty in the native apps. */
function siteUrl(): string {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return '';
  return window.location.origin;
}

/** Copies text with the async Clipboard API, falling back to a hidden textarea for older browsers. */
async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the textarea method (e.g. permission denied).
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Web: uses the browser's share sheet where there is one (most phones), and
 * otherwise copies the text and link so it can be pasted anywhere.
 */
async function shareOnWeb(message: string, link?: string): Promise<boolean> {
  const url = link ?? siteUrl();
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.share) {
    try {
      await nav.share({ title: 'Nest of Names', text: message, url: url || undefined });
      return true;
    } catch (error) {
      // The person closed the share sheet: respect that and don't copy.
      if (error instanceof Error && error.name === 'AbortError') return false;
    }
  }
  const copied = await copyToClipboard(url ? `${message} ${url}` : message);
  showToast(copied ? 'Copied. Paste it anywhere to share.' : 'Sharing isn’t available in this browser.');
  return copied;
}

async function shareMessage(message: string, link?: string): Promise<boolean> {
  if (Platform.OS === 'web') return shareOnWeb(message, link);
  try {
    const result = await Share.share({ message: link ? `${message} ${link}` : message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/** Builds the text shared for one name. Disputed meanings are left out. */
export function nameShareMessage(name: BabyName): string {
  const meaning = name.verification === 'disputed' ? '' : ` — "${name.meaning}"`;
  return `${name.name}${meaning} (${name.origin}). Found on Nest of Names.`;
}

/** Native share sheet in the apps; share sheet or copy-to-clipboard on the web. No account or network needed. */
export function shareName(name: BabyName): Promise<boolean> {
  return shareMessage(nameShareMessage(name));
}

export function shareText(message: string): Promise<boolean> {
  return shareMessage(message);
}

/** Shares a message with a specific link (the link is added once, in the form each platform expects). */
export function shareWithLink(message: string, link: string): Promise<boolean> {
  return shareMessage(message, link);
}
