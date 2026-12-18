import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../../src/components/NemoMascot';
import { useAppStore } from '../../src/store/useAppStore';
import { categories } from '../../src/lib/finance';
import { COLORS, FONTS } from '../../src/theme/tokens';

const TOTAL_STEPS = 7;

const INCOME_SOURCES = [
  'Salary',
  'Freelance',
  'Business',
  'Student / Allowance',
  'Other',
];

const GOAL_OPTIONS = [
  'Build an emergency fund',
  'Pay off debt',
  'Save for a big purchase',
  'Invest consistently',
  'Spend more mindfully',
];

const CHALLENGE_OPTIONS = [
  'Tracking where my money goes',
  'Sticking to a monthly budget',
  'Unexpected expenses',
  'Saving consistently',
  'Managing debt',
];

function sanitizeNumeric(value: string): string {
  return value.replace(/[^0-9.]/g, '');
}

function formatCurrencyDisplay(value: string): string {
  if (!value.trim()) return 'Not provided';
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return `$${num.toLocaleString()}`;
}

export default function OnboardingFlowScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.onboardingProfile);
  const updateProfile = useAppStore((state) => state.updateOnboardingProfile);
  const hasCompletedOnboarding = useAppStore(
    (state) => state.hasCompletedOnboarding
  );
  const setHasCompletedOnboarding = useAppStore(
    (state) => state.setHasCompletedOnboarding
  );

  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const canSkip = step === 4 || step === 5 || step === 6;
  const progressPercent = (step / TOTAL_STEPS) * 100;

  function validateStep(): boolean {
    setError(null);

    if (step === 1) {
      if (!profile.name.trim()) {
        setError('Please enter your first name so Nemo knows what to call you.');
        return false;
      }
      const ageNum = Number(profile.age);
      if (!profile.age.trim() || Number.isNaN(ageNum) || ageNum < 13 || ageNum > 120) {
        setError('Please enter a valid age between 13 and 120.');
        return false;
      }
    }

    if (step === 2) {
      const incomeNum = Number(profile.monthlyIncome);
      if (!profile.monthlyIncome.trim() || Number.isNaN(incomeNum) || incomeNum < 0) {
        setError('Please enter your estimated monthly income.');
        return false;
      }
      if (!profile.incomeSource.trim()) {
        setError('Please select your primary income source.');
        return false;
      }
    }

    if (step === 3) {
      const expNum = Number(profile.monthlyExpenses);
      if (!profile.monthlyExpenses.trim() || Number.isNaN(expNum) || expNum < 0) {
        setError('Please enter your estimated monthly expenses.');
        return false;
      }
    }

    if (step === 4) {
      if (profile.currentSavings.trim() && Number.isNaN(Number(profile.currentSavings))) {
        setError('Savings must be a valid number.');
        return false;
      }
      if (profile.currentDebt.trim() && Number.isNaN(Number(profile.currentDebt))) {
        setError('Debt must be a valid number.');
        return false;
      }
    }

    return true;
  }

  const save = useAppStore((state) => state.save);
  const [saving, setSaving] = useState(false);

  async function handleContinue() {
    if (!validateStep()) return;
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
    } else {
      setSaving(true);
      setHasCompletedOnboarding(true);
      try {
        await save();
        router.replace('/(tabs)' as Href);
      } catch (err) {
        setHasCompletedOnboarding(false);
        setError(err instanceof Error ? err.message : 'Could not save your profile.');
      } finally {
        setSaving(false);
      }
    }
  }

  function handleBack() {
    setError(null);
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.back();
    }
  }

  function handleSkip() {
    setError(null);
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
    }
  }

  function toggleGoal(goal: string) {
    const exists = profile.financialGoals.includes(goal);
    const next = exists
      ? profile.financialGoals.filter((g) => g !== goal)
      : [...profile.financialGoals, goal];
    updateProfile({ financialGoals: next });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Bar & Progress */}
        <View style={styles.topSection}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={handleBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.backButtonPressed,
              ]}
            >
              <Text style={styles.backText}>← Back</Text>
            </Pressable>

            <Text style={styles.stepLabel}>
              Step {step} of {TOTAL_STEPS}
            </Text>

            {canSkip ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Skip this question"
                onPress={handleSkip}
                style={styles.skipButton}
              >
                <Text style={styles.skipText}>Skip</Text>
              </Pressable>
            ) : (
              <NemoMascot size={32} />
            )}
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>
        </View>

        {/* Question Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                First, what should Nemo call you?
              </Text>
              <Text style={styles.helper}>
                Just your first name and age so we can personalize your
                experience.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Your name</Text>
                <TextInput
                  value={profile.name}
                  onChangeText={(text) => {
                    setError(null);
                    updateProfile({ name: text });
                  }}
                  placeholder="e.g. Alex"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Your age</Text>
                <TextInput
                  value={profile.age}
                  onChangeText={(text) => {
                    setError(null);
                    updateProfile({ age: text.replace(/[^0-9]/g, '') });
                  }}
                  placeholder="e.g. 26"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  keyboardType="number-pad"
                  maxLength={3}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Employment status (optional)</Text>
                <View style={styles.chipsWrap}>{['Employed','Self-employed','Student','Unemployed','Retired','Other'].map(v =>
                  <Pressable key={v} onPress={() => updateProfile({employmentStatus:v})} style={[styles.chip, profile.employmentStatus === v && styles.chipSelected]}>
                    <Text style={[styles.chipText, profile.employmentStatus === v && styles.chipTextSelected]}>{v}</Text>
                  </Pressable>)}</View>
                <TextInput style={styles.input} placeholder="Occupation (optional)" value={profile.occupation || ''} onChangeText={occupation => updateProfile({occupation})}/>
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                About how much do you bring in each month?
              </Text>
              <Text style={styles.helper}>
                Enter monthly income not already recorded in imported transactions. A rough estimate after tax is plenty.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Monthly income (USD)</Text>
                <TextInput
                  value={profile.monthlyIncome}
                  onChangeText={(text) => {
                    setError(null);
                    updateProfile({ monthlyIncome: sanitizeNumeric(text) });
                  }}
                  placeholder="e.g. 4200"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Primary income source</Text>
                <View style={styles.chipsWrap}>
                  {INCOME_SOURCES.map((source) => {
                    const selected = profile.incomeSource === source;
                    return (
                      <Pressable
                        key={source}
                        onPress={() => {
                          setError(null);
                          updateProfile({ incomeSource: source });
                        }}
                        style={[
                          styles.chip,
                          selected && styles.chipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            selected && styles.chipTextSelected,
                          ]}
                        >
                          {source}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Pay frequency</Text>
                <View style={styles.chipsWrap}>{['Weekly','Biweekly','Monthly','Irregular'].map(v =>
                  <Pressable key={v} onPress={() => updateProfile({payFrequency:v})} style={[styles.chip, profile.payFrequency === v && styles.chipSelected]}>
                    <Text style={[styles.chipText, profile.payFrequency === v && styles.chipTextSelected]}>{v}</Text>
                  </Pressable>)}</View>
                <TextInput style={styles.input} placeholder="Additional income sources (optional)" value={profile.additionalIncomeSource || ''} onChangeText={additionalIncomeSource => updateProfile({additionalIncomeSource})}/>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                Roughly how much goes out each month?
              </Text>
              <Text style={styles.helper}>
                Include rent, groceries, bills and other spending not already recorded in imported transactions.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Monthly expenses (USD)</Text>
                <TextInput
                  value={profile.monthlyExpenses}
                  onChangeText={(text) => {
                    setError(null);
                    updateProfile({ monthlyExpenses: sanitizeNumeric(text), expenseBreakdown: {} });
                  }}
                  placeholder="e.g. 2800"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  keyboardType="decimal-pad"
                />
              </View>
              <Text style={styles.helper}>Optional category breakdown. Editing a category calculates the total above.</Text>
              {categories.map(c => <View key={c} style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{c}</Text>
                <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0" value={profile.expenseBreakdown?.[c] || ''}
                  onChangeText={v => {
                    const breakdown = {...profile.expenseBreakdown, [c]:sanitizeNumeric(v)};
                    updateProfile({expenseBreakdown:breakdown, monthlyExpenses:String(Object.values(breakdown).reduce((sum,n) => sum + (Number(n) || 0),0))});
                  }}/>
              </View>)}
            </View>
          )}

          {step === 4 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                Where do your savings and debt stand right now?
              </Text>
              <Text style={styles.helper}>
                Optional—you can skip this or share approximate numbers.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Current savings (USD)</Text>
                <TextInput
                  value={profile.currentSavings}
                  onChangeText={(text) => {
                    setError(null);
                    updateProfile({ currentSavings: sanitizeNumeric(text) });
                  }}
                  placeholder="e.g. 5000"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Current debt (USD)</Text>
                <TextInput
                  value={profile.currentDebt}
                  onChangeText={(text) => {
                    setError(null);
                    updateProfile({ currentDebt: sanitizeNumeric(text) });
                  }}
                  placeholder="e.g. 1200"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Monthly debt repayments (included in expenses)</Text>
                <TextInput style={styles.input} keyboardType="decimal-pad" value={profile.monthlyDebtRepayment || ''} onChangeText={v => updateProfile({monthlyDebtRepayment:sanitizeNumeric(v)})} placeholder="0"/>
                <TextInput style={styles.input} value={profile.otherCommitments || ''} onChangeText={otherCommitments => updateProfile({otherCommitments})} placeholder="Other commitments (optional)"/>
              </View>
            </View>
          )}

          {step === 5 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                What are you hoping to work toward?
              </Text>
              <Text style={styles.helper}>
                Pick as many as feel right for you.
              </Text>

              <View style={styles.chipsWrap}>
                {GOAL_OPTIONS.map((goal) => {
                  const selected = profile.financialGoals.includes(goal);
                  return (
                    <Pressable
                      key={goal}
                      onPress={() => toggleGoal(goal)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {goal}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 6 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                What feels hardest about money right now?
              </Text>
              <Text style={styles.helper}>
                Choose the one that resonates most.
              </Text>

              <View style={styles.chipsWrap}>
                {CHALLENGE_OPTIONS.map((challenge) => {
                  const selected = profile.biggestChallenge === challenge;
                  return (
                    <Pressable
                      key={challenge}
                      onPress={() =>
                        updateProfile({ biggestChallenge: challenge })
                      }
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {challenge}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 7 && (
            <View style={styles.questionBlock}>
              <Text style={styles.headline}>
                Here is your snapshot, {profile.name || 'friend'}.
              </Text>
              <Text style={styles.helper}>
                Tap any item to adjust it before finishing.
              </Text>

              <View style={styles.reviewList}>
                <Pressable
                  onPress={() => setStep(1)}
                  style={styles.reviewRow}
                >
                  <Text style={styles.reviewLabel}>Name & Age</Text>
                  <Text style={styles.reviewValue}>
                    {profile.name}, {profile.age}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep(2)}
                  style={styles.reviewRow}
                >
                  <Text style={styles.reviewLabel}>Monthly Income</Text>
                  <Text style={styles.reviewValue}>
                    {formatCurrencyDisplay(profile.monthlyIncome)} ·{' '}
                    {profile.incomeSource}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep(3)}
                  style={styles.reviewRow}
                >
                  <Text style={styles.reviewLabel}>Monthly Expenses</Text>
                  <Text style={styles.reviewValue}>
                    {formatCurrencyDisplay(profile.monthlyExpenses)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep(4)}
                  style={styles.reviewRow}
                >
                  <Text style={styles.reviewLabel}>Savings & Debt</Text>
                  <Text style={styles.reviewValue}>
                    Savings: {formatCurrencyDisplay(profile.currentSavings)} ·
                    Debt: {formatCurrencyDisplay(profile.currentDebt)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep(5)}
                  style={styles.reviewRow}
                >
                  <Text style={styles.reviewLabel}>Financial Goals</Text>
                  <Text style={styles.reviewValue}>
                    {profile.financialGoals.length > 0
                      ? profile.financialGoals.join(', ')
                      : 'Skipped'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep(6)}
                  style={[styles.reviewRow, styles.reviewRowLast]}
                >
                  <Text style={styles.reviewLabel}>Biggest Challenge</Text>
                  <Text style={styles.reviewValue}>
                    {profile.biggestChallenge || 'Skipped'}
                  </Text>
                </Pressable>
              </View>

              {hasCompletedOnboarding && (
                <View style={styles.completedBanner}>
                  <Text style={styles.completedText}>
                    Your profile is saved in Nemo.
                  </Text>
                </View>
              )}
            </View>
          )}

          {error && <Text style={styles.errorText}>{error}</Text>}
        </ScrollView>

        {/* Footer CTA */}
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              step === TOTAL_STEPS ? 'Complete onboarding' : 'Continue'
            }
            disabled={saving}
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
            ]}
          >
            <Text style={styles.primaryButtonText}>
              {step === TOTAL_STEPS
                ? hasCompletedOnboarding
                  ? 'Onboarding complete ✓'
                  : 'Complete onboarding'
                : 'Continue'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  topSection: {
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 14,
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
  stepLabel: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.sage,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  skipText: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.forest,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.forest,
    borderRadius: 2,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    gap: 16,
  },
  questionBlock: {
    gap: 18,
  },
  headline: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: COLORS.ink,
  },
  helper: {
    fontFamily: FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.inkSecondary,
  },
  fieldGroup: {
    gap: 8,
    marginTop: 4,
  },
  fieldLabel: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  input: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: FONTS.sans,
    fontSize: 16,
    color: COLORS.ink,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.forest,
    borderColor: COLORS.forest,
  },
  chipText: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.ink,
  },
  chipTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
  reviewList: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
  },
  reviewRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 4,
  },
  reviewRowLast: {
    borderBottomWidth: 0,
  },
  reviewLabel: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.sage,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  reviewValue: {
    fontFamily: FONTS.sans,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.ink,
  },
  completedBanner: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.sageLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  completedText: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.forest,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#9E2A2B',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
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
  },
  primaryButtonText: {
    fontFamily: FONTS.sans,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
