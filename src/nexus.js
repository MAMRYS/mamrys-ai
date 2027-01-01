// Style « Nexus » : ciel de points reliés, hexagones, panneaux à angles coupés, noyau vivant.
import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Image, Pressable, Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Polygon, Circle, Line, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

const Grad = ({ id }) => (
  <Defs>
    <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor="#35E3F2" />
      <Stop offset="0.5" stopColor="#0B6FE0" />
      <Stop offset="1" stopColor="#8B5CFF" />
    </LinearGradient>
  </Defs>
);

const hexPoints = (w, h) => `${w * 0.25},1 ${w * 0.75},1 ${w - 1},${h / 2} ${w * 0.75},${h - 1} ${w * 0.25},${h - 1} 1,${h / 2}`;

export function Hex({ icon, onPress, c, size = 46, filled, color, label, style }) {
  const h = Math.round(size * 1.07);
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [{ width: size, height: h, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 }, style]}>
      <Svg width={size} height={h} style={StyleSheet.absoluteFill}>
        <Grad id="hx" />
        <Polygon points={hexPoints(size, h)} fill={filled ? 'url(#hx)' : c.side} stroke="url(#hx)" strokeWidth="1.5" />
      </Svg>
      <Ionicons name={icon} size={size * 0.45} color={filled ? '#FFFFFF' : color || c.accent} />
    </Pressable>
  );
}

export function Panel({ c, children, fill, glow, cut = 18, style, inner }) {
  const [s, setS] = useState({ w: 0, h: 0 });
  const { w, h } = s;
  const pts = `${cut},1 ${w - cut},1 ${w - 1},${cut} ${w - 1},${h - cut} ${w - cut},${h - 1} ${cut},${h - 1} 1,${h - cut} 1,${cut}`;
  return (
    <View style={style} onLayout={(e) => setS({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {w ? (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Grad id="pn" />
          <Polygon points={pts} fill={fill || c.bubble} fillOpacity={0.94} stroke={glow ? 'url(#pn)' : c.line} strokeWidth={glow ? 1.6 : 1} />
        </Svg>
      ) : null}
      <View style={inner}>{children}</View>
    </View>
  );
}

function useLoop(duration, still) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [still]);
  return v;
}

export function Sky({ c }) {
  const { width, height } = useWindowDimensions();
  const drift = useLoop(24000, c.calm);
  const { pts, lines } = useMemo(() => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts = Array.from({ length: 46 }, () => ({ x: rnd() * width, y: rnd() * height, r: rnd() * 1.4 + 0.6 }));
    const lines = [];
    pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => Math.hypot(a.x - b.x, a.y - b.y) < 95 && lines.push([a, b])));
    return { pts, lines };
  }, [width, height]);
  const move = { transform: [{ translateX: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 14, 0] }) }, { translateY: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -18, 0] }) }] };
  const color = c.dark ? '#78C8FF' : '#0B6FE0';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="halo"><Stop offset="0" stopColor="#0B6FE0" stopOpacity="0.28" /><Stop offset="1" stopColor="#0B6FE0" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="violet"><Stop offset="0" stopColor="#7B3CFF" stopOpacity="0.22" /><Stop offset="1" stopColor="#7B3CFF" stopOpacity="0" /></RadialGradient>
        </Defs>
        <Circle cx={width / 2} cy={height * 0.3} r={width * 0.8} fill="url(#halo)" />
        <Circle cx={width} cy={height} r={width * 0.8} fill="url(#violet)" />
      </Svg>
      <Animated.View style={move}>
        <Svg width={width} height={height}>
          {lines.map(([a, b], i) => <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeOpacity={0.14} />)}
          {pts.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={color} fillOpacity={0.6} />)}
        </Svg>
      </Animated.View>
    </View>
  );
}

function Ring({ size, color, duration, reverse, dot, still }) {
  const v = useLoop(duration, still);
  const r = size / 2 - 5;
  const around = 2 * Math.PI * r;
  return (
    <Animated.View style={{ position: 'absolute', transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: reverse ? ['360deg', '0deg'] : ['0deg', '360deg'] }) }] }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="1.5" strokeDasharray={`${around * 0.22} ${around * 0.28}`} />
        {dot ? <Circle cx={size / 2 + r} cy={size / 2} r="4" fill="#9FF6FF" /> : null}
      </Svg>
    </Animated.View>
  );
}

export function Core({ size = 190, still }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs><RadialGradient id="core"><Stop offset="0" stopColor="#35E3F2" stopOpacity="0.55" /><Stop offset="1" stopColor="#0B6FE0" stopOpacity="0" /></RadialGradient></Defs>
        <Circle cx={size / 2} cy={size / 2} r={size * 0.42} fill="url(#core)" />
      </Svg>
      <Ring size={size} color="#35E3F2" duration={9000} dot still={still} />
      <Ring size={size * 0.8} color="#0B6FE0" duration={6000} reverse still={still} />
      <Image source={require('../assets/logo.png')} style={{ width: size * 0.48, height: size * 0.48 }} />
    </View>
  );
}
