import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const storage = {
  async getItem(key: string) {
    const count = Number(await SecureStore.getItemAsync(key + '.count')) || 0;
    if (!count) return null;
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(key + '.' + i)));
    return parts.some(p => p === null) ? null : parts.join('');
  },
  async setItem(key: string, value: string) {
    const oldCount = Number(await SecureStore.getItemAsync(key + '.count')) || 0;
    const parts = value.match(/.{1,1500}/gs) || [''];
    await Promise.all(parts.map((part, i) => SecureStore.setItemAsync(key + '.' + i, part)));
    await SecureStore.setItemAsync(key + '.count', String(parts.length));
    await Promise.all(Array.from({ length: Math.max(0, oldCount - parts.length) }, (_, i) => SecureStore.deleteItemAsync(key + '.' + (i + parts.length))));
  },
  async removeItem(key: string) {
    const count = Number(await SecureStore.getItemAsync(key + '.count')) || 0;
    await SecureStore.deleteItemAsync(key + '.count');
    await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(key + '.' + i)));
  },
};
let client: SupabaseClient | null = null;
export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';
  if (!url || !key) throw new Error('Configure Supabase in apps/mobile/.env.');
  client = createClient(url, key, { auth: { storage, flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  return client;
}
