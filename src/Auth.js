import { useState } from 'react';
import { View, Text, TextInput, Pressable, Image, ActivityIndicator, KeyboardAvoidingView, ScrollView } from 'react-native';
import { signIn, signUp } from './api';

export default function Auth({ c, onDone }) {
  const [create, setCreate] = useState(false);
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    setError('');
    try {
      onDone(await (create ? signUp : signIn)(name, pass));
    } catch (e) {
      setError(/invalid login/i.test(e.message) ? 'Nom ou mot de passe incorrect.' : /already/i.test(e.message) ? 'Ce nom est déjà pris.' : e.message);
      setBusy(false);
    }
  }
  const input = { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 15, color: c.text, fontSize: 16 };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14 }}>
        <Image source={require('../assets/logo.png')} style={{ width: 110, height: 110, alignSelf: 'center' }} />
        <Text style={{ color: c.text, fontSize: 30, fontWeight: '700', textAlign: 'center' }}>Mamrys AI</Text>
        <Text style={{ color: c.sub, textAlign: 'center', marginBottom: 10 }}>{create ? 'Crée ton compte Mamrys' : 'Connecte-toi avec ton compte Mamrys'}</Text>
        <TextInput style={input} placeholder="Nom d'utilisateur" placeholderTextColor={c.sub} autoCapitalize="none" autoCorrect={false} value={name} onChangeText={setName} />
        <TextInput style={input} placeholder="Mot de passe" placeholderTextColor={c.sub} secureTextEntry value={pass} onChangeText={setPass} onSubmitEditing={go} />
        {error ? <Text style={{ color: c.danger, textAlign: 'center' }}>{error}</Text> : null}
        <Pressable disabled={busy} onPress={go} style={{ backgroundColor: c.invert, borderRadius: 26, padding: 16, alignItems: 'center' }}>
          {busy ? <ActivityIndicator color={c.onInvert} /> : <Text style={{ color: c.onInvert, fontWeight: '700', fontSize: 16 }}>{create ? 'Créer le compte' : 'Se connecter'}</Text>}
        </Pressable>
        <Pressable onPress={() => { setCreate(!create); setError(''); }}>
          <Text style={{ color: c.accent, textAlign: 'center', padding: 8 }}>{create ? "J'ai déjà un compte" : 'Créer un compte'}</Text>
        </Pressable>
        <Text style={{ color: c.sub, textAlign: 'center', fontSize: 12, marginTop: 20 }}>Une création de Mamrys Company</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
