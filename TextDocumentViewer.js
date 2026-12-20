import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import { File as ExpoFile } from 'expo-file-system';

export default function TextDocumentViewer({ item, theme, onClose, onShare, onOpenExternal }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const text = await new ExpoFile(item.uri).text();
        if (mounted) setContent(text);
      } catch (readError) {
        if (mounted) setError(readError?.message || 'This text document could not be read.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [item.uri]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.iconButton}>
          <Text style={styles.headerText}>←</Text>
        </TouchableOpacity>
        <Text numberOfLines={1} style={[styles.title, { color: '#fff' }]}>{item?.name || 'Text document'}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onShare} style={styles.iconButton}>
          <Text style={styles.headerText}>↗</Text>
        </TouchableOpacity>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#79d5a4" /></View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={onOpenExternal} style={styles.actionButton}>
            <Text style={styles.actionText}>Open externally</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.document, { backgroundColor: theme.card }]}>
          <Text selectable style={{ color: theme.text, lineHeight: 22 }}>{content || '(Empty text document)'}</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  title: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', marginHorizontal: 8 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  document: { minHeight: '100%', margin: 12, borderRadius: 12, padding: 16 },
  errorText: { color: '#fff', textAlign: 'center', marginBottom: 16 },
  actionButton: { backgroundColor: '#16875f', borderRadius: 10, height: 44, paddingHorizontal: 18, justifyContent: 'center' },
  actionText: { color: '#fff', fontWeight: '700' },
});
