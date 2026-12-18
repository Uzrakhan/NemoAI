import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

export function SpendingRing({income, expenses}: {income:number; expenses:number}) {
  const ratio = income > 0 ? expenses / income : expenses > 0 ? 1 : 0;
  const percent = income > 0 ? Math.round(ratio*100) : null;
  const circumference = 2*Math.PI*29;
  return <View accessible accessibilityLabel={percent === null ? 'Income not set' : percent + ' percent of income allocated to expenses'} style={s.wrap}>
    <Svg width={76} height={76} viewBox="0 0 76 76">
      <Circle cx={38} cy={38} r={29} stroke="#48735E" strokeWidth={7} fill="none"/>
      <Circle cx={38} cy={38} r={29} stroke="#E8C884" strokeWidth={7} fill="none" strokeLinecap="round"
        strokeDasharray={[circumference,circumference]} strokeDashoffset={circumference*(1-Math.min(1,ratio))} rotation={-90} origin="38, 38"/>
    </Svg>
    <View style={s.center}><Text style={s.value}>{percent === null ? '—' : percent + '%'}</Text><Text style={s.label}>of income</Text></View>
  </View>;
}
const s = StyleSheet.create({
  wrap:{width:76,height:76},center:{position:'absolute',inset:0,alignItems:'center',justifyContent:'center'},
  value:{fontSize:15,fontWeight:'700',color:'#FFFFFF'},label:{fontSize:8,color:'#D5E8DA'},
});
