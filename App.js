import { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Image, FlatList, Pressable, KeyboardAvoidingView, ActivityIndicator, Alert, Share, useColorScheme } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as Speech from 'expo-speech';
import { File } from 'expo-file-system';
import { useAudioRecorder, RecordingPresets, AudioModule, setAudioModeAsync } from 'expo-audio';
import { light, dark } from './src/theme';
import { loadSession, signOut, streamChat, makeImage, transcribe } from './src/api';
import Markdown from './src/Markdown';
import Auth from './src/Auth';
import Drawer from './src/Drawer';
import Settings from './src/Settings';
import { Btn, Row } from './src/ui';

const LOGO = require('./assets/logo.png');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const IDEAS = ['Explique-moi simplement un sujet', 'Aide-moi à écrire un message', "Donne-moi des idées pour mon projet", 'Aide-moi à coder'];
const SYSTEM = "Tu es Mamrys AI, l'assistant créé et possédé par Mamrys Company. Tu réponds dans la langue de la personne, clairement et honnêtement. Tu utilises le Markdown quand c'est utile. Si tu ne sais pas, dis-le.";

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const system = useColorScheme();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [prefs, setPrefs] = useState({ theme: 'auto', instructions: '' });
  const c = (prefs.theme === 'auto' ? system : prefs.theme) === 'dark' ? dark : light;

  useEffect(() => {
    (async () => {
      try {
        const p = await AsyncStorage.getItem('mamrys_prefs');
        if (p) setPrefs(JSON.parse(p));
        setUser(await loadSession());
      } catch {}
      setReady(true);
    })();
  }, []);
  const savePrefs = (p) => { setPrefs(p); AsyncStorage.setItem('mamrys_prefs', JSON.stringify(p)); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      {!ready ? <ActivityIndicator style={{ flex: 1 }} color={c.accent} />
        : !user ? <Auth c={c} onDone={setUser} />
        : <Chat key={user.id} c={c} user={user} prefs={prefs} setPrefs={savePrefs} onLogout={async () => { await signOut(); setUser(null); }} />}
    </SafeAreaView>
  );
}

function Chat({ c, user, prefs, setPrefs, onLogout }) {
  const store = 'mamrys_chats_' + user.id;
  const [chats, setChats] = useState(null);
  const [cur, setCur] = useState(null);
  const [text, setText] = useState('');
  const [att, setAtt] = useState([]);
  const [busy, setBusy] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [settings, setSettings] = useState(false);
  const [plus, setPlus] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [rec, setRec] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const abort = useRef(null);
  const listRef = useRef(null);
  const atBottom = useRef(true);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  useEffect(() => {
    AsyncStorage.getItem(store).then((s) => setChats(s ? JSON.parse(s) : [])).catch(() => setChats([]));
    return () => { abort.current?.abort(); Speech.stop(); };
  }, []);
  useEffect(() => {
    // on enregistre à la fin d'une réponse, pas à chaque mot (et sans le contenu des photos, trop lourd)
    if (chats && !busy) AsyncStorage.setItem(store, JSON.stringify(chats, (k, v) => (k === 'data' ? undefined : v))).catch(() => {});
  }, [chats, busy]);

  if (!chats) return <ActivityIndicator style={{ flex: 1 }} color={c.accent} />;
  const chat = chats.find((x) => x.id === cur);
  const msgs = chat?.msgs || [];
  const change = (id, patch) => setChats((all) => all.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const patchMsg = (cid, mid, fn) => setChats((all) => all.map((x) => (x.id === cid ? { ...x, msgs: x.msgs.map((m) => (m.id === mid ? { ...m, ...fn(m) } : m)) } : x)));
  const newChat = () => { setCur(null); setText(''); setAtt([]); setDrawer(false); };

  function toApi(m) {
    let body = m.text || '';
    const images = [];
    for (const a of m.att || []) {
      if (a.data) images.push({ type: 'image_url', image_url: { url: a.data } });
      if (a.content) body += `\n\nFichier « ${a.name} » :\n${a.content}`;
    }
    if (m.image) body = `[Image créée pour : ${m.prompt}]`;
    return { role: m.role, content: images.length ? [{ type: 'text', text: body || 'Décris cette image.' }, ...images] : body };
  }

  async function answer(cid, history, asImage) {
    const id = uid();
    change(cid, { msgs: [...history, { id, role: 'assistant', text: '', isImage: asImage }], at: Date.now() });
    setBusy(true);
    atBottom.current = true;
    abort.current = new AbortController();
    try {
      if (asImage) {
        const prompt = history[history.length - 1].text;
        const image = await makeImage(prompt, abort.current.signal);
        patchMsg(cid, id, () => ({ image, prompt }));
      } else {
        const sys = SYSTEM + ` Date : ${new Date().toLocaleDateString('fr-FR')}.` + (prefs.instructions ? `\nPréférences de la personne : ${prefs.instructions}` : '');
        await streamChat([{ role: 'system', content: sys }, ...history.filter((m) => !m.error).slice(-20).map(toApi)], (d) => patchMsg(cid, id, (m) => ({ text: m.text + d })), abort.current.signal);
      }
    } catch (e) {
      if (!abort.current.signal.aborted) patchMsg(cid, id, (m) => ({ error: true, text: m.text || '⚠️ ' + (/network|fetch/i.test(e.message) ? 'Pas de connexion internet.' : e.message) }));
    }
    setBusy(false);
  }

  function send(value = text) {
    const t = value.trim();
    if (busy || (!t && !att.length)) return;
    if (imageMode && !t) return;
    const msg = { id: uid(), role: 'user', text: t, att };
    let cid = chat?.id;
    if (!cid) {
      cid = uid();
      const title = (t || att[0].name).slice(0, 40);
      setChats((all) => [{ id: cid, title, at: Date.now(), msgs: [] }, ...all]);
      setCur(cid);
    }
    setText('');
    setAtt([]);
    answer(cid, [...msgs, msg], imageMode);
    setImageMode(false);
  }

  const retry = (i) => answer(chat.id, msgs.slice(0, i), msgs[i].isImage);
  function edit(i) {
    setText(msgs[i].text);
    setAtt(msgs[i].att || []);
    change(chat.id, { msgs: msgs.slice(0, i) });
  }
  function speak(m) {
    Speech.stop();
    if (speaking === m.id) return setSpeaking(null);
    setSpeaking(m.id);
    Speech.speak(m.text.replace(/[*#`|>_]/g, '').slice(0, Speech.maxSpeechInputLength), { language: 'fr-FR', onDone: () => setSpeaking(null) });
  }

  async function pickImage(camera) {
    setPlus(false);
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return;
      const r = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 0.4, base64: true });
      if (!r.canceled) {
        const a = r.assets[0];
        setAtt((x) => [...x, { id: uid(), name: 'Photo', uri: a.uri, data: `data:${a.mimeType || 'image/jpeg'};base64,${a.base64}` }]);
      }
    } catch { Alert.alert("Impossible d'ouvrir la photo."); }
  }
  async function pickFile() {
    setPlus(false);
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['text/*', 'application/json', 'application/javascript', 'application/xml'] });
      if (r.canceled) return;
      const a = r.assets[0];
      const content = (await new File(a.uri).text()).slice(0, 20000);
      setAtt((x) => [...x, { id: uid(), name: a.name, content }]);
    } catch { Alert.alert('Impossible de lire ce fichier.'); }
  }
  async function mic() {
    try {
      if (!rec) {
        if (!(await AudioModule.requestRecordingPermissionsAsync()).granted) return Alert.alert('Autorise le micro dans les réglages du téléphone.');
        Speech.stop();
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
        setRec(true);
      } else {
        setRec(false);
        setListening(true);
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        const said = await transcribe(recorder.uri);
        setText((t) => (t ? t + ' ' : '') + said);
      }
    } catch (e) {
      setRec(false);
      Alert.alert('Message vocal', e.message);
    }
    setListening(false);
  }

  const renderMsg = ({ item: m, index: i }) => {
    if (m.role === 'user')
      return (
        <View style={{ alignItems: 'flex-end', marginBottom: 14 }}>
          {(m.att || []).map((a) => a.uri ? <Image key={a.id} source={{ uri: a.uri }} style={{ width: 180, height: 180, borderRadius: 14, marginBottom: 6 }} /> : <Text key={a.id} style={{ color: c.sub }}>📄 {a.name}</Text>)}
          {m.text ? <View style={{ backgroundColor: c.bubble, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '85%' }}><Text selectable style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{m.text}</Text></View> : null}
          {!busy ? (
            <View style={{ flexDirection: 'row' }}>
              <Btn icon="copy-outline" size={16} color={c.sub} label="Copier" onPress={() => Clipboard.setStringAsync(m.text)} />
              <Btn icon="pencil-outline" size={16} color={c.sub} label="Modifier" onPress={() => edit(i)} />
            </View>
          ) : null}
        </View>
      );
    const live = busy && i === msgs.length - 1;
    return (
      <View style={{ marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Image source={LOGO} style={{ width: 24, height: 24 }} />
          <Text style={{ color: c.text, fontWeight: '700' }}>Mamrys AI</Text>
        </View>
        {m.image ? <Image source={{ uri: m.image }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} /> : null}
        {m.text ? <Markdown text={m.text} c={c} /> : live ? <View style={{ flexDirection: 'row', gap: 8 }}><ActivityIndicator color={c.accent} /><Text style={{ color: c.sub }}>{m.isImage ? "Création de l'image…" : 'Réflexion…'}</Text></View> : !m.image ? <Text style={{ color: c.sub }}>Réponse arrêtée.</Text> : null}
        {!live ? (
          <View style={{ flexDirection: 'row', marginTop: 4, marginLeft: -7 }}>
            {!m.image ? <Btn icon="copy-outline" size={18} color={c.sub} label="Copier" onPress={() => Clipboard.setStringAsync(m.text)} /> : null}
            {!m.image ? <Btn icon={speaking === m.id ? 'stop-circle-outline' : 'volume-medium-outline'} size={18} color={c.sub} label="Lire" onPress={() => speak(m)} /> : null}
            {!m.image ? <Btn icon={m.vote === 1 ? 'thumbs-up' : 'thumbs-up-outline'} size={18} color={c.sub} label="J'aime" onPress={() => patchMsg(chat.id, m.id, () => ({ vote: m.vote === 1 ? 0 : 1 }))} /> : null}
            {!m.image ? <Btn icon={m.vote === -1 ? 'thumbs-down' : 'thumbs-down-outline'} size={18} color={c.sub} label="Je n'aime pas" onPress={() => patchMsg(chat.id, m.id, () => ({ vote: m.vote === -1 ? 0 : -1 }))} /> : null}
            {!m.image ? <Btn icon="share-outline" size={18} color={c.sub} label="Partager" onPress={() => Share.share({ message: m.text })} /> : null}
            {!busy && i === msgs.length - 1 ? <Btn icon="refresh" size={18} color={c.sub} label="Réessayer" onPress={() => retry(i)} /> : null}
          </View>
        ) : null}
      </View>
    );
  };

  const canSend = !!(text.trim() || att.length);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 6 }}>
        <Btn icon="menu" size={26} color={c.text} label="Menu" onPress={() => setDrawer(true)} />
        <Text style={{ flex: 1, textAlign: 'center', color: c.text, fontSize: 17, fontWeight: '700' }}>Mamrys AI</Text>
        <Btn icon="create-outline" size={26} color={c.text} label="Nouvelle conversation" onPress={() => !busy && newChat()} />
      </View>

      {msgs.length ? (
        <FlatList
          ref={listRef}
          data={msgs}
          keyExtractor={(m) => m.id}
          renderItem={renderMsg}
          extraData={[busy, speaking, c]}
          contentContainerStyle={{ padding: 16 }}
          keyboardShouldPersistTaps="handled"
          onScroll={({ nativeEvent: e }) => { atBottom.current = e.contentOffset.y + e.layoutMeasurement.height > e.contentSize.height - 80; }}
          onContentSizeChange={() => atBottom.current && listRef.current?.scrollToEnd({ animated: false })}
        />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
          <Image source={LOGO} style={{ width: 90, height: 90 }} />
          <Text style={{ color: c.text, fontSize: 22, fontWeight: '700', textAlign: 'center' }}>Comment puis-je t'aider ?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {IDEAS.map((s) => (
              <Pressable key={s} onPress={() => setText(s + ' : ')} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 }}>
                <Text style={{ color: c.sub }}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {plus ? (
        <View style={{ borderTopWidth: 1, borderColor: c.line }}>
          <Row c={c} icon="camera-outline" text="Appareil photo" onPress={() => pickImage(true)} />
          <Row c={c} icon="image-outline" text="Photos" onPress={() => pickImage(false)} />
          <Row c={c} icon="document-outline" text="Fichier texte" onPress={pickFile} />
          <Row c={c} icon="color-palette-outline" text="Créer une image" onPress={() => { setImageMode(true); setAtt([]); setPlus(false); }} />
        </View>
      ) : null}

      <View style={{ marginHorizontal: 10, marginTop: 4, backgroundColor: c.bubble, borderRadius: 26, padding: 6 }}>
        {imageMode ? (
          <Pressable onPress={() => setImageMode(false)}><Text style={{ color: c.accent, paddingHorizontal: 12, paddingTop: 6 }}>🎨 Créer une image ✕</Text></Pressable>
        ) : null}
        {att.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 6 }}>
            {att.map((a) => (
              <Pressable key={a.id} onPress={() => setAtt((x) => x.filter((y) => y.id !== a.id))}>
                {a.uri ? <Image source={{ uri: a.uri }} style={{ width: 56, height: 56, borderRadius: 10 }} /> : <Text style={{ color: c.text }}>📄 {a.name}</Text>}
                <Text style={{ color: c.sub, fontSize: 11, textAlign: 'center' }}>Retirer</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Btn icon={plus ? 'close' : 'add'} size={26} color={c.text} label="Ajouter" onPress={() => setPlus(!plus)} />
          <TextInput
            style={{ flex: 1, color: c.text, fontSize: 16, maxHeight: 140, paddingVertical: 8, paddingHorizontal: 4 }}
            multiline
            placeholder={rec ? 'Je t’écoute… touche le carré' : listening ? 'Transcription…' : imageMode ? "Décris l'image" : 'Message à Mamrys AI'}
            placeholderTextColor={c.sub}
            value={text}
            onChangeText={setText}
            onFocus={() => setPlus(false)}
          />
          {listening ? <ActivityIndicator style={{ padding: 8 }} color={c.accent} /> : <Btn icon={rec ? 'stop-circle' : 'mic-outline'} color={rec ? c.danger : c.text} label="Micro" onPress={mic} />}
          <Btn
            icon={busy ? 'stop' : 'arrow-up'}
            color={c.onInvert}
            label={busy ? 'Arrêter' : 'Envoyer'}
            onPress={() => (busy ? abort.current?.abort() : send())}
            style={{ backgroundColor: c.invert, borderRadius: 20, opacity: busy || canSend ? 1 : 0.35 }}
          />
        </View>
      </View>
      <Text style={{ color: c.sub, fontSize: 11, textAlign: 'center', paddingVertical: 5 }}>Mamrys AI peut se tromper. © Mamrys Company</Text>

      <Drawer
        c={c} visible={drawer} onClose={() => setDrawer(false)} chats={chats} current={cur} user={user.name}
        onOpen={(id) => { if (!busy) { setCur(id); setDrawer(false); } }}
        onNew={() => !busy && newChat()}
        onChange={change}
        onDelete={(id) => { if (busy) return; setChats((a) => a.filter((x) => x.id !== id)); if (id === cur) setCur(null); }}
        onSettings={() => { setDrawer(false); setSettings(true); }}
      />
      <Settings
        c={c} visible={settings} onClose={() => setSettings(false)} prefs={prefs} setPrefs={setPrefs} user={user.name}
        onClear={() => { abort.current?.abort(); setChats([]); setCur(null); }}
        onLogout={onLogout}
      />
    </KeyboardAvoidingView>
  );
}
