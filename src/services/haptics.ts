import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Thin wrapper so haptics never crash on unsupported platforms (e.g. web). */
const enabled = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptics = {
  tap() {
    if (enabled) Haptics.selectionAsync().catch(() => {});
  },
  like() {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  pass() {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  success() {
    if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};
