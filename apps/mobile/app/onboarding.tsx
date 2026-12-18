import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../src/components/NemoMascot';
import { COLORS, FONTS } from '../src/theme/tokens';

const PRINCIPLES = [
  {
    number: '01',
    title: 'See where your money goes',
    body: 'Quiet, plain-language summaries of your spending without noisy charts.',
  },
  {
    number: '02',
    title: 'Plan with calm confidence',
    body: 'Set realistic goals and ask Nemo questions whenever you need clarity.',
  },
  {
    number: '03',
    title: 'Private by design',
    body: 'Your financial information stays yours—never sold or shared.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
          >
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <NemoMascot size={36} />
        </View>

        <View style={styles.intro}>
          <Text style={styles.kicker}>GETTING STARTED</Text>
          <Text style={styles.headline}>
            How would you like to share your story?
          </Text>
          <Text style={styles.subtitle}>
            A few quick details help Nemo tailor guidance to your life. Choose
            whichever feels easiest.
          </Text>
        </View>

        <View style={styles.list}>
          {PRINCIPLES.map((item) => (
            <View key={item.number} style={styles.row}>
              <Text style={styles.rowNumber}>{item.number}</Text>
              <View style={styles.rowContent}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.rowBody}>{item.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/statement')} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Import bank statement</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Talk to Nemo" 
            onPress={() => router.push('/onboarding/voice')}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
            ]}
          >
            <Text style={styles.primaryButtonText}>Talk to Nemo</Text>
            <Text style={styles.primarySubtext}>Speak your answers</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enter manually"
            onPress={() => router.push('/onboarding/flow')}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryButtonPressed,
            ]}
          >
            <Text style={styles.secondaryButtonText}>Enter manually</Text>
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
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 20,
    paddingBottom: 28,
    justifyContent: 'space-between',
    gap: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backButtonPressed: {
    backgroundColor: COLORS.sageLight,
  },
  backText: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  intro: {
    gap: 12,
  },
  kicker: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: COLORS.sage,
  },
  headline: {
    fontFamily: FONTS.serif,
    fontSize: 30,
    lineHeight: 37,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: COLORS.ink,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 15.5,
    lineHeight: 23,
    color: COLORS.inkSecondary,
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowNumber: {
    fontFamily: FONTS.serif,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.forest,
    paddingTop: 2,
  },
  rowContent: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontFamily: FONTS.sans,
    fontSize: 15.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  rowBody: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkSecondary,
  },
  footer: {
    gap: 12,
    paddingTop: 4,
  },
  primaryButton: {
    backgroundColor: COLORS.forest,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.forestPressed,
  },
  primaryButtonText: {
    fontFamily: FONTS.sans,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  primarySubtext: {
    fontFamily: FONTS.sans,
    color: COLORS.sageLight,
    fontSize: 12,
    fontWeight: '500',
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
});
