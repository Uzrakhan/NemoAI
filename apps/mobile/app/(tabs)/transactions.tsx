import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppStore, type Transaction } from '../../src/store/useAppStore';
import { categories, money } from '../../src/lib/finance';
import { COLORS as C } from '../../src/theme/tokens';

export default function TransactionsScreen() {
  const router = useRouter();
  const { transactions, updateFinance, save } = useAppStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<'expense'|'income'>('expense');
  const [category, setCategory] = useState('Groceries');
  const [date, setDate] = useState(new Date().toISOString().slice(0,10));
  const [busy, setBusy] = useState(false);
  function clear() { setEditing(null); setTitle(''); setAmount(''); setKind('expense'); setCategory('Groceries'); setDate(new Date().toISOString().slice(0,10)); }
  async function persist(next: Transaction[]) {
    const old = useAppStore.getState().transactions;
    setBusy(true); updateFinance({ transactions: next });
    try { await save(); clear(); }
    catch (e) { updateFinance({ transactions: old }); Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.'); }
    finally { setBusy(false); }
  }
  function submit() {
    const n = Number(amount);
    if (!title.trim() || !Number.isFinite(n) || n <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) {
      Alert.alert('Check your entries', 'Enter a description, positive amount and valid date (YYYY-MM-DD).'); return;
    }
    const item: Transaction = { id: editing || Date.now().toString(), title: title.trim(), amount: kind === 'income' ? n : -n, category: kind === 'income' ? 'Income' : category, date };
    void persist(editing ? transactions.map(t => t.id === editing ? item : t) : [item, ...transactions]);
  }
  return <SafeAreaView style={s.safe} edges={['top']}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <Text style={s.heading}>Transactions</Text>
    <Text style={s.muted}>Track income and expenses added after your starting estimates.</Text>
    <Pressable onPress={() => router.push('/statement')}><Text style={s.link}>Import PDF statement</Text></Pressable>
    <View style={s.card}>
      <Text style={s.sub}>{editing ? 'Edit transaction' : 'Add transaction'}</Text>
      <View style={s.wrap}>{(['expense','income'] as const).map(k => <Pressable key={k} onPress={() => setKind(k)} style={[s.chip, kind === k && s.selected]}><Text style={kind === k && s.white}>{k === 'expense' ? 'Expense' : 'Income'}</Text></Pressable>)}</View>
      <TextInput style={s.input} placeholder="Description" value={title} onChangeText={setTitle} />
      <TextInput style={s.input} placeholder="Amount (USD)" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
      <TextInput style={s.input} placeholder="YYYY-MM-DD" value={date} onChangeText={setDate} autoCapitalize="none" />
      {kind === 'expense' && <View style={s.wrap}>{categories.map(c => <Pressable key={c} onPress={() => setCategory(c)} style={[s.chip, category === c && s.selected]}><Text style={category === c && s.white}>{c}</Text></Pressable>)}</View>}
      <Pressable disabled={busy} onPress={submit} style={s.button}><Text style={s.white}>{busy ? 'Saving…' : 'Save transaction'}</Text></Pressable>
      {editing && <Pressable onPress={clear}><Text style={s.link}>Cancel edit</Text></Pressable>}
    </View>
    <Text style={s.sub}>Recorded activity</Text>
    {!transactions.length && <Text style={s.muted}>No transactions yet.</Text>}
    {transactions.map(t => <View style={s.card} key={t.id}>
      <Text style={s.sub}>{t.title} · {money(t.amount)}</Text><Text style={s.muted}>{t.category} · {t.date}</Text>
      <View style={s.wrap}><Pressable onPress={() => { setEditing(t.id); setTitle(t.title); setAmount(String(Math.abs(t.amount))); setKind(t.amount > 0 ? 'income' : 'expense'); setCategory(t.category); setDate(t.date); }}><Text style={s.link}>Edit</Text></Pressable>
      <Pressable disabled={busy} onPress={() => Alert.alert('Delete transaction?', t.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void persist(transactions.filter(x => x.id !== t.id)) }])}><Text style={s.link}>Delete</Text></Pressable></View>
    </View>)}
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background }, page: { padding: 22, gap: 14, paddingBottom: 36 },
  heading: { fontSize: 30, fontWeight: '700', color: C.ink }, sub: { fontSize: 18, fontWeight: '700', color: C.ink },
  muted: { color: C.inkSecondary, fontSize: 14 }, card: { backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: C.border },
  input: { borderWidth: 1, borderColor: C.border, backgroundColor: C.surfaceElevated, padding: 12, borderRadius: 10, color: C.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { borderWidth: 1, borderColor: C.border, padding: 8, borderRadius: 20 },
  selected: { backgroundColor: C.forest }, white: { color: C.white, fontWeight: '600' }, button: { backgroundColor: C.forest, padding: 14, alignItems: 'center', borderRadius: 10 },
  link: { color: C.forest, fontWeight: '600', padding: 4 },
});
