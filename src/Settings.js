import { useState } from 'react';
import { View, Text, TextInput, Modal, ScrollView, Image, Alert, Pressable, Switch, Share } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { MODELS, PLUGINS, toggle } from './catalog';
import { Option } from './Sheet';
import { Hex, Panel } from './nexus';
import { changePassword } from './api';

const TABS = [['profil', 'Profil'], ['look', 'Apparence'], ['perso', 'Personnalisation'], ['models', 'Modèles'], ['plugins', 'Plug-ins'], ['voice', 'Voix'], ['data', 'Données'], ['about', 'À propos']];
const COLORS = ['', '#8B5CFF', '#2EE59D', '#FFB020', '#FF5C93'];

export default function Settings({ c, visible, onClose, prefs, setPrefs, user, chats, onClear, onLogout }) {
  const [tab, setTab] = useState('profil');
  const [pass, setPass] = useState('');
  const set = (patch) => setPrefs({ ...prefs, ...patch });
  const ask = (title, action) => Alert.alert(title, undefined, [{ text: 'Annuler', style: 'cancel' }, { text: 'Oui', style: 'destructive', onPress: action }]);
  const input = { borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, color: c.text, backgroundColor: c.side };

  const Head = ({ title, sub }) => (
    <View style={{ marginBottom: 8 }}>
      <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
      {sub ? <Text style={{ color: c.sub, fontSize: 12 }}>{sub}</Text> : null}
    </View>
  );
  const chips = (value, list, key) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.map(([v, label]) => (
        <Pressable key={label} onPress={() => set({ [key]: v })} style={{ borderWidth: 1, borderColor: value === v ? c.accent : c.line, backgroundColor: value === v ? c.user : c.side, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 }}>
          <Text style={{ color: c.text }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
  const button = (text, onPress, color) => (
    <Pressable onPress={onPress} style={({ pressed }) => [input, { alignItems: 'center', opacity: pressed ? 0.5 : 1 }]}>
      <Text style={{ color: color || c.text, fontWeight: '600' }}>{text}</Text>
    </Pressable>
  );

  async function save() {
    if (pass.length < 6) return Alert.alert('6 caractères minimum.');
    try { await changePassword(pass); setPass(''); Alert.alert('Mot de passe changé.'); }
    catch { Alert.alert('Impossible de changer le mot de passe.'); }
  }

  // Appelé comme une fonction (pas un composant) : le clavier reste ouvert pendant la saisie.
  function page() {
    if (tab === 'profil') return (<>
      <View><Head title="Ton nom" sub="Mamrys AI t’appellera comme ça" /><TextInput style={input} value={prefs.name} maxLength={30} placeholder={user} placeholderTextColor={c.sub} onChangeText={(name) => set({ name })} /></View>
      <Head title={`Identifiant : ${user}`} sub="Pour te connecter. Il ne change pas." />
      <View style={{ gap: 8 }}><Head title="Mot de passe" /><TextInput style={input} secureTextEntry value={pass} onChangeText={setPass} placeholder="Nouveau mot de passe" placeholderTextColor={c.sub} />{button('Changer le mot de passe', save)}</View>
      {button('Se déconnecter', () => ask('Se déconnecter ?', onLogout))}
    </>);
    if (tab === 'look') return (<>
      <View><Head title="Thème" />{chips(prefs.theme, [['dark', 'Sombre'], ['light', 'Clair'], ['auto', 'Automatique']], 'theme')}</View>
      <View><Head title="Couleur" /><View style={{ flexDirection: 'row', gap: 14 }}>{COLORS.map((x) => <Pressable key={x} accessibilityLabel="Couleur" onPress={() => set({ accent: x })} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x || '#35E3F2', borderWidth: prefs.accent === x ? 3 : 0, borderColor: c.text }} />)}</View></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Head title="Animations" sub="Lumières et mouvements" /><Switch value={!prefs.calm} onValueChange={(v) => set({ calm: !v })} /></View>
    </>);
    if (tab === 'perso') return (<>
      <View><Head title="Style des réponses" />{chips(prefs.tone, ['Normal', 'Court', 'Détaillé', 'Simple'].map((x) => [x, x]), 'tone')}</View>
      <View><Head title="Tes consignes" sub="Ce que Mamrys AI doit toujours savoir" /><TextInput multiline maxLength={1500} style={[input, { minHeight: 140, textAlignVertical: 'top' }]} value={prefs.instructions} placeholder="Exemple : réponds en français." placeholderTextColor={c.sub} onChangeText={(instructions) => set({ instructions })} /></View>
    </>);
    if (tab === 'models') return <View>{MODELS.map(([id, t, sub, icon]) => <Option key={id} c={c} icon={icon} title={t} sub={sub} on={prefs.model === id} onPress={() => set({ model: id })} />)}</View>;
    if (tab === 'plugins') return <View>{PLUGINS.map(([id, t, sub, icon]) => <Option key={id} c={c} icon={icon} title={t} sub={sub} on={prefs.plugins.includes(id)} onPress={() => set({ plugins: toggle(prefs.plugins, id) })} />)}</View>;
    if (tab === 'voice') return (<>
      <View><Head title="Langue de lecture" />{chips(prefs.voice, [['fr-FR', 'Français'], ['en-US', 'Anglais'], ['ar-SA', 'Arabe']], 'voice')}</View>
      <View><Head title="Vitesse" />{chips(prefs.rate, [[0.8, 'Lente'], [1, 'Normale'], [1.3, 'Rapide']], 'rate')}</View>
    </>);
    if (tab === 'data') return (<>
      {button('Exporter mes conversations', () => Share.share({ message: chats.map((x) => `# ${x.title}\n` + x.msgs.map((m) => `${m.role === 'user' ? 'Moi' : 'Mamrys AI'} : ${m.text || ''}`).join('\n')).join('\n\n') || 'Aucune conversation.' }))}
      {button(`Supprimer les ${chats.length} conversation(s)`, () => ask('Supprimer toutes les conversations ?', onClear), c.danger)}
    </>);
    return (
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Image source={require('../assets/logo.png')} style={{ width: 90, height: 90 }} />
        <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Mamrys AI 3.0</Text>
        <Text style={{ color: c.text, textAlign: 'center' }}>Mamrys AI appartient à Mamrys Company.</Text>
        <Text style={{ color: c.sub }}>© 2027 Mamrys Company</Text>
      </View>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 10, gap: 14 }}>
            <Hex c={c} size={40} icon="arrow-back" label="Retour" onPress={onClose} />
            <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Paramètres</Text>
          </View>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
              {TABS.map(([id, t]) => (
                <Pressable key={id} onPress={() => setTab(id)} style={{ paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 2, borderColor: tab === id ? c.accent : 'transparent' }}>
                  <Text style={{ color: tab === id ? c.text : c.sub, fontWeight: '600' }}>{t}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14 }}>
            <Panel c={c} inner={{ padding: 18, gap: 20 }}>{page()}</Panel>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
