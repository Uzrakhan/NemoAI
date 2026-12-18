import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useAppStore } from '../src/store/useAppStore';
import { StatusBar } from 'expo-status-bar';
import { getSupabaseClient } from '../src/lib/supabase';

export default function RootLayout() {
  const router = useRouter();
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(response => {
      if (useAppStore.getState().userId && response.notification.request.content.data?.screen === 'budgets') {
        router.push('/(tabs)/budgets');
      }
      void Notifications.clearLastNotificationResponseAsync();
    });
    return () => sub.remove();
  }, [router]);
  useEffect(() => {
    let client: ReturnType<typeof getSupabaseClient> | undefined;
    try { client = getSupabaseClient(); } catch { return; }
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') client?.auth.startAutoRefresh();
      else client?.auth.stopAutoRefresh();
    });
    return () => { sub.remove(); client?.auth.stopAutoRefresh(); };
  }, []);
  return <><StatusBar style="dark" /><Stack screenOptions={{ headerShown: false }} /></>;
}
