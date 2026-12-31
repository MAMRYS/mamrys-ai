import { useState } from 'react';
import { View, Text, TextInput, Pressable, Modal, FlatList } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { Btn, Row } from './ui';

function day(t) {
  const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  return d <= 0 ? "Aujourd'hui" : d === 1 ? 'Hier' : d < 7 ? '7 derniers jours' : 'Plus ancien';
}

export default function Drawer({ c, visible, onClose, chats, current, user, onOpen, onNew, onChange, onDelete, onSettings }) {
  const [search, setSearch] = useState('');
  const [menu, setMenu] = useState(null);
  const [title, setTitle] = useState('');
  const q = search.toLowerCase();
  const list = chats
    .filter((x) => !q || x.title.toLowerCase().includes(q) || x.msgs.some((m) => (m.text || '').toLowerCase().includes(q)))
    .sort((a, b) => !!b.pinned - !!a.pinned || b.at - a.at);
  const group = (x) => (x.pinned ? 'Épinglées' : day(x.at));
  const open = (x) => { setMenu(x); setTitle(x.title); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#0007' }}>
          <SafeAreaView style={{ width: '82%', backgroundColor: c.side }}>
            <View style={{ flexDirection: 'row', margin: 12, alignItems: 'center', backgroundColor: c.bubble, borderRadius: 22, paddingHorizontal: 14 }}>
              <TextInput style={{ flex: 1, color: c.text, paddingVertical: 10 }} placeholder="Rechercher" placeholderTextColor={c.sub} value={search} onChangeText={setSearch} />
            </View>
            <Row c={c} icon="create-outline" text="Nouvelle conversation" onPress={onNew} />
            <FlatList
              data={list}
              keyExtractor={(x) => x.id}
              ListEmptyComponent={<Text style={{ color: c.sub, padding: 18 }}>Aucune conversation.</Text>}
              renderItem={({ item, index }) => (
                <View>
                  {index === 0 || group(list[index - 1]) !== group(item) ? <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 }}>{group(item)}</Text> : null}
                  <Pressable onPress={() => onOpen(item.id)} onLongPress={() => open(item)} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 8, backgroundColor: item.id === current ? c.bubble : 'transparent' }}>
                    <Text numberOfLines={1} style={{ color: c.text, fontSize: 15, flex: 1, paddingVertical: 11 }}>{item.title}</Text>
                    <Btn icon="ellipsis-horizontal" size={18} color={c.sub} label="Options" onPress={() => open(item)} />
                  </Pressable>
                </View>
              )}
            />
            <View style={{ borderTopWidth: 1, borderColor: c.line }}>
              <Row c={c} icon="person-circle-outline" text={user} onPress={onSettings} />
            </View>
          </SafeAreaView>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Fermer le menu" />
        </View>
        <Modal visible={!!menu} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
          <Pressable style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: 30 }} onPress={() => setMenu(null)}>
            <Pressable style={{ backgroundColor: c.bg, borderRadius: 18, paddingVertical: 12 }}>
              <TextInput style={{ marginHorizontal: 18, borderBottomWidth: 1, borderColor: c.line, color: c.text, fontSize: 16, paddingVertical: 8 }} value={title} onChangeText={setTitle} />
              <Row c={c} icon="checkmark" text="Renommer" onPress={() => { onChange(menu.id, { title: title.trim() || menu.title }); setMenu(null); }} />
              <Row c={c} icon="pin-outline" text={menu?.pinned ? 'Détacher' : 'Épingler'} onPress={() => { onChange(menu.id, { pinned: !menu.pinned }); setMenu(null); }} />
              <Row c={c} icon="trash-outline" color={c.danger} text="Supprimer" onPress={() => { onDelete(menu.id); setMenu(null); }} />
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaProvider>
    </Modal>
  );
}
