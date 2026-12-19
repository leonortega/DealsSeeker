/**
 * The shared help topic rules (APP.HELP.001-R3/R9, APP.HELP.SEARCH.001-R2):
 * the same sixteen topics, the contextual ordering and the matching are shared by
 * every presentation of the single help surface.
 */
import {
  HELP_TOPICS,
  orderedHelpTopics,
  type HelpTopic,
} from '../../../src/DealsSeeker.ReactNative/src/utils/helpTopics';

describe('help topics', () => {
  it('keeps exactly the sixteen essential topics grouped by view, Account first', () => {
    expect(HELP_TOPICS).toEqual([
      'help.account',
      'help.settings',
      'help.suggestions',
      'help.find',
      'help.mode',
      'help.refresh',
      'help.filters',
      'help.feed',
      'help.detail',
      'help.comments',
      'help.report',
      'help.search',
      'help.favorites',
      'help.favoritesManage',
      'help.contribute',
      'help.addOffer',
    ]);
    expect(orderedHelpTopics()).toEqual(HELP_TOPICS);
  });

  it('shows the contextually opened topic first without adding or removing any', () => {
    const ordered: readonly HelpTopic[] = orderedHelpTopics('help.report');

    expect(ordered[0]).toBe('help.report');
    expect(ordered).toHaveLength(16);
    expect(new Set(ordered)).toEqual(new Set(HELP_TOPICS));
  });
});