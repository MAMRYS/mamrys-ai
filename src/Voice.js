// Enregistrement : des barres qui suivent la voix.
import { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useAudioRecorderState } from 'expo-audio';
import { Hex } from './nexus';

const N = 28;

export default function Voice({ c, recorder, onCancel, onDone }) {
  const s = useAudioRecorderState(recorder, 90);
  const [levels, setLevels] = useState(Array(N).fill(0));
  useEffect(() => {
    // le micro donne des décibels : -55 = silence, 0 = très fort
    const v = Math.max(0, Math.min(1, ((s.metering ?? -55) + 55) / 55));
    setLevels((l) => [...l.slice(1), v]);
  }, [s.durationMillis]);
  const sec = Math.floor(s.durationMillis / 1000);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 68 }}>
      <Hex c={c} size={40} icon="close" label="Annuler" onPress={onCancel} />
      <View style={{ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {levels.map((v, i) => <View key={i} style={{ width: 3, height: 4 + v * 48, borderRadius: 2, backgroundColor: i < N / 3 ? '#0B6FE0' : i < (2 * N) / 3 ? '#35E3F2' : '#8B5CFF' }} />)}
      </View>
      <Text style={{ color: c.accent, fontSize: 12 }}>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</Text>
      <Hex c={c} size={44} filled icon="checkmark" label="Valider" onPress={onDone} />
    </View>
  );
}
