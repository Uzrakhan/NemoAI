import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../src/components/NemoMascot';
import { getSupabaseClient } from '../src/lib/supabase';
import { authRedirectUrl } from '../src/lib/authLinks';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS, FONTS } from '../src/theme/tokens';

export default function RegisterScreen() {
  const router = useRouter();
  const loadAccount = useAppStore((state) => state.loadAccount);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister() {
    setError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: authRedirectUrl(),
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (!data.session || !data.user) {
        router.replace({ pathname:'/verify-email', params:{email:trimmedEmail, mode:'signup'} });
        return;
      }
      await loadAccount(data.user.id, data.user.user_metadata?.nemo_finance, trimmedName);
      router.replace('/onboarding');
    } catch {
      setError('Unable to create account right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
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

          <View style={styles.content}>
            <Text style={styles.kicker}>CREATE ACCOUNT</Text>
            <Text style={styles.headline}>Create your account.</Text>
            <Text style={styles.description}>
              Start building a clearer picture of your money with Nemo.
            </Text>

            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Name</Text>
                <TextInput
                  value={name}
                  onChangeText={(text) => {
                    setError(null);
                    setName(text);
                  }}
                  placeholder="Alex"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={(text) => {
                    setError(null);
                    setEmail(text);
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>Password</Text>
                  <Pressable onPress={() => setShowPassword(!showPassword)}>
                    <Text style={styles.toggleText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  </Pressable>
                </View>
                <TextInput
                  value={password}
                  onChangeText={(text) => {
                    setError(null);
                    setPassword(text);
                  }}
                  placeholder="At least 6 characters"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Confirm password</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setError(null);
                    setConfirmPassword(text);
                  }}
                  placeholder="Re-enter your password"
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              </View>

              {error && <Text style={styles.errorText}>{error}</Text>}
            </View>
          </View>

          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create Account"
              disabled={loading}
              onPress={handleRegister}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
                loading && { opacity: 0.7 },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Create Account</Text>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Already have an account? Sign in"
              onPress={() => router.replace('/sign-in')}
              style={styles.linkButton}
            >
              <Text style={styles.linkText}>
                Already have an account? Sign in
              </Text>
            </Pressable>
          </View>
        </ScrollView>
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
  content: {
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
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: COLORS.ink,
  },
  description: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.inkSecondary,
  },
  form: {
    marginTop: 6,
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  toggleText: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.forest,
  },
  input: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontFamily: FONTS.sans,
    fontSize: 16,
    color: COLORS.ink,
  },
  errorText: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#9E2A2B',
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
  },
  primaryButtonText: {
    fontFamily: FONTS.sans,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  linkText: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.forest,
  },
});
