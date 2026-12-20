import React, { useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { getPinchScale, nextImageIndex } from './mediaSupport';

function distance(touches) {
  if (touches.length < 2) return 0;
  const [first, second] = touches;
  return Math.sqrt(
    (first.pageX - second.pageX) ** 2 +
    (first.pageY - second.pageY) ** 2
  );
}

export default function ImageViewer({ item, items, theme, onClose, onShare, onOpenExternal }) {
  const imageItems = useMemo(
    () => (Array.isArray(items) ? items.filter((entry) => !entry.isDirectory) : [item]),
    [items, item]
  );
  const initialIndex = Math.max(0, imageItems.findIndex((entry) => entry.uri === item.uri));
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [imageError, setImageError] = useState('');
  const [pinchStart, setPinchStart] = useState(null);
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: (_, gesture) => gesture.numberActiveTouches >= 2,
    onMoveShouldSetPanResponder: (_, gesture) => gesture.numberActiveTouches >= 2,
    onPanResponderGrant: (event) => {
      const startDistance = distance(event.nativeEvent.touches);
      if (startDistance) setPinchStart({ distance: startDistance, scale });
    },
    onPanResponderMove: (event) => {
      if (!pinchStart) return;
      const currentDistance = distance(event.nativeEvent.touches);
      if (!currentDistance) return;
      setScale(getPinchScale(pinchStart.scale, pinchStart.distance, currentDistance));
    },
    onPanResponderRelease: () => setPinchStart(null),
    onPanResponderTerminate: () => setPinchStart(null),
  });

  const current = imageItems[index] || item;
  const resetView = () => {
    setScale(1);
    setPinchStart(null);
    setRotation(0);
  };
  const navigate = (direction) => {
    const nextIndex = nextImageIndex(imageItems, index, direction);
    if (nextIndex >= 0) {
      setIndex(nextIndex);
      setImageError('');
      resetView();
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.iconButton}>
          <Text style={styles.headerText}>←</Text>
        </TouchableOpacity>
        <Text numberOfLines={1} style={[styles.title, { color: '#fff' }]}>{current?.name || 'Image'}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onShare} style={styles.iconButton}>
          <Text style={styles.headerText}>↗</Text>
        </TouchableOpacity>
      </View>
      <View {...panResponder.panHandlers} style={styles.viewer}>
        {imageError ? (
          <View style={styles.errorState}>
            <Text style={styles.errorText}>{imageError}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={onOpenExternal} style={styles.actionButton}>
              <Text style={styles.actionText}>Open externally</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Animated.View
            style={[
              styles.imageWrap,
              {
                transform: [
                  { scale },
                  { rotate: `${rotation}deg` },
                ],
              },
            ]}
          >
            <Image
              source={{ uri: current?.uri }}
              style={styles.image}
              contentFit="contain"
              transition={120}
              onError={() => setImageError('This image could not be decoded or is no longer available.')}
            />
          </Animated.View>
        )}
      </View>
      <View style={styles.toolbar}>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigate(-1)} style={styles.toolButton}>
          <Text style={styles.headerText}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => setScale((value) => Math.max(1, value - 0.25))} style={styles.toolButton}>
          <Text style={styles.headerText}>−</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={resetView} style={styles.toolButton}>
          <Text style={styles.headerText}>Fit</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => setScale((value) => Math.min(5, value + 0.25))} style={styles.toolButton}>
          <Text style={styles.headerText}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => setRotation((value) => (value + 90) % 360)} style={styles.toolButton}>
          <Text style={styles.headerText}>↻</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigate(1)} style={styles.toolButton}>
          <Text style={styles.headerText}>›</Text>
        </TouchableOpacity>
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
  viewer: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  imageWrap: { width: '100%', height: '100%' },
  image: { width: '100%', height: '100%' },
  toolbar: { height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 8 },
  toolButton: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  errorState: { alignItems: 'center', paddingHorizontal: 24 },
  errorText: { color: '#fff', textAlign: 'center', marginBottom: 16 },
  actionButton: { backgroundColor: '#16875f', borderRadius: 10, paddingHorizontal: 18, height: 44, justifyContent: 'center' },
  actionText: { color: '#fff', fontWeight: '700' },
});
