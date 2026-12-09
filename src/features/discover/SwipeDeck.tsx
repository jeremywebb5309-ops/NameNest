import { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText } from '@/components';
import { useTheme } from '@/theme';
import type { NameWithPopularity } from '@/types/name';
import { NameCard } from './NameCard';

export type SwipeDirection = 'left' | 'right';

export type SwipeDeckHandle = {
  /** Animate the top card off-screen (used by the Like/Pass buttons). */
  swipe: (direction: SwipeDirection) => void;
};

type Props = {
  names: NameWithPopularity[];
  onSwiped: (name: NameWithPopularity, direction: SwipeDirection) => void;
};

const SWIPE_VELOCITY = 800;

/**
 * Two-card stack. Only the top card is interactive; the next card sits
 * slightly scaled behind it. Keying the top card by name id gives each card
 * fresh animation state, so there is no reset flicker between cards.
 */
export const SwipeDeck = forwardRef<SwipeDeckHandle, Props>(function SwipeDeck({ names, onSwiped }, ref) {
  const top = names[0];
  const next = names[1];
  const progress = useSharedValue(0);

  const nextStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.94, 1], Extrapolation.CLAMP) }],
    opacity: interpolate(progress.value, [0, 1], [0.7, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.deck}>
      {next ? (
        <Animated.View
          style={[StyleSheet.absoluteFill, nextStyle]}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <NameCard name={next} />
        </Animated.View>
      ) : null}
      {top ? <TopCard key={top.id} ref={ref} name={top} progress={progress} onSwiped={onSwiped} /> : null}
    </View>
  );
});

type TopCardProps = {
  name: NameWithPopularity;
  progress: SharedValue<number>;
  onSwiped: Props['onSwiped'];
};

const TopCard = forwardRef<SwipeDeckHandle, TopCardProps>(function TopCard({ name, progress, onSwiped }, ref) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const offscreen = width * 1.4;
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  const finish = (direction: SwipeDirection) => {
    progress.value = 0;
    onSwiped(name, direction);
  };

  const flyOut = (direction: SwipeDirection) => {
    'worklet';
    const target = direction === 'right' ? offscreen : -offscreen;
    progress.value = withTiming(1, { duration: 220 });
    tx.value = withTiming(target, { duration: 240 }, (done) => {
      if (done) scheduleOnRN(finish, direction);
    });
  };

  useImperativeHandle(ref, () => ({
    swipe: (direction) => flyOut(direction),
  }));

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-30, 30],
    onUpdate: (e) => {
      'worklet';
      tx.value = e.translationX;
      ty.value = e.translationY * 0.25;
      progress.value = Math.min(1, Math.abs(e.translationX) / threshold);
    },
    onDeactivate: (e) => {
      'worklet';
      const fast = Math.abs(e.velocityX) > SWIPE_VELOCITY;
      if (Math.abs(tx.value) > threshold || fast) {
        flyOut(tx.value > 0 || (fast && e.velocityX > 0) ? 'right' : 'left');
      } else {
        tx.value = withSpring(0, { damping: 18, stiffness: 180 });
        ty.value = withSpring(0);
        progress.value = withTiming(0);
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { rotate: `${interpolate(tx.value, [-width, 0, width], [-12, 0, 12])}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [0, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const passStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [-threshold, 0], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[StyleSheet.absoluteFill, cardStyle]}
        accessibilityHint="Swipe right to like or left to pass. Buttons below do the same."
      >
        <NameCard name={name} />
        <Animated.View
          style={[styles.stamp, styles.stampLeft, { borderColor: theme.colors.success }, likeStyle]}
          pointerEvents="none"
        >
          <AppText variant="subheading" color={theme.colors.success}>
            LOVE IT
          </AppText>
        </Animated.View>
        <Animated.View
          style={[styles.stamp, styles.stampRight, { borderColor: theme.colors.pass }, passStyle]}
          pointerEvents="none"
        >
          <AppText variant="subheading" color={theme.colors.pass}>
            NOT FOR US
          </AppText>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  deck: { flex: 1 },
  stamp: {
    position: 'absolute',
    top: 28,
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stampLeft: { left: 24, transform: [{ rotate: '-10deg' }] },
  stampRight: { right: 24, transform: [{ rotate: '10deg' }] },
});
