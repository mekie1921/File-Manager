import React from 'react';
import {
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { formatMediaDuration } from './mediaSupport';

export default function AudioPlayerScreen({ item, theme, onClose, onShare, onOpenExternal }) {
  const player = useAudioPlayer({ uri: item?.uri });
  const status = useAudioPlayerStatus(player);


  const duration = Number(status.duration) || 0;
  const position = Number(status.currentTime) || 0;
  const error = status.status === 'error';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.iconButton}>
          <Text style={styles.headerText}>←</Text>
        </TouchableOpacity>
        <Text numberOfLines={1} style={[styles.title, { color: '#fff' }]}>{item?.name || 'Audio'}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onShare} style={styles.iconButton}>
          <Text style={styles.headerText}>↗</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <View style={[styles.albumMark, { backgroundColor: theme.accentSoft }]}>
          <Text style={styles.albumText}>♪</Text>
        </View>
        {error ? (
          <>
            <Text style={styles.errorText}>This audio format could not be played or the file may be corrupted.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={onOpenExternal} style={styles.actionButton}>
              <Text style={styles.actionText}>Open with another app</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.progress}>
              <Text style={styles.timeText}>{formatMediaDuration(position)}</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${duration > 0 ? Math.min(100, (position / duration) * 100) : 0}%` },
                  ]}
                />
              </View>
              <Text style={styles.timeText}>{formatMediaDuration(duration)}</Text>
            </View>
            <View style={styles.controls}>
              <TouchableOpacity accessibilityRole="button" onPress={() => {
                try { player.seekTo(Math.max(0, position - 10)); } catch {}
              }} style={styles.controlButton}>
                <Text style={styles.controlText}>−10s</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  try {
                    if (status.playing) player.pause();
                    else player.play();
                  } catch {
                    // The hook-managed player may already have been released.
                  }
                }}
                style={styles.playButton}
              >
                <Text style={styles.controlText}>{status.playing ? 'Pause' : 'Play'}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" onPress={() => {
                try { player.seekTo(Math.min(duration, position + 10)); } catch {}
              }} style={styles.controlButton}>
                <Text style={styles.controlText}>+10s</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  title: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', marginHorizontal: 8 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  albumMark: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  albumText: { color: '#16875f', fontSize: 64 },
  progress: { width: '100%', flexDirection: 'row', alignItems: 'center' },
  progressTrack: { flex: 1, height: 6, backgroundColor: '#3a4a42', borderRadius: 3, marginHorizontal: 8, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#79d5a4' },
  timeText: { color: '#fff', width: 54, textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 20 },
  controlButton: { height: 44, minWidth: 72, borderRadius: 10, backgroundColor: '#244834', alignItems: 'center', justifyContent: 'center' },
  playButton: { height: 44, minWidth: 104, borderRadius: 10, backgroundColor: '#16875f', alignItems: 'center', justifyContent: 'center' },
  controlText: { color: '#fff', fontWeight: '700' },
  errorText: { color: '#fff', textAlign: 'center', marginBottom: 16 },
  actionButton: { backgroundColor: '#16875f', borderRadius: 10, height: 44, paddingHorizontal: 18, justifyContent: 'center' },
  actionText: { color: '#fff', fontWeight: '700' },
});
