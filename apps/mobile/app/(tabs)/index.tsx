import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NemoMascot } from '../../src/components/NemoMascot';
import { SpendingRing } from '../../src/components/SpendingRing';
import { ScanLine, FileUp } from 'lucide-react-native';
import { useAppStore } from '../../src/store/useAppStore';
import { getTotals, getCategoryTotals, money } from '../../src/lib/finance';
import { COLORS as C, FONTS } from '../../src/theme/tokens';

export default function HomeDashboardScreen() {
  const state = useAppStore();
  const router = useRouter();
  const {income,expenses,balance,current} = getTotals(state);
  const byCategory = getCategoryTotals(state);
  const top = Object.entries(byCategory).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1])[0];
  return <SafeAreaView style={s.safe} edges={['top']}><ScrollView contentContainerStyle={s.page}>
    <View style={s.header}><View><Text style={s.kicker}>MONTHLY OVERVIEW</Text><Text style={s.title}>Hello, {state.onboardingProfile.name || 'there'}.</Text></View><NemoMascot size={46}/></View>
    <View style={s.hero}><View style={s.heroTop}><View style={{flex:1}}><Text style={s.light}>Estimated monthly balance</Text><Text style={s.amount}>{money(balance)}</Text></View>
      <SpendingRing income={income} expenses={expenses}/></View>
      <View style={s.meter} accessibilityLabel="Estimated income and expense comparison">
        <View style={[s.meterSpent,{width: (income > 0 ? Math.min(100, expenses / income * 100) : expenses > 0 ? 100 : 0) + '%'}]}/>
        <View style={s.meterLeft}/>
      </View>
      <View style={s.split}><View><Text style={s.light}>Income</Text><Text style={s.white}>{money(income)}</Text></View><View><Text style={s.light}>Expenses</Text><Text style={s.white}>{money(expenses)}</Text></View></View>
    </View>
    <Pressable accessibilityRole="button" onPress={() => router.push('/spend-check')} style={({pressed}) => [s.feature, pressed && {opacity:0.85}]}>
      <View style={s.featureTop}><Text style={s.featureKicker}>NEMO TOOL</Text><ScanLine size={23} color="#624B24"/></View>
      <Text style={s.featureTitle}>Spend Check</Text>
      <Text style={s.featureText}>See how a purchase changes your month before you commit.</Text>
      <View style={s.featurePill}><Text style={s.featurePillText}>Try a purchase  →</Text></View>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push('/statement')} style={s.importRow}>
      <View style={s.importIcon}><FileUp size={22} color={C.forest}/></View>
      <View style={{flex:1}}><Text style={s.importTitle}>Import a bank statement</Text><Text style={s.note}>Review transactions before adding them</Text></View>
      <Text style={s.link}>→</Text>
    </Pressable>
    <View style={s.card}><View style={s.header}><NemoMascot size={42}/><Text style={s.sub}>Nemo’s insight</Text></View>
      <Text style={s.text}>{top ? 'Your largest recorded expense category this month is ' + top[0] + ' at ' + money(top[1]) + '.' : balance > 0 ? 'Your starting estimate leaves ' + money(balance) + ' this month. Consider setting aside a portion after upcoming bills.' : 'Your estimated expenses meet or exceed income. Review your commitments to find room.'}</Text>
      <Pressable onPress={() => router.push('/(tabs)/chat')}><Text style={s.link}>Ask Nemo →</Text></Pressable>
    </View>
    <View style={s.header}><Text style={s.sub}>Budget overview</Text><Pressable onPress={() => router.push('/(tabs)/budgets')}><Text style={s.link}>Manage →</Text></Pressable></View>
    <View style={s.card}>{state.budgets.length ? state.budgets.map(b => {
      const spent = b.category === 'Monthly total' ? expenses : (byCategory[b.category] || 0);
      return <View key={b.category} style={s.line}><Text style={s.text}>{b.category} · {money(spent)} / {money(b.limit)}</Text><View style={s.track}><View style={[s.fill,{width:Math.min(100,spent/b.limit*100)+'%'}]}/></View></View>;
    }) : <Text style={s.text}>Set a budget to track your spending limits.</Text>}</View>
    <View style={s.header}><Text style={s.sub}>Savings goals</Text><Pressable onPress={() => router.push('/(tabs)/budgets')}><Text style={s.link}>Manage →</Text></Pressable></View>
    <View style={s.card}>{state.goals.length ? state.goals.map(g => <Text key={g.id} style={s.text}>{g.name} · {money(g.saved)} / {money(g.target)}</Text>) : <Text style={s.text}>Current savings {money(Number(state.onboardingProfile.currentSavings) || 0)}. Add a goal to track progress.</Text>}</View>
    <View style={s.header}><Text style={s.sub}>Recent activity</Text><Pressable onPress={() => router.push('/(tabs)/transactions')}><Text style={s.link}>View all →</Text></Pressable></View>
    <View style={s.card}>{current.length ? current.slice(0,5).map(t => <Text key={t.id} style={s.text}>{t.title} · {money(t.amount)}</Text>) : <Text style={s.text}>No transactions recorded this month.</Text>}</View>
    <Text style={s.note}>Estimates combine your starting profile and transactions added for this month.</Text>
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.background},page:{padding:22,gap:18,paddingBottom:36},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  kicker:{fontSize:11,fontWeight:'700',letterSpacing:1,color:C.sage},title:{fontFamily:FONTS.serif,fontSize:30,fontWeight:'700',color:C.ink},
  hero:{backgroundColor:C.forest,padding:22,borderRadius:18,gap:10},light:{color:C.sageLight,fontSize:14},
  amount:{fontFamily:FONTS.serif,fontSize:36,fontWeight:'700',color:C.white},split:{flexDirection:'row',gap:36,borderTopWidth:1,borderTopColor:'rgba(255,255,255,.2)',paddingTop:14},
  white:{color:C.white,fontSize:16,fontWeight:'600'},card:{backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:15,padding:16,gap:12},
  sub:{fontFamily:FONTS.serif,fontSize:20,fontWeight:'700',color:C.ink},text:{fontSize:15,lineHeight:22,color:C.inkSecondary},
  link:{color:C.forest,fontWeight:'600'},track:{height:7,backgroundColor:C.border,borderRadius:4,overflow:'hidden'},fill:{height:'100%',backgroundColor:C.forest},
  importRow:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.surfaceElevated,borderRadius:18,padding:15,borderWidth:1,borderColor:C.border},
  importIcon:{width:42,height:42,borderRadius:13,backgroundColor:C.sageLight,alignItems:'center',justifyContent:'center'},
  importTitle:{fontSize:16,fontWeight:'700',color:C.ink},
  heroTop:{flexDirection:'row',alignItems:'center',gap:8},
  feature:{backgroundColor:'#E8DDBE',borderRadius:22,padding:20,gap:8,borderWidth:1,borderColor:'#D9C9A3'},
  featureTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  featureKicker:{fontSize:11,fontWeight:'700',letterSpacing:1.5,color:'#624B24'},featureArrow:{fontSize:22,color:'#624B24'},
  featureTitle:{fontFamily:FONTS.serif,fontSize:28,fontWeight:'700',color:C.ink},featureText:{fontSize:15,lineHeight:21,color:'#4B412F'},
  featurePill:{alignSelf:'flex-start',backgroundColor:C.forest,borderRadius:30,paddingHorizontal:14,paddingVertical:9,marginTop:4},
  featurePillText:{color:C.white,fontWeight:'700',fontSize:13},
  meter:{height:8,borderRadius:5,overflow:'hidden',flexDirection:'row',backgroundColor:'#80AC93',marginVertical:3},
  meterSpent:{height:'100%',backgroundColor:'#E5C37F'},meterLeft:{flex:1},
  line:{gap:6},note:{fontSize:12,color:C.inkMuted},
});
