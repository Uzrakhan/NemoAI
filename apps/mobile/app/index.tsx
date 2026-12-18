import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../src/components/NemoMascot';
import { NemoOrbit } from '../src/components/NemoOrbit';
import { COLORS, FONTS } from '../src/theme/tokens';
import { getSupabaseClient } from '../src/lib/supabase';
import { useAppStore } from '../src/store/useAppStore';
import * as Notifications from 'expo-notifications';

export default function WelcomeScreen() {
  const router = useRouter();
  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        const { data } = await getSupabaseClient().auth.getSession();
        if (!mounted || !data.session) return;
        const user = data.session.user;
        const meta = user.user_metadata;
        await useAppStore.getState().loadAccount(user.id, meta?.nemo_finance, typeof meta?.full_name === 'string' ? meta.full_name : undefined);
        const response = await Notifications.getLastNotificationResponseAsync().catch(() => null);
        if (response?.notification.request.content.data?.screen === 'budgets' && useAppStore.getState().hasCompletedOnboarding) {
          await Notifications.clearLastNotificationResponseAsync();
          router.replace('/(tabs)/budgets');
        } else {
          router.replace(useAppStore.getState().hasCompletedOnboarding ? '/(tabs)' : '/onboarding');
        }
      } catch { /* Welcome remains available when configuration is missing. */ }
    }
    void restore();
    return () => { mounted = false; };
  }, [router]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Brand Header */}
          <View style={styles.header}>
            <NemoMascot size={46} />
            <View>
              <Text style={styles.brandName}>Nemo</Text>
              <Text style={styles.brandTag}>Personal Finance Companion</Text>
            </View>
          </View>

          {/* Editorial Hero */}
          <View style={styles.hero}>
            <NemoOrbit/>
            <View style={styles.eyebrowPill}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrowText}>AI-guided clarity</Text>
            </View>

            <Text style={styles.headline}>
              A clearer picture of your money starts here.
            </Text>

            <Text style={styles.description}>
              Nemo is an AI personal finance companion that helps you understand
              your spending, plan ahead, and feel more confident about every
              financial decision.
            </Text>
          </View>

          {/* Actions & Privacy Reassurance */}
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Get started"
              onPress={() => router.push('/register')}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Get started</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="I already have an account"
              onPress={() => router.push('/sign-in')}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.secondaryButtonPressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>
                I already have an account
              </Text>
            </Pressable>

            <View style={styles.privacyRow}>
              <View style={styles.privacyRule} />
              <Text style={styles.privacyText}>
                Your financial information stays yours.
              </Text>
              <View style={styles.privacyRule} />
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 28,
    justifyContent: 'space-between',
    gap: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  brandName: {
    fontFamily: FONTS.serif,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: COLORS.ink,
  },
  brandTag: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.sage,
    letterSpacing: 0.2,
    marginTop: 1,
  },
  hero: {
    gap: 16,
    paddingVertical: 8,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.sageLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.forest,
  },
  eyebrowText: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.forest,
    letterSpacing: 0.3,
  },
  headline: {
    fontFamily: FONTS.serif,
    fontSize: 36,
    lineHeight: 43,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: COLORS.ink,
  },
  description: {
    fontFamily: FONTS.sans,
    fontSize: 16.5,
    lineHeight: 25,
    fontWeight: '400',
    color: COLORS.inkSecondary,
    maxWidth: 340,
  },
  footer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.forest,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.forestPressed,
    transform: [{ scale: 0.99 }],
  },
  primaryButtonText: {
    fontFamily: FONTS.sans,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.sageLight,
  },
  secondaryButtonText: {
    fontFamily: FONTS.sans,
    color: COLORS.ink,
    fontSize: 15.5,
    fontWeight: '600',
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  privacyRule: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  privacyText: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    fontWeight: '500',
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
});
