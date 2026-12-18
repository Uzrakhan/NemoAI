import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSupabaseClient } from '../src/lib/supabase';
import { authRedirectUrl } from '../src/lib/authLinks';
import { useAppStore } from '../src/store/useAppStore';
import { NemoMascot } from '../src/components/NemoMascot';
import { COLORS as C } from '../src/theme/tokens';

export default function VerifyEmail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; mode?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const mode = params.mode === 'signup' ? 'signup' : 'email';
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function verify() {
    if (!email || !/^\d{6,8}$/.test(code.trim())) { setError('Enter the code from your email.'); return; }
    setBusy(true); setError('');
    try {
      const { data, error: err } = await getSupabaseClient().auth.verifyOtp({ email, token:code.trim(), type:mode });
      if (err || !data.session) throw new Error(err?.message || 'Verification failed.');
      const user = data.session.user, meta = user.user_metadata;
      await useAppStore.getState().loadAccount(user.id, meta?.nemo_finance, typeof meta?.full_name === 'string' ? meta.full_name : undefined);
      router.replace(useAppStore.getState().hasCompletedOnboarding ? '/(tabs)' : '/onboarding');
    } catch (e) { setError(e instanceof Error ? e.message : 'Verification failed.'); }
    finally { setBusy(false); }
  }
  async function resend() {
    setBusy(true); setError('');
    try {
      const auth = getSupabaseClient().auth;
      const result = mode === 'signup'
        ? await auth.resend({ type:'signup', email, options:{emailRedirectTo:authRedirectUrl()} })
        : await auth.signInWithOtp({ email, options:{emailRedirectTo:authRedirectUrl(), shouldCreateUser:false} });
      if (result.error) throw result.error;
      Alert.alert('Email sent', 'Check your inbox for a new code.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not resend.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={s.safe}><View style={s.page}><NemoMascot size={66}/>
    <Text style={s.title}>Check your email</Text><Text style={s.text}>Enter the verification code sent to {email}, or open the link on this device.</Text>
    <TextInput style={s.input} value={code} onChangeText={setCode} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={8} placeholder="Verification code"/>
    {error ? <Text style={s.error}>{error}</Text> : null}
    <Pressable disabled={busy} style={s.button} onPress={() => void verify()}>{busy ? <ActivityIndicator color="white"/> : <Text style={s.white}>Verify and continue</Text>}</Pressable>
    <Pressable disabled={busy} onPress={() => void resend()}><Text style={s.link}>Resend email</Text></Pressable>
    <Pressable onPress={() => router.replace('/sign-in')}><Text style={s.link}>Back to sign in</Text></Pressable>
  </View></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background},page:{flex:1,justifyContent:'center',padding:28,gap:18},
  title:{fontSize:30,fontWeight:'700',color:C.ink},text:{fontSize:16,lineHeight:24,color:C.inkSecondary},
  input:{padding:15,borderWidth:1,borderColor:C.border,borderRadius:12,backgroundColor:C.surface,color:C.ink},
  button:{padding:16,borderRadius:12,backgroundColor:C.forest,alignItems:'center'},white:{color:C.white,fontWeight:'700'},
  link:{color:C.forest,fontWeight:'600'},error:{color:'#9E2A2B'},
});
