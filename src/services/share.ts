import { Share } from 'react-native';
import type { BabyName } from '@/types/name';

/** Uses the native share sheet (text only; no account or network needed). */
export async function shareName(name: BabyName): Promise<boolean> {
  const meaning = name.verification === 'disputed' ? '' : ` — "${name.meaning}"`;
  try {
    const result = await Share.share({
      message: `${name.name}${meaning} (${name.origin}). Found on Nest of Names.`,
    });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

export async function shareText(message: string): Promise<boolean> {
  try {
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}
