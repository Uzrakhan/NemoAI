import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSupabaseClient } from '../../src/lib/supabase';
import { useAppStore } from '../../src/store/useAppStore';
import { NemoMascot } from '../../src/components/NemoMascot';
import { COLORS as C } from '../../src/theme/tokens';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const url = Linking.useURL();
  const handled = useRef(false);
  const [error, setError] = useState('');
  useEffect(() => {
    async function finish() {
      const incoming = url || await Linking.getInitialURL();
      const parsed = incoming ? new URL(incoming) : null;
      const query = parsed?.searchParams || new URLSearchParams();
      const fragment = new URLSearchParams(parsed?.hash.replace(/^#/, '') || '');
      const get = (key: string) => query.get(key) || fragment.get(key) || (typeof params[key] === 'string' ? params[key] as string : null);
      const code = get('code'), access = get('access_token'), refresh = get('refresh_token');
      const tokenHash = get('token_hash'), type = get('type');
      const failure = get('error_description') || get('error');
      if (!code && !(access && refresh) && !tokenHash && !failure) {
        setError('This link has no sign-in information. Return to sign in and request a new link or code.');
        return;
      }
      if (handled.current) return;
      handled.current = true;
      try {
        if (failure) throw new Error(failure);
        const auth = getSupabaseClient().auth;
        const result = code ? await auth.exchangeCodeForSession(code)
          : access && refresh ? await auth.setSession({ access_token: access, refresh_token: refresh })
          : tokenHash && (type === 'signup' || type === 'email' || type === 'magiclink' || type === 'invite')
            ? await auth.verifyOtp({ token_hash: tokenHash, type })
            : null;
        if (!result || result.error || !result.data.session) throw new Error(result?.error?.message || 'This link has expired. Request a new code.');
        const user = result.data.session.user;
        const meta = user.user_metadata;
        await useAppStore.getState().loadAccount(user.id, meta?.nemo_finance, typeof meta?.full_name === 'string' ? meta.full_name : undefined);
        router.replace(useAppStore.getState().hasCompletedOnboarding ? '/(tabs)' : '/onboarding');
      } catch (e) { setError(e instanceof Error ? e.message : 'Unable to verify this link.'); }
    }
    void finish().catch(() => setError('Unable to read this link. Request a new code.'));
  }, [url, params, router]);
  return <SafeAreaView style={s.page}><NemoMascot size={70}/><Text style={s.title}>Verify your account</Text>
    {error ? <><Text style={s.text}>{error}</Text><Pressable onPress={() => router.replace('/sign-in')}><Text style={s.link}>Return to sign in</Text></Pressable></>
      : <ActivityIndicator color={C.forest}/>}</SafeAreaView>;
}
const s = StyleSheet.create({
  page:{flex:1,justifyContent:'center',alignItems:'center',padding:28,gap:18,backgroundColor:C.background},
  title:{fontSize:26,fontWeight:'700',color:C.ink},text:{fontSize:16,lineHeight:24,color:C.inkSecondary,textAlign:'center'},
  link:{fontWeight:'700',color:C.forest},
});
