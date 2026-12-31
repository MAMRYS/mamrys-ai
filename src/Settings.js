import { useState } from 'react';
import { View, Text, TextInput, Modal, ScrollView, Image, Alert } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { Btn, Row } from './ui';

const THEMES = { auto: 'Automatique', light: 'Clair', dark: 'Sombre' };

export default function Settings({ c, visible, onClose, prefs, setPrefs, user, onClear, onLogout }) {
  const [about, setAbout] = useState(false);
  const next = { auto: 'light', light: 'dark', dark: 'auto' };
  const ask = (title, action) => Alert.alert(title, undefined, [{ text: 'Annuler', style: 'cancel' }, { text: 'Oui', style: 'destructive', onPress: action }]);
  const head = { color: c.sub, fontSize: 13, fontWeight: '700', paddingHorizontal: 18, paddingTop: 22, paddingBottom: 6 };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 10, gap: 8 }}>
            <Btn icon="arrow-back" color={c.text} label="Retour" onPress={onClose} />
            <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Paramètres</Text>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={head}>Compte</Text>
            <Row c={c} icon="person-circle-outline" text={user} />
            <Text style={head}>Apparence</Text>
            <Row c={c} icon="contrast-outline" text="Thème" right={THEMES[prefs.theme]} onPress={() => setPrefs({ ...prefs, theme: next[prefs.theme] })} />
            <Text style={head}>Personnalisation</Text>
            <TextInput multiline style={{ marginHorizontal: 18, minHeight: 90, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, color: c.text, textAlignVertical: 'top' }} placeholder="Comment Mamrys AI doit te répondre ?" placeholderTextColor={c.sub} value={prefs.instructions} onChangeText={(instructions) => setPrefs({ ...prefs, instructions })} />
            <Text style={head}>Données</Text>
            <Row c={c} icon="trash-outline" color={c.danger} text="Supprimer toutes les conversations" onPress={() => ask('Supprimer toutes les conversations ?', onClear)} />
            <Row c={c} icon="log-out-outline" text="Se déconnecter" onPress={() => ask('Se déconnecter ?', onLogout)} />
            <Text style={head}>À propos</Text>
            <Row c={c} icon="information-circle-outline" text="À propos de Mamrys AI" onPress={() => setAbout(!about)} />
            {about ? (
              <View style={{ alignItems: 'center', padding: 24, gap: 8 }}>
                <Image source={require('../assets/logo.png')} style={{ width: 80, height: 80 }} />
                <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>Mamrys AI 1.0.0</Text>
                <Text style={{ color: c.text, textAlign: 'center' }}>Mamrys AI appartient à Mamrys Company.</Text>
                <Text style={{ color: c.sub }}>© 2026 Mamrys Company</Text>
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
