/**
 * The Add Offer Photo step's uploaded-photo presentation (ADD.OFFER.IMAGE.SIZE.001-R5/R6):
 * one photo fills the area as a preview with a position counter, several photos
 * form a draggable grid. Tiles reorder by dragging (with assistive-technology
 * move actions as the labeled equivalent) and remove through their badge.
 */
import { useState } from 'react';
import { Image as RNImage, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { referenceColorsForMode, type ReferenceMode } from '../m3e/referenceDesign';
import { motion } from '../theme';

const GAP = 12;
/** The grid shares the step's photo area with the step label above it, so its
 *  first row clears the label's last line instead of touching it. */
const TOP_INSET = 8;
const cameraIconSource = require('@expo/material-symbols/icons/photo_camera.xml');
const galleryIconSource = require('@expo/material-symbols/icons/photo_library.xml');
const dragIconSource = require('@expo/material-symbols/icons/swap_horiz.xml');

export interface PhotoGridImage {
  uri: string;
  label: string;
}

interface TileProps {
  image: PhotoGridImage;
  index: number;
  tileWidth: number;
  tileHeight: number;
  originX: number;
  originY: number;
  count: number;
  selected: boolean;
  removeLabel: string;
  moveForwardLabel: string;
  moveBackwardLabel: string;
  onSelect: (index: number) => void;
  onRemove: (index: number) => void;
  onReorder: (from: number, to: number) => void;
  styles: PhotoGridStyles;
}

type PhotoGridStyles = ReturnType<typeof makeStyles>;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function targetIndexFor(centerX: number, centerY: number, tileWidth: number, tileHeight: number, count: number) {
  const cols = 2;
  const col = clamp(Math.round((centerX - tileWidth / 2) / (tileWidth + GAP)), 0, cols - 1);
  const rows = Math.max(1, Math.ceil(count / cols));
  const row = clamp(Math.round((centerY - tileHeight / 2) / (tileHeight + GAP)), 0, rows - 1);
  return clamp(row * cols + col, 0, count - 1);
}

function PhotoTile(props: TileProps) {
  const { image, index, tileWidth, tileHeight, originX, originY, count, selected, styles } = props;
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const [dragging, setDragging] = useState(false);

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .activeOffsetY([-8, 8])
    .runOnJS(true)
    .onStart(() => {
      setDragging(true);
      scale.value = withSpring(1.04, motion.spring.expressive);
    })
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd((event) => {
      setDragging(false);
      scale.value = withSpring(1, motion.spring.standard);
      translateX.value = withSpring(0, motion.spring.standard);
      translateY.value = withSpring(0, motion.spring.standard);
      const target = targetIndexFor(
        originX + tileWidth / 2 + event.translationX,
        originY + tileHeight / 2 + event.translationY,
        tileWidth,
        tileHeight,
        count
      );
      if (target !== index) {
        props.onReorder(index, target);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }, { scale: scale.value }],
    zIndex: dragging ? 2 : 1,
    elevation: dragging ? 8 : 0,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        layout={LinearTransition.springify()
          .damping(motion.spring.standard.damping)
          .stiffness(motion.spring.standard.stiffness)
          .mass(motion.spring.standard.mass)}
        style={[
          styles.tile,
          {
            left: originX,
            top: originY,
            width: tileWidth,
            height: tileHeight,
            borderWidth: selected ? 3 : 0,
          },
          animatedStyle,
        ]}
      >
        <Pressable
          android_ripple={{ color: 'rgba(128,128,128,0.35)', borderless: false }}
          accessibilityActions={[
            { name: 'moveForward', label: props.moveForwardLabel },
            { name: 'moveBackward', label: props.moveBackwardLabel },
          ]}
          accessibilityLabel={image.label}
          accessibilityRole="button"
          onAccessibilityAction={(event) => {
            const action = event.nativeEvent.actionName;
            if (action === 'moveForward' && index < count - 1) {
              props.onReorder(index, index + 1);
            }
            if (action === 'moveBackward' && index > 0) {
              props.onReorder(index, index - 1);
            }
          }}
          onPress={() => props.onSelect(index)}
          style={styles.fill}
          testID={`m3e-add-photo-tile-${index}`}
        >
          <Image contentFit="cover" source={{ uri: image.uri }} style={styles.fill} />
        </Pressable>
        {selected ? (
          <View pointerEvents="none" style={[styles.badge, styles.checkBadge]}>
            <Text style={styles.checkText}>✓</Text>
          </View>
        ) : null}
        <Pressable
          android_ripple={{ color: 'rgba(128,128,128,0.35)', borderless: false }}
          accessibilityLabel={props.removeLabel}
          accessibilityRole="button"
          onPress={() => props.onRemove(index)}
          style={[styles.badge, styles.removeBadge]}
          testID={`m3e-add-remove-photo-${index}`}
        >
          <Text style={styles.removeText}>×</Text>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

export interface PhotoGridProps {
  /** Appearance of the host view, so badges and the add tile resolve their dark counterpart. */
  mode?: ReferenceMode;
  images: PhotoGridImage[];
  selectedIndex: number;
  maxPhotos: number;
  addLabel: string;
  removeLabel: string;
  dragHintLabel: string;
  moveForwardLabel: string;
  moveBackwardLabel: string;
  onSelect: (index: number) => void;
  onRemove: (index: number) => void;
  onReorder: (from: number, to: number) => void;
  onAdd: () => void;
}

/** Two-column drag-reorder grid with an add tile while slots remain. */
export function PhotoGrid(props: PhotoGridProps) {
  const styles = makeStyles(referenceColorsForMode(props.mode ?? 'light'));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const hintHeight = props.images.length > 1 ? 24 : 0;
  const gridHeight = Math.max(0, size.height - hintHeight - TOP_INSET);
  const tileWidth = size.width > 0 ? (size.width - GAP) / 2 : 0;
  const cells = props.images.length + (props.images.length < props.maxPhotos ? 1 : 0);
  const rows = Math.max(1, Math.ceil(cells / 2));
  const tileHeight = gridHeight > 0 ? (gridHeight - GAP * (rows - 1)) / rows : 0;

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize((previous) =>
      previous.width === width && previous.height === height ? previous : { width, height }
    );
  }

  return (
    <View onLayout={onLayout} style={styles.container} testID="m3e-add-photo-grid">
      {tileWidth > 0 && tileHeight > 0 ? (
        <>
          {props.images.map((image, index) => (
            <PhotoTile
              key={image.uri}
              image={image}
              index={index}
              tileWidth={tileWidth}
              tileHeight={tileHeight}
              originX={(index % 2) * (tileWidth + GAP)}
              originY={TOP_INSET + Math.floor(index / 2) * (tileHeight + GAP)}
              count={props.images.length}
              selected={index === props.selectedIndex}
              removeLabel={props.removeLabel}
              moveForwardLabel={props.moveForwardLabel}
              moveBackwardLabel={props.moveBackwardLabel}
              onSelect={props.onSelect}
              onRemove={props.onRemove}
              onReorder={props.onReorder}
              styles={styles}
            />
          ))}
          {props.images.length < props.maxPhotos ? (
            <Pressable
              android_ripple={{ color: 'rgba(128,128,128,0.35)', borderless: false }}
              accessibilityLabel={props.addLabel}
              accessibilityRole="button"
              onPress={props.onAdd}
              style={[
                styles.tile,
                styles.addTile,
                {
                  left: (props.images.length % 2) * (tileWidth + GAP),
                  top: TOP_INSET + Math.floor(props.images.length / 2) * (tileHeight + GAP),
                  width: tileWidth,
                  height: tileHeight,
                },
              ]}
              testID="m3e-add-photo-add"
            >
              <RNImage source={cameraIconSource} style={styles.addIcon} />
              <Text style={styles.addText}>{props.addLabel}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
      {props.images.length > 1 ? (
        <View style={styles.hintRow}>
          <RNImage source={dragIconSource} style={styles.hintIcon} />
          <Text style={styles.hintText}>{props.dragHintLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface PhotoPreviewProps {
  /** Appearance of the host view, so badges resolve their dark counterpart. */
  mode?: ReferenceMode;
  image: PhotoGridImage;
  positionLabel: string;
  removeLabel: string;
  onRemove: () => void;
}

/** The single-photo presentation: full-area preview, remove badge, counter pill. */
export function PhotoPreview(props: PhotoPreviewProps) {
  const styles = makeStyles(referenceColorsForMode(props.mode ?? 'light'));
  return (
    <View style={[styles.container, styles.previewFrame]} testID="m3e-add-photo-preview">
      <Image contentFit="cover" source={{ uri: props.image.uri }} style={styles.fill} />
      <Pressable
        android_ripple={{ color: 'rgba(128,128,128,0.35)', borderless: false }}
        accessibilityLabel={props.removeLabel}
        accessibilityRole="button"
        onPress={props.onRemove}
        style={[styles.badge, styles.removeBadge, styles.previewRemoveBadge]}
        testID="m3e-add-remove-photo-0"
      >
        <Text style={styles.removeText}>×</Text>
      </Pressable>
      <View style={styles.counterPill}>
        <RNImage source={galleryIconSource} style={styles.counterIcon} />
        <Text style={styles.counterText}>{props.positionLabel}</Text>
      </View>
    </View>
  );
}

function makeStyles(c: ReturnType<typeof referenceColorsForMode>) {
  return StyleSheet.create({
  container: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  /** One photo fills the design's photo card, so it keeps the card's corners. */
  previewFrame: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  tile: {
    position: 'absolute',
    borderRadius: 16,
    overflow: 'hidden',
    borderColor: c.accent,
  },
  badge: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    top: 8,
    left: 8,
    backgroundColor: c.accent,
  },
  checkText: {
    color: c.background,
    fontSize: 13,
    fontWeight: '700',
  },
  removeBadge: {
    top: 8,
    right: 8,
    backgroundColor: c.background,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  previewRemoveBadge: {
    top: 12,
    right: 12,
  },
  removeText: {
    color: c.ink,
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 18,
  },
  addTile: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.sageLine,
    backgroundColor: c.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addIcon: {
    width: 24,
    height: 24,
    tintColor: c.sageInk,
  },
  addText: {
    color: c.inkMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  hintRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  hintIcon: {
    width: 16,
    height: 16,
    tintColor: c.inkMuted,
  },
  hintText: {
    color: c.inkMuted,
    fontSize: 13,
  },
  counterPill: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  // The counter pill keeps its dark photo scrim in both appearances, so its glyphs stay white.
  counterIcon: {
    width: 14,
    height: 14,
    tintColor: '#ffffff',
  },
  counterText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  });
}
