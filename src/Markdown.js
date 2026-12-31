import { memo } from 'react';
import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)]+)/g;

function inline(s, c) {
  return s.split(INLINE).map((p, i) => {
    if (i % 2 === 0) return p;
    if (p.startsWith('**')) return <Text key={i} style={{ fontWeight: '700' }}>{p.slice(2, -2)}</Text>;
    if (p.startsWith('`')) return <Text key={i} style={{ fontFamily: 'monospace', backgroundColor: c.code }}>{p.slice(1, -1)}</Text>;
    if (p.startsWith('*')) return <Text key={i} style={{ fontStyle: 'italic' }}>{p.slice(1, -1)}</Text>;
    const m = p.match(/^\[([^\]]+)\]\((.+)\)$/);
    return <Text key={i} style={{ color: c.accent }} onPress={() => Linking.openURL(m ? m[2] : p)}>{m ? m[1] : p}</Text>;
  });
}

function Code({ lang, body, c }) {
  return (
    <View style={{ backgroundColor: c.code, borderRadius: 10, borderWidth: 1, borderColor: c.line, marginVertical: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8 }}>
        <Text style={{ color: c.sub, fontSize: 12 }}>{lang || 'code'}</Text>
        <Pressable hitSlop={10} onPress={() => Clipboard.setStringAsync(body)}><Text style={{ color: c.sub, fontSize: 12 }}>Copier</Text></Pressable>
      </View>
      <ScrollView horizontal contentContainerStyle={{ padding: 12 }}>
        <Text selectable style={{ color: c.text, fontFamily: 'monospace', fontSize: 13 }}>{body}</Text>
      </ScrollView>
    </View>
  );
}

function Table({ rows, c }) {
  return (
    <ScrollView horizontal style={{ marginVertical: 6 }}>
      <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 8 }}>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
            {r.map((cell, j) => (
              <Text key={j} selectable style={{ width: 130, padding: 8, color: c.text, fontWeight: i ? '400' : '700' }}>{inline(cell, c)}</Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function Markdown({ text, c }) {
  const lines = text.split('\n');
  const out = [];
  const base = { color: c.text, fontSize: 16, lineHeight: 25 };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const k = out.length;
    if (l.trimStart().startsWith('```')) {
      const lang = l.trim().slice(3);
      const body = [];
      while (++i < lines.length && !lines[i].trimStart().startsWith('```')) body.push(lines[i]);
      out.push(<Code key={k} lang={lang} body={body.join('\n')} c={c} />);
    } else if (l.trim().startsWith('|')) {
      const rows = [];
      for (; i < lines.length && lines[i].trim().startsWith('|'); i++) {
        if (/^[\s|:-]+$/.test(lines[i])) continue;
        rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()));
      }
      i--;
      out.push(<Table key={k} rows={rows} c={c} />);
    } else if (/^#{1,6}\s/.test(l)) {
      const n = l.indexOf(' ');
      out.push(<Text key={k} selectable style={[base, { fontWeight: '700', fontSize: n === 1 ? 22 : n === 2 ? 19 : 17, marginTop: 10 }]}>{inline(l.slice(n + 1), c)}</Text>);
    } else if (/^\s*([-*+]|\d+\.)\s/.test(l)) {
      const [, sp, mark, rest] = l.match(/^(\s*)([-*+]|\d+\.)\s(.*)$/);
      out.push(
        <View key={k} style={{ flexDirection: 'row', paddingLeft: 4 + sp.length * 6, marginVertical: 2 }}>
          <Text style={[base, { width: 22 }]}>{/\d/.test(mark) ? mark : '•'}</Text>
          <Text selectable style={[base, { flex: 1 }]}>{inline(rest, c)}</Text>
        </View>
      );
    } else if (/^>\s?/.test(l)) {
      out.push(<View key={k} style={{ borderLeftWidth: 3, borderColor: c.line, paddingLeft: 10 }}><Text selectable style={[base, { color: c.sub }]}>{inline(l.replace(/^>\s?/, ''), c)}</Text></View>);
    } else if (/^\s*(---|\*\*\*)\s*$/.test(l)) {
      out.push(<View key={k} style={{ height: 1, backgroundColor: c.line, marginVertical: 10 }} />);
    } else if (!l.trim()) {
      out.push(<View key={k} style={{ height: 8 }} />);
    } else {
      out.push(<Text key={k} selectable style={base}>{inline(l, c)}</Text>);
    }
  }
  return <View>{out}</View>;
}

export default memo(Markdown);
