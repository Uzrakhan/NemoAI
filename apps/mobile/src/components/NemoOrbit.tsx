import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, Path, Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { NemoMascot } from './NemoMascot';

export function NemoOrbit() {
  return <View style={s.frame} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice">
      <Defs><RadialGradient id="glow" cx="50%" cy="50%" rx="60%" ry="80%"><Stop offset="0" stopColor="#E2ECD9"/><Stop offset="1" stopColor="#F1E7CE"/></RadialGradient></Defs>
      <Rect width="320" height="150" fill="url(#glow)"/>
      <Ellipse cx={160} cy={75} rx={114} ry={37} rotation={-14} origin="160, 75" stroke="#8EA995" strokeWidth={1} fill="none"/>
      <Ellipse cx={160} cy={75} rx={87} ry={57} rotation={16} origin="160, 75" stroke="#A8B79F" strokeWidth={1} fill="none" strokeDasharray="3 5"/>
      <Circle cx={63} cy={91} r={5} fill="#C6A45C"/><Circle cx={248} cy={43} r={4} fill="#4C8063"/>
      <Circle cx={89} cy={35} r={2.5} fill="#698B72"/><Circle cx={231} cy={117} r={3} fill="#C6A45C"/>
      <Path d="M 260 83 l 5 0 M 262.5 80.5 l 0 5 M 45 49 l 6 0 M 48 46 l 0 6" stroke="#68816D" strokeWidth={1.5} strokeLinecap="round"/>
    </Svg>
    <View style={s.center}><NemoMascot size={82}/></View>
  </View>;
}
const s = StyleSheet.create({
  frame:{height:150,borderRadius:24,overflow:'hidden',backgroundColor:'#E2ECD9'},
  center:{position:'absolute',inset:0,alignItems:'center',justifyContent:'center'},
});
