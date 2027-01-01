// Panneau qui monte du bas, avec des choix en hexagones.
import { Modal, Pressable, View, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Hex } from './nexus';

export function Option({ c, icon, title, sub, on, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, paddingHorizontal: 16, opacity: pressed ? 0.5 : 1 })}>
      <View pointerEvents="none"><Hex c={c} size={40} icon={icon} filled={on} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: c.sub, fontSize: 12 }}>{sub}</Text>
      </View>
      {on ? <Ionicons name="checkmark" size={20} color={c.accent} /> : null}
    </Pressable>
  );
}

export default function Sheet({ c, visible, title, onClose, children }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={{ flex: 1, backgroundColor: '#0009' }} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={{ maxHeight: '75%', backgroundColor: c.side, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: c.accent, paddingBottom: 34 }}>
        <Text style={{ color: c.sub, fontSize: 11, letterSpacing: 3, fontWeight: '700', padding: 18, paddingBottom: 8 }}>{title.toUpperCase()}</Text>
        <ScrollView>{children}</ScrollView>
      </View>
    </Modal>
  );
}
