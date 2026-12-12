/**
 * The shared help topic rules (APP.HELP.001-R3/R9, APP.HELP.SEARCH.001-R2):
 * the same six topics, the contextual ordering and the matching are shared by
 * every presentation of the single help surface.
 */
import {
  HELP_TOPICS,
  matchesHelpTopic,
  orderedHelpTopics,
  type HelpTopic,
} from '../../../src/DealsSeeker.ReactNative/src/utils/helpTopics';

const t = (key: string) => `${key} text`;

describe('help topics', () => {
  it('keeps exactly the six essential topics in task order', () => {
    expect(HELP_TOPICS).toEqual([
      'help.find',
      'help.mode',
      'help.account',
      'help.contribute',
      'help.report',
      'help.favorites',
    ]);
    expect(orderedHelpTopics()).toEqual(HELP_TOPICS);
  });

  it('shows the contextually opened topic first without adding or removing any', () => {
    const ordered: readonly HelpTopic[] = orderedHelpTopics('help.report');

    expect(ordered[0]).toBe('help.report');
    expect(ordered).toHaveLength(6);
    expect(new Set(ordered)).toEqual(new Set(HELP_TOPICS));
  });

  it('matches a topic by its title or its summary, ignoring case', () => {
    expect(matchesHelpTopic(t, 'help.find', 'FIND')).toBe(true);
    expect(matchesHelpTopic(t, 'help.find', 'text')).toBe(true);
    expect(matchesHelpTopic(t, 'help.find', 'zzz')).toBe(false);
  });
});