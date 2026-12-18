import React, { useEffect, useState } from 'react';
import { Alert, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSupabaseClient } from '../src/lib/supabase';
import { useAppStore, type Transaction } from '../src/store/useAppStore';
import { categories } from '../src/lib/finance';
import { COLORS as C } from '../src/theme/tokens';

function AmountField({value, onChange}: {value:number; onChange:(n:number) => void}) {
  const [text,setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);
  return <TextInput style={s.input} keyboardType="numbers-and-punctuation" value={text}
    onChangeText={v => {
      if (!/^-?\d*(?:\.\d{0,2})?$/.test(v)) return;
      setText(v);
      if (v && v !== '-' && v !== '.' && v !== '-.') onChange(Number(v));
    }}
    onBlur={() => setText(String(value))}
  />;
}

export default function StatementScreen() {
  const router = useRouter();
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  function trySample() {
    const now = new Date();
    const date = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    setFile(null);
    setPreview('Fictional sample statement · for demonstration only');
    setRows([
      {id:'sample-1',title:'Sample payroll',category:'Income',amount:2400,date},
      {id:'sample-2',title:'Sample groceries',category:'Groceries',amount:-72.5,date},
      {id:'sample-3',title:'Sample streaming',category:'Subscriptions',amount:-14.99,date},
    ]);
  }
  function isDuplicate(row: Transaction) {
    return useAppStore.getState().transactions.some(t => t.date === row.date && t.amount === row.amount && t.title.trim().toLowerCase() === row.title.trim().toLowerCase());
  }
  async function choose() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
      if (!result.canceled) { setFile(result.assets[0]); setRows([]); setPreview(''); }
    } catch { Alert.alert('Could not open files'); }
  }
  async function processFile() {
    const api = process.env.EXPO_PUBLIC_API_URL?.trim();
    if (!file || !api) { Alert.alert('API required', 'Set EXPO_PUBLIC_API_URL to your running API address.'); return; }
    setBusy(true);
    try {
      const { data } = await getSupabaseClient().auth.getSession();
      if (!data.session) throw new Error('Please sign in again.');
      const form = new FormData();
      form.append('file', { uri: file.uri, name: file.name, type: 'application/pdf' } as unknown as Blob);
      const response = await fetch(api.replace(/\/$/,'') + '/statements', { method: 'POST', headers: { Authorization: 'Bearer ' + data.session.access_token }, body: form });
      const body = await response.json() as { error?: string; transactions?: Omit<Transaction,'id'>[]; preview?: string };
      if (!response.ok || !body.transactions) throw new Error(body.error || 'Could not process PDF.');
      setPreview(body.preview || '');
      setRows(body.transactions.map((r,i) => ({...r, id: Date.now() + '-' + i })));
    } catch (e) { Alert.alert('Processing failed', e instanceof Error ? e.message : 'Check the API connection.'); }
    finally { setBusy(false); }
  }
  function change(i: number, patch: Partial<Transaction>) { setRows(old => old.map((r,j) => j === i ? {...r,...patch} : r)); }
  async function importRows() {
    if (rows.some(r => !r.title.trim() || !Number.isFinite(r.amount) || r.amount === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || Number.isNaN(Date.parse(r.date)))) {
      Alert.alert('Check the rows', 'Each row needs a description, valid date and nonzero amount.'); return;
    }
    const state = useAppStore.getState();
    const old = state.transactions;
    const selected = skipDuplicates ? rows.filter(r => !isDuplicate(r)) : rows;
    if (!selected.length) { Alert.alert('Nothing to import', 'All rows already exist.'); return; }
    state.updateFinance({ transactions: [...selected.map(r => ({...r,id:Date.now().toString() + '-' + r.id})), ...old] });
    setBusy(true);
    try {
      if (state.hasCompletedOnboarding) await state.save();
      router.back();
    } catch (e) { state.updateFinance({ transactions: old }); Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={s.link}>← Back</Text></Pressable>
    <Text style={s.title}>Import bank statement</Text>
    <Text style={s.text}>Select a text-based PDF. Processing sends the file to your configured Nemo API. Review every extracted row before importing.</Text>
    <Pressable style={s.button} onPress={() => void choose()}><Text style={s.white}>Choose PDF</Text></Pressable>
    <Pressable onPress={trySample}><Text style={s.link}>Try a fictional sample statement</Text></Pressable>
    {file && <View style={s.card}><Text style={s.text}>{file.name} · {Math.ceil((file.size || 0)/1024)} KB</Text>
      <Text style={s.text}>PDF selected</Text>
      <Pressable style={s.button} disabled={busy} onPress={() => void processFile()}>{busy ? <ActivityIndicator color="white"/> : <Text style={s.white}>Process PDF</Text>}</Pressable></View>}
    {preview && <View style={s.card}><Text style={s.link}>Document text preview</Text><Text selectable style={s.text}>{preview}</Text></View>}
    {rows.length > 0 && <><Text style={s.title}>Review {rows.length} transactions</Text>
      <Text style={s.text}>Income {rows.reduce((n,r) => n + Math.max(0,r.amount || 0),0).toFixed(2)} · Expenses {rows.reduce((n,r) => n + Math.max(0,-r.amount || 0),0).toFixed(2)} USD</Text>
      <Text style={s.text}>Negative amounts are expenses. Review dates, categories and amounts.</Text>
      {rows.some(isDuplicate) && <Pressable onPress={() => setSkipDuplicates(!skipDuplicates)}><Text style={s.link}>{skipDuplicates ? '✓ Skipping matching existing rows' : 'Including matching existing rows'} · Tap to change</Text></Pressable>}
      {rows.map((r,i) => <View key={r.id} style={s.card}>
        {isDuplicate(r) && <Text style={s.link}>Matches an existing transaction</Text>}
        <TextInput style={s.input} value={r.title} onChangeText={title => change(i,{title})}/>
        <TextInput style={s.input} value={r.date} onChangeText={date => change(i,{date})}/>
        <AmountField value={r.amount} onChange={amount => change(i,{amount,category:amount > 0 ? 'Income' : r.category === 'Income' ? 'Other' : r.category})}/>
        <View style={s.wrap}>{[...categories,'Income'].map(c => <Pressable key={c} onPress={() => change(i,{category:c, amount: c === 'Income' ? Math.abs(r.amount) : -Math.abs(r.amount)})}><Text style={r.category === c ? s.link : s.text}>{c}</Text></Pressable>)}</View>
        <Pressable onPress={() => setRows(old => old.filter(x => x.id !== r.id))}><Text style={s.link}>Remove row</Text></Pressable>
      </View>)}
      <Pressable style={s.button} disabled={busy} onPress={() => void importRows()}><Text style={s.white}>Import reviewed rows</Text></Pressable>
    </>}
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background}, page:{padding:22,gap:14}, title:{fontSize:26,fontWeight:'700',color:C.ink},
  text:{color:C.inkSecondary,fontSize:15}, link:{color:C.forest,fontWeight:'600'}, button:{backgroundColor:C.forest,padding:14,borderRadius:12,alignItems:'center'},
  white:{color:C.white,fontWeight:'600'}, card:{backgroundColor:C.surface,padding:16,borderRadius:14,gap:10,borderWidth:1,borderColor:C.border},
  input:{borderWidth:1,borderColor:C.border,borderRadius:8,padding:10,color:C.ink}, wrap:{flexDirection:'row',flexWrap:'wrap',gap:10},
});
