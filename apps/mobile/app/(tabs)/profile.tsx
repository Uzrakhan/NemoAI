import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { getSupabaseClient } from '../../src/lib/supabase';
import { setReminders } from '../../src/lib/reminders';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../../src/components/NemoMascot';
import { useAppStore } from '../../src/store/useAppStore';
import { COLORS, FONTS } from '../../src/theme/tokens';

export default function ProfileScreen() {
  const router = useRouter();
  const state = useAppStore();
  const profile = state.onboardingProfile;
  const [busy, setBusy] = useState(false);
  async function toggleReminders(value: boolean) {
    setBusy(true);
    try {
      await setReminders(value);
      state.updateFinance({ reminders: value });
      await state.save();
    } catch (e) {
      state.updateFinance({reminders: !value});
      try { await setReminders(!value); } catch { /* Permission may be unavailable. */ }
      Alert.alert('Reminder settings', e instanceof Error ? e.message : 'Could not update reminders.');
    }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    try {
      const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
      if (error) throw error;
      try { await setReminders(false); } catch { /* Logout still completes. */ }
      state.clearAccount();
      router.replace('/');
    } catch { Alert.alert('Could not log out', 'Please try again.'); }
    finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <NemoMascot size={44} />
          <View>
            <Text style={styles.headline}>
              {profile.name.trim() || 'Your Profile'}
            </Text>
            <Text style={styles.subtitle}>
              {profile.age ? `Age ${profile.age}` : 'Onboarding profile'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Income Source</Text>
            <Text style={styles.value}>
              {profile.incomeSource || 'Not set'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Financial Goals</Text>
            <Text style={styles.value}>
              {profile.financialGoals.length > 0
                ? profile.financialGoals.join(', ')
                : 'Not set'}
            </Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.label}>Biggest Challenge</Text>
            <Text style={styles.value}>
              {profile.biggestChallenge || 'Not set'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Daily budget reminder</Text>
            <Switch disabled={busy} value={state.reminders} onValueChange={v => void toggleReminders(v)} />
          </View>
          <Text style={styles.value}>Nemo can remind you at 9 AM on this device.</Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push('/onboarding/flow')}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryButtonPressed,
            ]}
          >
            <Text style={styles.secondaryButtonText}>
              Update financial profile
            </Text>
          </Pressable>

          <Pressable
            disabled={busy}
            onPress={() => void signOut()}
            style={styles.signOutButton}
          >
            <Text style={styles.signOutText}>Log out</Text>
          </Pressable>
        </View>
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
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headline: {
    fontFamily: FONTS.serif,
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.ink,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.sage,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
  },
  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 4,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  label: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.sage,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  value: {
    fontFamily: FONTS.sans,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.ink,
  },
  actions: {
    gap: 10,
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.sageLight,
  },
  secondaryButtonText: {
    fontFamily: FONTS.sans,
    fontSize: 15.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  signOutButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  signOutText: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.forest,
  },
});
