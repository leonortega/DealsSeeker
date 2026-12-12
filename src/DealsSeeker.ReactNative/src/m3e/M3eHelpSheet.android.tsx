/**
 * The single help surface (APP.HELP.001-R2) on the shared rising panel, the
 * same container suggestions and search use: grabber, title and close in its
 * top app bar, with the topic list scrolling inside the panel so every topic
 * stays reachable. There is no search entry point (APP.HELP.001-R8): topics
 * are grouped by view (APP.HELP.001-R3/R10) and a contextual topic leads its
 * category, with that category shown first.
 */
import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../hooks/useApp';
import { restoreFocus } from '../utils/focusReturn';
import { HELP_TOPIC_GROUPS, type HelpTopic } from '../utils/helpTopics';
import { M3eRisingSheet } from './M3eRisingSheet.android';
import {
  Column,
  M3eListItem,
  M3eText,
  M3eTheme,
  fillMaxSize,
  padding,
  verticalScroll,
  type M3eAndroidIconName,
} from './kit.android';

/** Each topic row keeps a task-appropriate icon. */
function topicIcon(topic: HelpTopic): M3eAndroidIconName {
  switch (topic) {
    case 'help.mode':
      return 'swap_horiz';
    case 'help.filters':
      return 'filter_alt_off';
    case 'help.feed':
      return 'amp_stories';
    case 'help.detail':
      return 'visibility';
    case 'help.comments':
      return 'chat';
    case 'help.search':
      return 'search';
    case 'help.favoritesManage':
      return 'check_box';
    case 'help.account':
      return 'person';
    case 'help.guest':
      return 'person_off';
    case 'help.settings':
      return 'settings';
    case 'help.suggestions':
      return 'lightbulb';
    case 'help.contribute':
      return 'add';
    case 'help.addOffer':
      return 'photo_camera';
    case 'help.report':
      return 'report';
    case 'help.favorites':
      return 'bookmark_add';
    default:
      return 'explore';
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

  if (!visible) {
    return null;
  }

  function close() {
    onClose();
    restoreFocus(returnFocusRef);
  }

  // Per-view category groups (APP.HELP.001-R10): a contextual topic leads its
  // category, and that category is shown first.
  const displayGroups = HELP_TOPIC_GROUPS.map((group) => ({
    category: group.category,
    topics: [...group.topics] as HelpTopic[],
  }));
  if (topic) {
    const groupIndex = displayGroups.findIndex((group) => group.topics.includes(topic));
    if (groupIndex >= 0) {
      const [group] = displayGroups.splice(groupIndex, 1);
      group.topics = [topic, ...group.topics.filter((item) => item !== topic)];
      displayGroups.unshift(group);
    }
  }

  return (
    <M3eRisingSheet
      title={t('help.heading')}
      closeLabel={t('common.close')}
      palette={palette}
      testIDPrefix="m3e-help-sheet"
      onClose={close}
    >
      {/* The scroll viewport starts below the panel bar, so scrolling never
          covers the title or the close action. */}
      <View style={styles.scrollArea}>
        <M3eTheme palette={palette}>
          <Column
            modifiers={[fillMaxSize(), verticalScroll(), padding(16, 16, 16, 16)]}
            verticalArrangement={{ spacedBy: 8 }}
          >
            {displayGroups.flatMap((group) => [
            <M3eText key={group.category} bold size={16}>
              {t(group.category)}
            </M3eText>,
            ...group.topics.map((item) => (
              <M3eListItem
                icon={topicIcon(item)}
                key={item}
                supporting={t(`${item}.body`)}
                title={t(`${item}.title`)}
              />
            )),
          ])}
          </Column>
        </M3eTheme>
      </View>
    </M3eRisingSheet>
  );
}

const styles = StyleSheet.create({
  // Below the panel bar (grabber offset + bar height + breathing room).
  scrollArea: { flex: 1, marginTop: 84 },
});
