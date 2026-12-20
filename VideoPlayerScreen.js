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
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { formatMediaDuration } from './mediaSupport';

export default function VideoPlayerScreen({ item, theme, onClose, onShare, onOpenExternal }) {
  const [error, setError] = useState('');
  const player = useVideoPlayer({ uri: item?.uri }, (createdPlayer) => {
    createdPlayer.loop = false;
    createdPlayer.timeUpdateEventInterval = 0.25;
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const [position, setPosition] = useState(player.currentTime || 0);

  useEffect(() => {
    const subscription = player.addListener?.('timeUpdate', (payload) => {
      setPosition(payload?.currentTime || 0);
    });
    return () => {
      subscription?.remove?.();
    };
  }, [player]);

  const duration = Number(player.duration) || 0;
  const displayError =
    status === 'error'
      ? 'Android could not play this video. The format or file may be unsupported or corrupted.'
      : error;
  const seekBy = (seconds) => {
    try {
      if (typeof player?.seekBy === 'function') {
        player.seekBy(seconds);
        setPosition(Math.max(0, (player.currentTime || 0) + seconds));
      }
    } catch (seekError) {
      setError(seekError?.message || 'This video could not be seeked.');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.iconButton}>
          <Text style={styles.headerText}>←</Text>
        </TouchableOpacity>
        <Text numberOfLines={1} style={[styles.title, { color: '#fff' }]}>{item?.name || 'Video'}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onShare} style={styles.iconButton}>
          <Text style={styles.headerText}>↗</Text>
        </TouchableOpacity>
      </View>
      {displayError ? (
        <ScrollView contentContainerStyle={styles.errorState}>
          <Text style={styles.errorText}>{displayError}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={onOpenExternal} style={styles.actionButton}>
            <Text style={styles.actionText}>Open with another app</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.secondaryButton}>
            <Text style={styles.actionText}>Back to Files</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <>
          {status === 'loading' ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
            </View>
          ) : null}
          <VideoView
            player={player}
            style={styles.video}
            nativeControls
            fullscreenOptions={{ enable: true, enterFullscreenButtonVisible: true }}
            contentFit="contain"
          />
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
            <TouchableOpacity accessibilityRole="button" onPress={() => seekBy(-10)} style={styles.controlButton}>
              <Text style={styles.controlText}>−10s</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                try {
                  if (isPlaying) player.pause();
                  else player.play();
                } catch {
                  // The hook-managed player may already have been released.
                }
              }}
              style={styles.playButton}
            >
              <Text style={styles.controlText}>{isPlaying ? 'Pause' : 'Play'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => seekBy(10)} style={styles.controlButton}>
              <Text style={styles.controlText}>+10s</Text>
            </TouchableOpacity>
          </View>
        </>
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
  video: { width: '100%', height: 320, backgroundColor: '#000' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 2, alignItems: 'center', justifyContent: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginTop: 12 },
  progressTrack: { flex: 1, height: 6, backgroundColor: '#3a4a42', borderRadius: 3, marginHorizontal: 8, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#79d5a4' },
  timeText: { color: '#fff', width: 54, textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 16 },
  controlButton: { height: 44, minWidth: 72, borderRadius: 10, backgroundColor: '#244834', alignItems: 'center', justifyContent: 'center' },
  playButton: { height: 44, minWidth: 104, borderRadius: 10, backgroundColor: '#16875f', alignItems: 'center', justifyContent: 'center' },
  controlText: { color: '#fff', fontWeight: '700' },
  errorState: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  errorText: { color: '#fff', textAlign: 'center', marginBottom: 16 },
  actionButton: { backgroundColor: '#16875f', borderRadius: 10, height: 44, paddingHorizontal: 18, justifyContent: 'center', marginBottom: 10 },
  secondaryButton: { backgroundColor: '#244834', borderRadius: 10, height: 44, paddingHorizontal: 18, justifyContent: 'center' },
  actionText: { color: '#fff', fontWeight: '700' },
});
