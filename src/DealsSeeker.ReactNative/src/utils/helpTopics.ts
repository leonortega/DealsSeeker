/**
 * The six essential help topics (APP.HELP.001-R3) and their ordering and
 * matching rules, shared by every presentation of the single help surface
 * (APP.HELP.001-R2) so the Paper sheet and the Android M3E frames keep the
 * same topic set, order and filtering (APP.HELP.SEARCH.001-R2/R5/R8).
 */

export const HELP_TOPICS = [
  'help.find',
  'help.mode',
  'help.account',
  'help.contribute',
  'help.report',
  'help.favorites',
] as const;

export type HelpTopic = (typeof HELP_TOPICS)[number];

/** A contextually opened surface shows the relevant topic first (APP.HELP.001-R3/R9). */
export function orderedHelpTopics(topic?: HelpTopic): readonly HelpTopic[] {
  return topic ? [topic, ...HELP_TOPICS.filter((item) => item !== topic)] : HELP_TOPICS;
}

/** Matching considers the topic title and its plain-language summary (APP.HELP.SEARCH.001-R2). */
export function matchesHelpTopic(t: (key: string) => string, topic: HelpTopic, term: string) {
  return `${t(`${topic}.title`)} ${t(`${topic}.body`)}`.toLowerCase().includes(term.toLowerCase());
}