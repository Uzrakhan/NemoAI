import React, { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../../src/components/NemoMascot';
import { useAppStore, type Conversation } from '../../src/store/useAppStore';
import { answerQuestion, getTotals } from '../../src/lib/finance';
import { getSupabaseClient } from '../../src/lib/supabase';
import { COLORS as C } from '../../src/theme/tokens';

export default function AIChatScreen() {
  const state = useAppStore();
  const messagesRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [active, setActive] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [history, setHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState('Ask about your financial profile');
  const [sharing, setSharing] = useState<'cloud'|'local'|null>(null);
  const conversation = state.conversations.find(c => c.id === active);
  async function persist(conversations: Conversation[]) {
    const old = useAppStore.getState().conversations;
    useAppStore.getState().updateFinance({ conversations });
    try { await useAppStore.getState().save(); }
    catch (e) { useAppStore.getState().updateFinance({ conversations: old }); Alert.alert('Could not save chat', e instanceof Error ? e.message : 'Try again.'); }
  }
  function chooseSharing(sendAfter = false) {
    Alert.alert('Nemo AI data sharing', 'Groq receives your question, recent chat and a financial summary through the Nemo API. You can use local guidance instead.', [
      {text:'Cancel',style:'cancel'},
      {text:'Local guidance',onPress:() => { setSharing('local'); setConnection('Local guidance'); if (sendAfter) void send('local'); }},
      {text:'Use Groq',onPress:() => { setSharing('cloud'); if (sendAfter) void send('cloud'); }},
    ]);
  }
  async function send(mode: 'cloud'|'local'|null = sharing) {
    const question = draft.trim();
    if (!question || busy) return;
    if (process.env.EXPO_PUBLIC_API_URL?.trim() && !mode) { chooseSharing(true); return; }
    setBusy(true);
    const previous = conversation?.messages.filter(m => m.role === 'user').at(-1)?.text;
    let reply = answerQuestion(question, state, previous);
    const api = process.env.EXPO_PUBLIC_API_URL?.trim();
    if (api && mode === 'cloud') {
      try {
        setConnection('Connecting to Groq…');
        const { data } = await getSupabaseClient().auth.getSession();
        const token = data.session?.access_token;
        if (token) {
          const totals = getTotals(state);
          const response = await fetch(api.replace(/\/$/, '') + '/chat', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({ question, history: conversation?.messages.slice(-8) || [], financial: {
              income: totals.income, expenses: totals.expenses, balance: totals.balance,
              savings: Number(state.onboardingProfile.currentSavings) || 0,
              transactions: totals.current.map(({category, amount}) => ({category, amount})),
              budgets: state.budgets, goals: state.goals,
            } }),
          });
          if (response.ok) {
            const body = await response.json() as { reply?: string };
            if (body.reply) { reply = body.reply; setConnection('Connected to Groq'); }
            else setConnection('Local guidance · empty Groq response');
          } else setConnection('Local guidance · API returned ' + response.status);
        } else setConnection('Local guidance · sign in again');
      } catch { setConnection('Local guidance · API unreachable'); }
    }
    const id = active || Date.now().toString();
    const next: Conversation = { id, messages: [...(conversation?.messages || []), { role: 'user', text: question }, { role: 'nemo', text: reply }].slice(-40) as Conversation['messages'] };
    const list = [...state.conversations.filter(c => c.id !== id), next].slice(-20);
    await persist(list);
    setActive(id); setDraft(''); setBusy(false);
  }
  return <SafeAreaView style={s.safe} edges={['top']}><KeyboardAvoidingView style={s.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={s.header}><NemoMascot size={42} mood={busy ? 'thinking' : 'happy'}/><View style={{flex:1}}><Text style={s.title}>Ask Nemo</Text><Text style={s.muted}>{connection}</Text></View></View>
    <View style={s.actions}><Pressable onPress={() => { setActive(null); setHistory(false); }}><Text style={s.link}>New chat</Text></Pressable>
      <Pressable onPress={() => setHistory(!history)}><Text style={s.link}>{history ? 'Close history' : 'History'}</Text></Pressable>
      <Pressable onPress={() => chooseSharing()}><Text style={s.link}>AI privacy</Text></Pressable></View>
    {history ? <ScrollView contentContainerStyle={s.body}>{state.conversations.length === 0 && <Text style={s.muted}>No saved conversations.</Text>}
      {[...state.conversations].reverse().map(c => <View style={s.bubble} key={c.id}><Pressable onPress={() => { setActive(c.id); setHistory(false); }}><Text style={s.titleSmall}>{c.messages[0]?.text || 'Conversation'}</Text></Pressable>
        <Pressable onPress={() => Alert.alert('Delete conversation?', '', [{text:'Cancel',style:'cancel'}, {text:'Delete',style:'destructive',onPress: () => { void persist(state.conversations.filter(x => x.id !== c.id)); if (active === c.id) setActive(null); }}])}><Text style={s.link}>Delete</Text></Pressable></View>)}</ScrollView>
    : <><ScrollView ref={messagesRef} onContentSizeChange={() => messagesRef.current?.scrollToEnd({animated:true})} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
      <View style={s.bubble}><Text style={s.text}>Hi {state.onboardingProfile.name || 'there'}. Ask me about your balance, spending or savings.</Text></View>
      {conversation?.messages.map((m,i) => <View key={i} style={[s.bubble, m.role === 'user' && s.user]}><Text style={[s.text, m.role === 'user' && s.white]}>{m.text}</Text></View>)}
      {!conversation && ['How much money is left this month?', 'Where am I spending most?'].map(q => <Pressable key={q} onPress={() => setDraft(q)}><Text style={s.link}>{q}</Text></Pressable>)}
    </ScrollView>
    <View style={s.inputRow}><TextInput style={s.input} value={draft} onChangeText={setDraft} placeholder="Ask about your money" maxLength={1000} editable={!busy} onSubmitEditing={() => void send()}/>
      <Pressable disabled={busy || !draft.trim()} onPress={() => void send()} style={s.button}><Text style={s.white}>{busy ? '…' : 'Send'}</Text></Pressable></View></>}
  </KeyboardAvoidingView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background}, header:{padding:20,flexDirection:'row',alignItems:'center',gap:12},
  title:{fontSize:25,fontWeight:'700',color:C.ink}, titleSmall:{fontSize:16,fontWeight:'600',color:C.ink},
  muted:{color:C.inkSecondary}, actions:{flexDirection:'row',gap:22,paddingHorizontal:22,paddingBottom:12},
  link:{color:C.forest,fontWeight:'600',paddingVertical:6}, body:{padding:22,gap:12},
  bubble:{backgroundColor:C.surface,borderRadius:14,padding:14,gap:6,borderWidth:1,borderColor:C.border},
  user:{backgroundColor:C.forest,alignSelf:'flex-end',borderColor:C.forest}, text:{color:C.ink,fontSize:16,lineHeight:23},
  white:{color:C.white,fontWeight:'600'}, inputRow:{flexDirection:'row',gap:8,padding:14},
  input:{flex:1,borderWidth:1,borderColor:C.border,borderRadius:12,padding:12,backgroundColor:C.surfaceElevated,color:C.ink},
  button:{backgroundColor:C.forest,borderRadius:12,padding:14,justifyContent:'center'},
});
