import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore, type Budget, type Goal } from '../../src/store/useAppStore';
import { categories, getTotals, getCategoryTotals, money } from '../../src/lib/finance';
import { COLORS as C } from '../../src/theme/tokens';

export default function BudgetsScreen() {
  const state = useAppStore();
  const [category,setCategory] = useState('Monthly total');
  const [limit,setLimit] = useState('');
  const [name,setName] = useState('');
  const [target,setTarget] = useState('');
  const [saved,setSaved] = useState('');
  const [busy,setBusy] = useState(false);
  const [editingGoal,setEditingGoal] = useState<string | null>(null);
  const [goalAmount,setGoalAmount] = useState('');
  async function persist(patch: {budgets?: Budget[]; goals?: Goal[]}) {
    const old = { budgets: state.budgets, goals: state.goals };
    setBusy(true); state.updateFinance(patch);
    try { await state.save(); setLimit(''); setName(''); setTarget(''); setSaved(''); }
    catch (e) { state.updateFinance(old); Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.'); }
    finally { setBusy(false); }
  }
  function addBudget() {
    const n = Number(limit);
    if (!Number.isFinite(n) || n <= 0) { Alert.alert('Enter a positive budget'); return; }
    void persist({ budgets: [...state.budgets.filter(b => b.category !== category), {category,limit:n}] });
  }
  function addGoal() {
    const n = Number(target), v = Number(saved || 0);
    if (!name.trim() || !Number.isFinite(n) || n <= 0 || !Number.isFinite(v) || v < 0) { Alert.alert('Check goal details'); return; }
    void persist({goals:[...state.goals,{id:Date.now().toString(),name:name.trim(),target:n,saved:v}]});
  }
  const totals = getTotals(state);
  return <SafeAreaView style={s.safe} edges={['top']}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <Text style={s.title}>Budgets & goals</Text>
    <Text style={s.muted}>Set limits for recorded spending and track your savings targets.</Text>
    <View style={s.card}><Text style={s.sub}>Set a monthly budget</Text>
      <View style={s.wrap}>{['Monthly total',...categories].map(c => <Pressable key={c} style={[s.chip,category===c && s.active]} onPress={() => setCategory(c)}><Text style={category===c ? s.white : s.text}>{c}</Text></Pressable>)}</View>
      <TextInput style={s.input} placeholder="Limit (USD)" keyboardType="decimal-pad" value={limit} onChangeText={setLimit}/>
      <Pressable disabled={busy} style={s.button} onPress={addBudget}><Text style={s.white}>Save budget</Text></Pressable>
    </View>
    {state.budgets.map(b => {
      const spent = b.category === 'Monthly total' ? totals.expenses : (getCategoryTotals(state)[b.category] || 0);
      return <View key={b.category} style={s.card}><Text style={s.sub}>{b.category}</Text><Text style={s.text}>{money(spent)} / {money(b.limit)}</Text>
        <View style={s.track}><View style={[s.fill,{width: Math.min(100,spent/b.limit*100)+'%'}]}/></View>
        <Pressable disabled={busy} onPress={() => {setCategory(b.category);setLimit(String(b.limit));}}><Text style={s.link}>Edit limit</Text></Pressable>
        <Pressable disabled={busy} onPress={() => void persist({budgets:state.budgets.filter(x => x.category!==b.category)})}><Text style={s.link}>Remove</Text></Pressable>
      </View>;
    })}
    <View style={s.card}><Text style={s.sub}>New savings goal</Text>
      <TextInput style={s.input} placeholder="Goal name" value={name} onChangeText={setName}/>
      <TextInput style={s.input} placeholder="Target (USD)" keyboardType="decimal-pad" value={target} onChangeText={setTarget}/>
      <TextInput style={s.input} placeholder="Saved so far (USD)" keyboardType="decimal-pad" value={saved} onChangeText={setSaved}/>
      <Pressable disabled={busy} style={s.button} onPress={addGoal}><Text style={s.white}>Add goal</Text></Pressable>
    </View>
    {state.goals.map(g => <View key={g.id} style={s.card}><Text style={s.sub}>{g.name}</Text><Text style={s.text}>{money(g.saved)} / {money(g.target)}</Text>
      <View style={s.track}><View style={[s.fill,{width: Math.min(100,g.saved/g.target*100)+'%'}]}/></View>
      {editingGoal === g.id ? <>
        <TextInput style={s.input} value={goalAmount} onChangeText={setGoalAmount} keyboardType="decimal-pad"/>
        <Pressable disabled={busy} onPress={() => {
          const n = Number(goalAmount);
          if (!goalAmount.trim() || !Number.isFinite(n) || n < 0) { Alert.alert('Enter a valid amount'); return; }
          setEditingGoal(null);
          void persist({goals:state.goals.map(x=>x.id===g.id?{...x,saved:n}:x)});
        }}><Text style={s.link}>Save amount</Text></Pressable>
      </> : <Pressable onPress={() => {setEditingGoal(g.id); setGoalAmount(String(g.saved));}}><Text style={s.link}>Update saved amount</Text></Pressable>}
      <Pressable disabled={busy} onPress={() => void persist({goals:state.goals.filter(x=>x.id!==g.id)})}><Text style={s.link}>Remove</Text></Pressable>
    </View>)}
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background}, page:{padding:22,gap:14,paddingBottom:40}, title:{fontSize:30,fontWeight:'700',color:C.ink},
  sub:{fontSize:19,fontWeight:'700',color:C.ink}, muted:{color:C.inkSecondary}, text:{color:C.ink},
  card:{backgroundColor:C.surface,borderRadius:16,padding:16,gap:12,borderWidth:1,borderColor:C.border},
  wrap:{flexDirection:'row',flexWrap:'wrap',gap:8}, chip:{borderWidth:1,borderColor:C.border,padding:8,borderRadius:20}, active:{backgroundColor:C.forest},
  input:{borderWidth:1,borderColor:C.border,borderRadius:10,padding:12,color:C.ink,backgroundColor:C.surfaceElevated},
  button:{backgroundColor:C.forest,padding:14,borderRadius:10,alignItems:'center'}, white:{color:C.white,fontWeight:'600'}, link:{color:C.forest,fontWeight:'600'},
  track:{height:8,borderRadius:4,backgroundColor:C.border,overflow:'hidden'}, fill:{height:'100%',backgroundColor:C.forest},
});
