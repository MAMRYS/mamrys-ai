import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import { SUPABASE_URL, SUPABASE_KEY, AI_API } from './config';

const KEY = 'mamrys_session';
let session = null;

const cleanName = (u) => u.toLowerCase().trim().replace(/[^a-z0-9_]/g, '');

async function auth(path, body) {
  const r = await fetch(SUPABASE_URL + '/auth/v1/' + path, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(d.msg || d.error_description || d.message || 'Erreur');
    e.status = r.status;
    throw e;
  }
  return d;
}

async function keep(d) {
  session = {
    access: d.access_token,
    refresh: d.refresh_token,
    exp: Date.now() + (d.expires_in || 3600) * 1000,
    id: d.user.id,
    name: d.user.email.split('@')[0],
  };
  await AsyncStorage.setItem(KEY, JSON.stringify(session));
  return session;
}

export async function loadSession() {
  const s = await AsyncStorage.getItem(KEY);
  session = s ? JSON.parse(s) : null;
  return session;
}

export async function signIn(name, password) {
  return keep(await auth('token?grant_type=password', { email: cleanName(name) + '@ai.mamrys.com', password }));
}

export async function signUp(name, password) {
  if (cleanName(name).length < 3) throw new Error('Nom : 3 lettres ou chiffres minimum.');
  if (password.length < 6) throw new Error('Mot de passe : 6 caractères minimum.');
  const d = await auth('signup', { email: cleanName(name) + '@ai.mamrys.com', password, data: { account_type: 'user' } });
  return d.access_token ? keep(d) : signIn(name, password);
}

export async function signOut() {
  session = null;
  await AsyncStorage.removeItem(KEY);
}

async function headers(extra) {
  if (!session) throw new Error('Connecte-toi de nouveau.');
  if (Date.now() > session.exp - 60000) await keep(await auth('token?grant_type=refresh_token', { refresh_token: session.refresh }));
  return { ...extra, Authorization: 'Bearer ' + session.access };
}

function fail(status) {
  if (status === 401) return new Error('Ta connexion a expiré. Déconnecte-toi puis reconnecte-toi.');
  if (status === 429) return new Error('Trop de demandes. Réessaie dans quelques secondes.');
  return new Error('Mamrys AI ne répond pas pour le moment (code ' + status + ').');
}

export async function changePassword(password) {
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', { method: 'PUT', headers: await headers({ apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }), body: JSON.stringify({ password }) });
  if (!r.ok) throw fail(r.status);
}

export async function streamChat(messages, onDelta, signal, model, onFallback) {
  const ask = async (id) => fetch(AI_API + '/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: await headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ model: id, messages, stream: true }),
  });
  let r = await ask(model);
  // Modèle indisponible : on passe sur Nova et on le dit à la personne.
  if (!r.ok && r.status !== 401 && r.status !== 429 && model !== 'openai') {
    onFallback();
    r = await ask('openai');
  }
  if (!r.ok) throw fail(r.status);
  if (!(r.headers.get('content-type') || '').includes('event-stream')) {
    const d = await r.json();
    onDelta(d.choices?.[0]?.message?.content || '');
    return;
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      const p = line.trim();
      if (!p.startsWith('data:')) continue;
      try {
        const delta = JSON.parse(p.slice(5)).choices?.[0]?.delta?.content;
        if (delta) onDelta(delta);
      } catch {} // [DONE] et lignes vides
    }
  }
}

export async function makeImage(prompt, signal) {
  const url = `${AI_API}/image/${encodeURIComponent(prompt)}?model=flux&width=1024&height=1024&seed=${Math.floor(Math.random() * 1e6)}`;
  const r = await fetch(url, { signal, headers: await headers() });
  if (!r.ok) throw fail(r.status);
  const file = new File(Paths.document, `image-${Date.now()}.jpg`);
  file.write(new Uint8Array(await r.arrayBuffer()));
  return file.uri;
}

export async function transcribe(uri) {
  let last;
  for (const model of ['whisper-large-v3', 'openai/gpt-transcribe']) {
    const form = new FormData();
    form.append('file', new File(uri));
    form.append('model', model);
    const r = await fetch(AI_API + '/v1/audio/transcriptions', { method: 'POST', headers: await headers(), body: form });
    if (r.ok) return ((await r.json()).text || '').trim();
    last = r.status;
  }
  throw fail(last);
}
