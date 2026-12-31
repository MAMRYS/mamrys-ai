import { Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function Btn({ icon, onPress, color, size = 22, label, style }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={({ pressed }) => [{ padding: 7, opacity: pressed ? 0.4 : 1 }, style]}>
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

export function Row({ icon, text, onPress, c, color, right }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18, backgroundColor: pressed ? c.bubble : 'transparent' })}>
      <Ionicons name={icon} size={21} color={color || c.text} />
      <Text style={{ color: color || c.text, fontSize: 16, flex: 1 }}>{text}</Text>
      {right ? <Text style={{ color: c.sub }}>{right}</Text> : null}
    </Pressable>
  );
}
