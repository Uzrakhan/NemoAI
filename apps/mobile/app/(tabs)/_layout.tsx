import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { House, ArrowLeftRight, ChartPie, MessageCircle, UserRound } from 'lucide-react-native';
import { COLORS as C, FONTS } from '../../src/theme/tokens';

function IconShell({focused, icon: Icon}: { focused:boolean; icon:typeof House }) {
  return <View style={[s.shell,focused && s.focused]}><Icon size={21} strokeWidth={focused?2.3:1.8} color={focused?C.forest:C.sage}/></View>;
}
export default function TabsLayout() {
  return <Tabs screenOptions={{
    headerShown:false, tabBarActiveTintColor:C.forest, tabBarInactiveTintColor:C.inkMuted,
    tabBarStyle:{backgroundColor:C.surfaceElevated,borderTopColor:C.border,height:68,paddingTop:5,paddingBottom:7},
    tabBarLabelStyle:{fontFamily:FONTS.sans,fontSize:10.5,fontWeight:'600'},
  }}>
    <Tabs.Screen name="index" options={{title:'Home',tabBarIcon:({focused})=><IconShell focused={focused} icon={House}/>}}/>
    <Tabs.Screen name="transactions" options={{title:'Activity',tabBarIcon:({focused})=><IconShell focused={focused} icon={ArrowLeftRight}/>}}/>
    <Tabs.Screen name="budgets" options={{title:'Budgets',tabBarIcon:({focused})=><IconShell focused={focused} icon={ChartPie}/>}}/>
    <Tabs.Screen name="chat" options={{title:'Nemo',tabBarIcon:({focused})=><IconShell focused={focused} icon={MessageCircle}/>}}/>
    <Tabs.Screen name="profile" options={{title:'Profile',tabBarIcon:({focused})=><IconShell focused={focused} icon={UserRound}/>}}/>
  </Tabs>;
}
const s = StyleSheet.create({
  shell:{width:38,height:28,borderRadius:16,alignItems:'center',justifyContent:'center'},
  focused:{backgroundColor:C.sageLight},
});
