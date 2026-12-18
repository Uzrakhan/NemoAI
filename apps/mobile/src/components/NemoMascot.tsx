import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface NemoMascotProps {
  size?: number;
  mood?: 'happy' | 'thinking' | 'neutral';
}

/**
 * Minimal, editorial-style Nemo companion mark:
 * a calm forest-green pebble silhouette with attentive eyes and a warm sage accent.
 */
export function NemoMascot({ size = 56, mood = 'happy' }: NemoMascotProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(3400),
      Animated.timing(blink, {toValue:0.12,duration:90,useNativeDriver:true}),
      Animated.timing(blink, {toValue:1,duration:110,useNativeDriver:true}),
    ]));
    loop.start();
    return () => loop.stop();
  }, [blink]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -3,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const scale = size / 56;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          transform: [{ translateY: floatAnim }],
        },
      ]}
      accessibilityLabel="Nemo mascot"
    >
      <View
        style={[
          styles.body,
          {
            width: 52 * scale,
            height: 46 * scale,
            borderRadius: 22 * scale,
          },
        ]}
      >
        <View style={[styles.ear, { width: 12 * scale, height: 12 * scale, borderRadius: 6 * scale, top: -3 * scale, right: 6 * scale }]} />
        <Animated.View style={[styles.eyesRow, { gap: 10 * scale, marginBottom: 4 * scale, transform: [{scaleY:blink}, {translateX:mood === 'thinking' ? 2 * scale : 0}] }]}>
          <View style={[styles.eye, { width: 5 * scale, height: 6.5 * scale, borderRadius: 3 * scale }]} />
          <View style={[styles.eye, { width: 5 * scale, height: 6.5 * scale, borderRadius: 3 * scale }]} />
        </Animated.View>
        {mood !== 'neutral' && <View style={[styles.smile, { height: 5 * scale, borderBottomLeftRadius: 6 * scale, borderBottomRightRadius: 6 * scale, width: mood === 'thinking' ? 5 * scale : 10 * scale }]} />}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    backgroundColor: COLORS.forest,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.forestPressed,
  },
  ear: {
    position: 'absolute',
    backgroundColor: COLORS.sageLight,
    borderWidth: 1.5,
    borderColor: COLORS.forest,
  },
  eyesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eye: {
    backgroundColor: COLORS.background,
  },
  smile: {
    borderBottomWidth: 1.8,
    borderLeftWidth: 1.2,
    borderRightWidth: 1.2,
    borderColor: COLORS.sageLight,
    backgroundColor: 'transparent',
  },
});
