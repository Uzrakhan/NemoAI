import React, { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../../src/components/NemoMascot';
import { useAppStore, type OnboardingProfile } from '../../src/store/useAppStore';
import { COLORS as C } from '../../src/theme/tokens';

type Speech = typeof import('expo-speech-recognition');
let speech: Speech | null = null;
try { speech = require('expo-speech-recognition') as Speech; } catch { /* Native module requires a development build. */ }
const questions: { key: 'name'|'age'|'monthlyIncome'|'monthlyExpenses'|'currentSavings'|'currentDebt'; label: string; numeric?: boolean }[] = [
  {key:'name',label:'What should Nemo call you?'},
  {key:'age',label:'How old are you?',numeric:true},
  {key:'monthlyIncome',label:'What is your monthly income in dollars?',numeric:true},
  {key:'monthlyExpenses',label:'What are your monthly expenses in dollars?',numeric:true},
  {key:'currentSavings',label:'How much have you saved?',numeric:true},
  {key:'currentDebt',label:'How much debt do you have?',numeric:true},
];
function VoiceForm({ native }: { native: Speech | null }) {
  const router = useRouter();
  const profile = useAppStore(s => s.onboardingProfile);
  const update = useAppStore(s => s.updateOnboardingProfile);
  const [step, setStep] = useState(0);
  const [listening, setListening] = useState(false);
  const current = useRef(step); current.current = step;
  const q = questions[step];
  // This component always receives the same native module for its lifetime.
  if (native) {
    native.useSpeechRecognitionEvent('result', event => {
      if (!event.isFinal) return;
      const question = questions[current.current];
      const text = event.results[0]?.transcript?.trim() || '';
      if (!text) return;
      const value = question.numeric ? (text.replace(/,/g,'').match(/\d+(?:\.\d+)?/)?.[0] || '') : text;
      if (value) update({ [question.key]: value } as Partial<OnboardingProfile>);
      else Alert.alert('Try again', 'Please say the amount in digits or type it below.');
    });
    native.useSpeechRecognitionEvent('end', () => setListening(false));
    native.useSpeechRecognitionEvent('error', () => setListening(false));
  }
  async function listen() {
    if (!native) { Alert.alert('Voice unavailable', 'Use a Nemo development build for speech recognition, or type your answer.'); return; }
    if (listening) { native.ExpoSpeechRecognitionModule.stop(); return; }
    try {
      const permission = await native.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) { Alert.alert('Permission needed', 'Allow microphone and speech access to use voice mode.'); return; }
      setListening(true);
      native.ExpoSpeechRecognitionModule.start({ lang:'en-US', interimResults:false, continuous:false });
    } catch { setListening(false); Alert.alert('Voice unavailable', 'You can type your answer below.'); }
  }
  function next() {
    if (listening) native?.ExpoSpeechRecognitionModule.stop();
    if (step < questions.length-1) setStep(step+1);
    else router.replace('/onboarding/flow');
  }
  return <SafeAreaView style={s.safe}><View style={s.page}>
    <Pressable onPress={() => router.back()}><Text style={s.link}>← Back</Text></Pressable>
    <NemoMascot size={76}/>
    <Text style={s.muted}>Voice setup · {step+1} of {questions.length}</Text>
    <Text style={s.title}>{q.label}</Text>
    <Text style={s.muted}>Speak your answer or enter it below. You can review all details in the next step.</Text>
    <TextInput style={s.input} value={profile[q.key]} keyboardType={q.numeric ? 'decimal-pad' : 'default'} onChangeText={v => update({[q.key]:v})}/>
    <Pressable style={s.button} onPress={() => void listen()}><Text style={s.white}>{listening ? 'Stop listening' : 'Use microphone'}</Text></Pressable>
    <Pressable onPress={next}><Text style={s.link}>Continue →</Text></Pressable>
  </View></SafeAreaView>;
}
export default function VoiceOnboarding() { return <VoiceForm native={speech}/>; }
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background}, page:{padding:24,gap:18}, title:{fontSize:30,fontWeight:'700',color:C.ink},
  muted:{color:C.inkSecondary,fontSize:15}, input:{borderWidth:1,borderColor:C.border,borderRadius:12,padding:14,color:C.ink,backgroundColor:C.surface},
  button:{backgroundColor:C.forest,padding:15,borderRadius:12,alignItems:'center'},white:{color:C.white,fontWeight:'600'},link:{color:C.forest,fontWeight:'600'},
});
