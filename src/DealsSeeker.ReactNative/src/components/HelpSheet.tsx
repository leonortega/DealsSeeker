import { type RefObject, useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Searchbar, Surface, Text } from 'react-native-paper';
import { useApp } from '../hooks/useApp';
import { announceStatus } from '../utils/announce';
import { platformTouchFloor } from '../utils/layout';
import { NativeBottomSheet } from './NativeBottomSheet';
import { PlatformTabIcon } from './PlatformTabIcon';
import { restoreFocus } from '../utils/focusReturn';
import { M3eHelpSheet } from '../m3e/M3eHelpSheet.android';
import { matchesHelpTopic, orderedHelpTopics, type HelpTopic } from '../utils/helpTopics';

export type { HelpTopic };

export interface HelpSheetProps {
  visible: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<unknown>;
  topic?: HelpTopic;
}

function PaperHelpSheet({ visible, onClose, returnFocusRef, topic }: HelpSheetProps) {
  const { t } = useApp();
  const [query, setQuery] = useState('');
  const orderedTopics: readonly HelpTopic[] = orderedHelpTopics(topic);
  const term = query.trim().toLowerCase();
  const visibleTopics = term ? orderedTopics.filter((item) => matchesHelpTopic(t, item, term)) : orderedTopics;

  useEffect(() => {
    if (!visible) {
      setQuery('');
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || !term) {
      return;
    }
    announceStatus(visibleTopics.length ? t(`${visibleTopics[0]}.title`) : t('help.noResults'));
  }, [query, visible, term, t, visibleTopics.length]);

  function close() {
    onClose();
    restoreFocus(returnFocusRef);
  }

  return (
    <NativeBottomSheet visible={visible} onClose={close}>
      <Surface
        accessibilityViewIsModal
        elevation={1}
        style={styles.sheet}
        testID="help-sheet"
      >
        <Text variant="headlineSmall">{t('help.title')}</Text>
        <Searchbar
          accessibilityLabel={t('help.searchPlaceholder')}
          icon={({ size, color }) => (
            <PlatformTabIcon color={color} name="search" size={size} />
          )}
          onChangeText={setQuery}
          placeholder={t('help.searchPlaceholder')}
          style={styles.search}
          testID="help-search"
          value={query}
        />
        {term && visibleTopics.length === 0 ? (
          <View style={styles.noResults}>
            <Text variant="bodyMedium" accessibilityLiveRegion="polite">
              {t('help.noResults')}
            </Text>
            <Button
              accessibilityLabel={t('help.clearSearch')}
              mode="text"
              onPress={() => setQuery('')}
              style={styles.clearAction}
              testID="help-clear-search"
            >
              {t('help.clearSearch')}
            </Button>
          </View>
        ) : null}
        <ScrollView style={styles.list}>
          {visibleTopics.map((item) => (
            <View key={item} style={styles.topic} testID="help-topic">
              <Text variant="titleMedium">{t(`${item}.title`)}</Text>
              <Text variant="bodyMedium">{t(`${item}.body`)}</Text>
            </View>
          ))}
        </ScrollView>
      </Surface>
    </NativeBottomSheet>
  );
}

/**
 * The single help surface (APP.HELP.001-R2): Android draws the approved M3E
 * frames, other platforms keep the shared Paper sheet. The topic set, order
 * and matching rules are shared (APP.HELP.001-R3/R9, APP.HELP.SEARCH.001).
 */
export function HelpSheet(props: HelpSheetProps) {
  if (Platform.OS === 'android') {
    return <M3eHelpSheet {...props} />;
  }
  return <PaperHelpSheet {...props} />;
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    gap: 12,
    padding: 20,
    width: '100%',
  },
  search: {
    marginBottom: 4,
  },
  noResults: {
    gap: 4,
    marginBottom: 8,
  },
  clearAction: {
    alignSelf: 'flex-start',
    minHeight: platformTouchFloor,
  },
  list: {
    flex: 1,
  },
  topic: {
    gap: 4,
    marginBottom: 14,
  },
});