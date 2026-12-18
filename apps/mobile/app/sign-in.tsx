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
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../src/components/NemoMascot';
import { getSupabaseClient } from '../src/lib/supabase';
import { authRedirectUrl } from '../src/lib/authLinks';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS, FONTS } from '../src/theme/tokens';

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadAccount = useAppStore((state) => state.loadAccount);

  async function sendLink() {
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@')) { setError('Please enter your email first.'); return; }
    setLoading(true);
    try {
      const { error: err } = await getSupabaseClient().auth.signInWithOtp({
        email:trimmedEmail, options:{emailRedirectTo:authRedirectUrl(), shouldCreateUser:false},
      });
      if (err) throw err;
      router.push({ pathname:'/verify-email', params:{email:trimmedEmail, mode:'email'} });
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not send the email.'); }
    finally { setLoading(false); }
  }

  async function handleSignIn() {
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (!data.user) {
        setError('Unable to load your account. Please try again.');
        return;
      }
      const metadata = data.user.user_metadata;
      await loadAccount(data.user.id, metadata?.nemo_finance,
        typeof metadata?.full_name === 'string' ? metadata.full_name : undefined);
      router.replace(useAppStore.getState().hasCompletedOnboarding ? '/(tabs)' as Href : '/onboarding');
    } catch {
      setError('Unable to sign in right now. Please try again.');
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
            <Text style={styles.kicker}>SIGN IN</Text>
            <Text style={styles.headline}>Welcome back.</Text>
            <Text style={styles.description}>
              Sign in to view your financial picture and pick up where you left
              off.
            </Text>

            <View style={styles.form}>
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
                  placeholder="Enter your password"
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
              accessibilityLabel="Sign in"
              disabled={loading}
              onPress={handleSignIn}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
                loading && { opacity: 0.7 },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Sign in</Text>
              )}
            </Pressable>

            <Pressable disabled={loading} onPress={() => void sendLink()} style={styles.linkButton}>
              <Text style={styles.linkText}>Email me a sign-in link or code</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create an account"
              onPress={() => router.push('/register' as Href)}
              style={styles.linkButton}
            >
              <Text style={styles.linkText}>Create an account</Text>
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
    gap: 14,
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
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: COLORS.ink,
  },
  description: {
    fontFamily: FONTS.sans,
    fontSize: 15.5,
    lineHeight: 23,
    color: COLORS.inkSecondary,
  },
  form: {
    marginTop: 8,
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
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
    paddingVertical: 14,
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
