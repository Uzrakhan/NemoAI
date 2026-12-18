import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { spendCheck } from '../src/lib/spendCheck';
import { categories, money } from '../src/lib/finance';
import { NemoMascot } from '../src/components/NemoMascot';
import { COLORS as C, FONTS } from '../src/theme/tokens';

export default function SpendCheck() {
  const router = useRouter();
  const state = useAppStore();
  const [amount,setAmount] = useState('');
  const [buffer,setBuffer] = useState(String(state.spendingBuffer || 0));
  const [title,setTitle] = useState('');
  const [category,setCategory] = useState('Shopping');
  const [busy,setBusy] = useState(false);
  const purchase = Number(amount);
  const reserve = Number(buffer);
  const result = spendCheck({...state, spendingBuffer:Number.isFinite(reserve) ? reserve : 0}, Number.isFinite(purchase) ? purchase : 0);
  const valid = Boolean(amount.trim() && buffer.trim()) && Number.isFinite(purchase) && purchase > 0 && Number.isFinite(reserve) && reserve >= 0;
  async function saveBuffer() {
    if (!buffer.trim() || !Number.isFinite(reserve) || reserve < 0) { Alert.alert('Enter a valid buffer'); return; }
    const old = state.spendingBuffer;
    setBusy(true); state.updateFinance({spendingBuffer:reserve});
    try { await state.save(); Alert.alert('Buffer saved'); }
    catch (e) { state.updateFinance({spendingBuffer:old}); Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.'); }
    finally { setBusy(false); }
  }
  async function record() {
    if (!valid || !title.trim()) { Alert.alert('Add a purchase name and valid amount'); return; }
    const old = state.transactions;
    const now = new Date();
    const date = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const oldBuffer = state.spendingBuffer;
    setBusy(true);
    state.updateFinance({transactions:[{id:Date.now().toString(),title:title.trim(),category,amount:-purchase,date},...old],spendingBuffer:reserve});
    try { await state.save(); router.back(); }
    catch (e) { state.updateFinance({transactions:old,spendingBuffer:oldBuffer}); Alert.alert('Could not save',e instanceof Error ? e.message : 'Try again.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.safe} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => router.back()}><Text style={s.link}>← Dashboard</Text></Pressable>
      <View style={s.header}><View style={{flex:1}}><Text style={s.kicker}>NEMO TOOL</Text><Text style={s.title}>Spend Check</Text></View><NemoMascot size={64} mood={valid && !result.withinBuffer ? 'thinking':'happy'}/></View>
      <Text style={s.text}>Try a purchase before you make it. Adjust the cushion you want to keep for the rest of the month.</Text>
      <View style={s.card}><Text style={s.label}>Purchase amount · USD</Text>
        <TextInput style={s.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="e.g. 85"/>
        <Text style={s.label}>Protected cushion · USD</Text>
        <TextInput style={s.input} value={buffer} onChangeText={setBuffer} keyboardType="decimal-pad" placeholder="e.g. 300"/>
        <Pressable disabled={busy} onPress={() => void saveBuffer()}><Text style={s.link}>Save cushion</Text></Pressable>
      </View>
      <View style={[s.result,valid && !result.withinBuffer && s.caution]}>
        <Text style={s.resultKicker}>PROJECTED AFTER PURCHASE</Text>
        <Text style={s.figure}>{valid ? money(result.after) : '—'}</Text>
        <Text style={s.resultText}>{valid ? result.withinBuffer ? 'Your projected balance stays above your cushion.' : 'This purchase would take you below your cushion.' : 'Enter a purchase amount to see the impact.'}</Text>
        <View style={s.rule}/>
        <Text style={s.resultText}>Before purchase {money(result.balance)} · Cushion {money(result.buffer)}</Text>
        <Text style={s.resultText}>Daily pace {money(result.dailyPace)} across {result.daysLeft} days left</Text>
      </View>
      {valid && <View style={s.card}><Text style={s.label}>Already bought it?</Text>
        <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Purchase name"/>
        <View style={s.wrap}>{categories.map(c => <Pressable key={c} style={[s.chip,category===c && s.selected]} onPress={() => setCategory(c)}><Text style={category===c?s.white:s.text}>{c}</Text></Pressable>)}</View>
        <Pressable disabled={busy} style={s.button} onPress={() => Alert.alert('Record this purchase?','This adds an expense to Nemo. It does not move money.',[{text:'Cancel',style:'cancel'},{text:'Record',onPress:() => void record()}])}><Text style={s.white}>Record expense</Text></Pressable>
      </View>}
      <Text style={s.note}>Uses your monthly estimates and recorded transactions. This is a planning estimate, not your bank balance.</Text>
    </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background},page:{padding:24,gap:16,paddingBottom:40},header:{flexDirection:'row',alignItems:'center'},
  kicker:{fontSize:11,letterSpacing:2,fontWeight:'700',color:C.sage},title:{fontFamily:FONTS.serif,fontSize:36,fontWeight:'700',color:C.ink},
  text:{color:C.inkSecondary,fontSize:15,lineHeight:22},label:{color:C.ink,fontSize:15,fontWeight:'700'},
  card:{backgroundColor:C.surfaceElevated,borderRadius:20,padding:18,gap:12,borderWidth:1,borderColor:C.border},
  input:{borderWidth:1,borderColor:C.border,borderRadius:12,padding:14,fontSize:17,color:C.ink,backgroundColor:C.background},
  link:{color:C.forest,fontWeight:'700',paddingVertical:4},result:{backgroundColor:C.forest,borderRadius:22,padding:22,gap:9},
  caution:{backgroundColor:'#774524'},resultKicker:{color:'#D3E4D8',fontWeight:'700',fontSize:11,letterSpacing:1.4},
  figure:{color:C.white,fontFamily:FONTS.serif,fontSize:38,fontWeight:'700'},resultText:{color:C.white,fontSize:15,lineHeight:21},
  rule:{height:1,backgroundColor:'rgba(255,255,255,.25)',marginVertical:4},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},
  chip:{borderWidth:1,borderColor:C.border,borderRadius:20,padding:9},selected:{backgroundColor:C.forest},white:{color:C.white,fontWeight:'600'},
  button:{backgroundColor:C.forest,padding:15,alignItems:'center',borderRadius:12},note:{color:C.inkMuted,fontSize:12,lineHeight:18},
});
