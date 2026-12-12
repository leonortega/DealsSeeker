/**
 * APP.M3E.001 `sh_help` / `sh_help_search` (H4/H5 · Help) for Android.
 *
 * The single dismissible help surface (APP.HELP.001-R2): the sheet frame lists
 * the contextual topics first and the search frame filters the same six topics
 * in place (APP.HELP.SEARCH.001). The six essential topics (APP.HELP.001-R3)
 * replace the four designed mock rows; topics that do not fit a designed slot
 * are appended after the listed rows (APP.M3E.001-R9).
 */
import { useEffect, useState, type RefObject } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../hooks/useApp';
import { announceStatus } from '../utils/announce';
import { restoreFocus } from '../utils/focusReturn';
import { matchesHelpTopic, orderedHelpTopics, type HelpTopic } from '../utils/helpTopics';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import { Shape } from '@expo/ui/jetpack-compose';
import {
  Box,
  Column,
  M3eIconButton,
  M3eListItem,
  Surface,
  fillMaxSize,
  size,
  type M3eAndroidIconName,
} from './kit.android';
import { REFERENCE_COLORS, ROSE_CHIP_COLOR } from './referenceDesign';

/** The designed sheet box starts at y=360 of the 892dp canvas. */
const SHEET_TOP = 360;
const CANVAS_HEIGHT = 892;
/** The designed help rows start at y=408, 72dp tall, four slots. */
const HELP_ROW_TOP = 408;
const HELP_ROW_HEIGHT = 72;
const HELP_ROW_SLOTS = 4;
/** The search frame's rows start at y=168 with three designed slots. */
const SEARCH_ROW_TOP = 168;
const SEARCH_ROW_SLOTS = 3;

/** The appended topic row keeps a task-appropriate icon (the designed slots keep theirs). */
function appendedTopicIcon(topic: HelpTopic): M3eAndroidIconName {
  switch (topic) {
    case 'help.favorites':
      return 'bookmark_add';
    case 'help.report':
      return 'report';
    default:
      return 'help';
  }
}

export interface M3eHelpSheetProps {
  visible: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<unknown>;
  topic?: HelpTopic;
}

export function M3eHelpSheet({ visible, onClose, returnFocusRef, topic }: M3eHelpSheetProps) {
  const { palette, t } = useApp();
  const [query, setQuery] = useState('');
  // The designed sheet draws no search entry point; APP.HELP.SEARCH.001-R1 needs
  // one, so the sheet's title row carries it and opens the search frame.
  const [searchMode, setSearchMode] = useState(false);

  const term = query.trim().toLowerCase();
  const orderedTopics = orderedHelpTopics(topic);
  const matches = term ? orderedTopics.filter((item) => matchesHelpTopic(t, item, term)) : orderedTopics;
  const searching = searchMode || term.length > 0;
  const frameId = searching ? 'sh_help_search' : 'sh_help';

  useEffect(() => {
    if (!visible) {
      return;
    }
    // APP.MODALITY.UNIFICATION.001-R4/R5: one Back invocation dismisses this
    // sheet through its normal path and never pops the route underneath.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      restoreFocus(returnFocusRef);
      return true;
    });
    return () => subscription.remove();
  }, [onClose, returnFocusRef, visible]);

  // APP.HELP.SEARCH.001-R7: results and the no-match state are announced.
  useEffect(() => {
    if (!visible || !searching) {
      return;
    }
    announceStatus(matches.length > 0 ? t(`${matches[0]}.title`) : t('help.noMatch'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, visible]);

  function close() {
    // Reopening starts from the topic list again.
    setQuery('');
    setSearchMode(false);
    onClose();
    restoreFocus(returnFocusRef);
  }

  /** Back from the search frame returns to the sheet with every topic (R5). */
  function leaveSearch() {
    setQuery('');
    setSearchMode(false);
  }

  if (!visible) {
    return null;
  }

  const bindings: Record<string, M3eFrameBinding> = {};

  if (!searching) {
    // The frame's back arrow is the explicit close control (APP.HELP.001-R4).
    bindings['sh_help:i0_0'] = { label: t('common.close'), onPress: close };
    bindings['sh_help:i2_0'] = { label: t('help.heading') };
    for (let slot = 0; slot < HELP_ROW_SLOTS; slot += 1) {
      const item = orderedTopics[slot];
      bindings[`sh_help:i3_${slot}`] = item
        ? { label: t(`${item}.title`), supporting: t(`${item}.body`) }
        : { hidden: true };
    }
  } else {
    // The search frame's back arrow returns to the sheet, keeping help open (R3/R5).
    bindings['sh_help_search:i1_0'] = { label: t('common.close'), onPress: leaveSearch };
    bindings['sh_help_search:i2_0'] = {
      label: t('help.searchHint'),
      inputValue: query,
      onInputChange: setQuery,
    };
    for (let slot = 0; slot < SEARCH_ROW_SLOTS; slot += 1) {
      const item = matches[slot];
      bindings[`sh_help_search:i3_${slot}`] = item
        ? { label: t(`${item}.title`), supporting: t(`${item}.body`) }
        : { hidden: true };
    }
    // APP.HELP.SEARCH.001-R4: the no-match recovery stands in only when nothing matched.
    bindings['sh_help_search:i4_0'] = { hidden: matches.length > 0, label: t('help.noMatch') };
    bindings['sh_help_search:i5_0'] = {
      hidden: matches.length > 0,
      label: t('help.clearSearch'),
      onPress: () => setQuery(''),
    };
  }

  const extras: M3eFrameExtra[] = [];
  if (!searching) {
    // APP.HELP.SEARCH.001-R1: the designed sheet draws no search entry point, so
    // the sheet's title row carries one (APP.M3E.001-R9); it opens the search frame.
    extras.push({
      id: 'sh_help:search-entry',
      x: 344,
      y: SHEET_TOP,
      width: 48,
      height: 48,
      render: () => (
        // Top-bar controls wear the filled circular chip (APP.M3E.001-R11): rose
        // here, like the sheet's back control; help wears pale blue.
        <Surface color={ROSE_CHIP_COLOR} contentColor={REFERENCE_COLORS.ink} shape={Shape.Circle({ radius: 1 })} modifiers={[size(40, 40)]}>
          <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
            <M3eIconButton
              icon="search"
              label={t('help.searchHint')}
              variant="standard"
              onClick={() => setSearchMode(true)}
              testID="m3e-help-search-entry"
            />
          </Box>
        </Surface>
      ),
    });
  }
  if (!searching && orderedTopics.length > HELP_ROW_SLOTS) {
    // APP.HELP.001-R3 / APP.M3E.001-R9: the topics that do not fit the four
    // listed rows follow them. The surface scales the whole 892dp canvas (it
    // draws no footer), so every row fits below the designed slots.
    const overflow = orderedTopics.slice(HELP_ROW_SLOTS);
    extras.push({
      id: 'sh_help:appended-topics',
      x: 16,
      y: HELP_ROW_TOP + HELP_ROW_SLOTS * HELP_ROW_HEIGHT,
      width: 380,
      height: overflow.length * HELP_ROW_HEIGHT,
      render: () => (
        <Column>
          {overflow.map((item) => (
            <M3eListItem
              icon={appendedTopicIcon(item)}
              key={item}
              supporting={t(`${item}.body`)}
              title={t(`${item}.title`)}
            />
          ))}
        </Column>
      ),
    });
  }
  if (searching && matches.length > SEARCH_ROW_SLOTS) {
    // APP.HELP.SEARCH.001-R3: every matching topic stays reachable; the extra
    // rows follow the designed slots (the no-match parts are hidden here).
    const overflow = matches.slice(SEARCH_ROW_SLOTS);
    extras.push({
      id: 'sh_help_search:extra-topics',
      x: 16,
      y: SEARCH_ROW_TOP + SEARCH_ROW_SLOTS * HELP_ROW_HEIGHT,
      width: 380,
      height: overflow.length * HELP_ROW_HEIGHT,
      render: () => (
        <Column>
          {overflow.map((item) => (
            <M3eListItem
              icon={appendedTopicIcon(item)}
              key={item}
              supporting={t(`${item}.body`)}
              title={t(`${item}.title`)}
            />
          ))}
        </Column>
      ),
    });
  }

  return (
    <View style={StyleSheet.absoluteFill} testID="m3e-help-sheet">
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        {/* The sheet frame is the surface; the search frame is a full-screen surface. */}
        <M3eFrame
          bindings={bindings}
          canvasBackground={searching ? palette.background : 'transparent'}
          /* The sheet draws no footer of its own: the whole canvas is the surface. */
          contentHeight={CANVAS_HEIGHT}
          extras={extras}
          footer="native"
          frameId={frameId}
          palette={palette}
        />
        {!searching ? (
          /* Everything above the design's sheet box is the scrim: it closes. */
          <Pressable
            accessibilityLabel={t('common.close')}
            accessibilityRole="button"
            onPress={close}
            style={[StyleSheet.absoluteFill, { height: `${(SHEET_TOP / CANVAS_HEIGHT) * 100}%` }]}
            testID="m3e-help-scrim"
          />
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}