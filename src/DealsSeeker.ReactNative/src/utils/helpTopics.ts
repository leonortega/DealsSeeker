/**
 * The comprehensive help topics (APP.HELP.001-R3) grouped by view, and their
 * ordering and matching rules, shared by every presentation of the single
 * help surface (APP.HELP.001-R2) so the Paper sheet and the Android M3E
 * frames keep the same topic set and order.
 */

export const HELP_TOPIC_GROUPS = [
  {
    category: 'help.category.account',
    topics: ['help.account', 'help.settings', 'help.suggestions'],
  },
  {
    category: 'help.category.offers',
    topics: [
      'help.find',
      'help.mode',
      'help.refresh',
      'help.filters',
      'help.feed',
      'help.detail',
      'help.comments',
      'help.report',
    ],
  },
  { category: 'help.category.search', topics: ['help.search'] },
  { category: 'help.category.favorites', topics: ['help.favorites', 'help.favoritesManage'] },
  { category: 'help.category.addOffer', topics: ['help.contribute', 'help.addOffer'] },
] as const;

export type HelpTopic = (typeof HELP_TOPIC_GROUPS)[number]['topics'][number];

export const HELP_TOPICS = HELP_TOPIC_GROUPS.flatMap((group) => group.topics) as readonly HelpTopic[];

/** A contextually opened surface shows the relevant topic first (APP.HELP.001-R3/R9). */
export function orderedHelpTopics(topic?: HelpTopic): readonly HelpTopic[] {
  return topic ? [topic, ...HELP_TOPICS.filter((item) => item !== topic)] : HELP_TOPICS;
}
