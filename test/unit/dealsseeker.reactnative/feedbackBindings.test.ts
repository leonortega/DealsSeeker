import {
  REPORT_REASON_KEYS,
  reportBindings,
  reportConfirmationLines,
  reportFrameId,
  suggestionBindings,
  suggestionFrameId,
} from '../../../src/DealsSeeker.ReactNative/src/screens/feedbackBindings';

const t = (key: string) => key;

describe('suggestionFrameId', () => {
  test('the form shows until the submission completes', () => {
    expect(suggestionFrameId({ submitted: false })).toBe('fb_suggest');
    expect(suggestionFrameId({ submitted: true })).toBe('fb_suggest_done');
  });
});

describe('suggestionBindings', () => {
  const actions = { backToOffers: jest.fn() };

  test('the form hides every designed part the panel and its fields replace', () => {
    const bindings = suggestionBindings({ t, frameId: 'fb_suggest', actions });
    // The rising panel owns the surface, title, close action and footer action
    // (SUGGESTIONS.SUBMIT.001-R1/R7), and the screen owns its two fields.
    [
      'fb_suggest:i0_0',
      'fb_suggest:i1_0',
      'fb_suggest:i2_0',
      'fb_suggest:i3_0',
      'fb_suggest:i4_0',
      'fb_suggest:i5_0',
      'fb_suggest:i6_0',
      'fb_suggest:i7_0',
      'fb_suggest:i8_0',
      'fb_suggest:i9_0',
      'fb_suggest:i10_0',
      'fb_suggest:i11_0',
    ].forEach((id) => expect(bindings[id]?.hidden).toBe(true));
  });

  test('the completion frame never redirects on its own', () => {
    const backToOffers = jest.fn();
    const bindings = suggestionBindings({
      t,
      frameId: 'fb_suggest_done',
      actions: { backToOffers },
    });
    // The completion text stands inside the colored container on screen (APP.M3E.001-R15).
    expect(bindings['fb_suggest_done:i2_0']?.hidden).toBe(true);
    expect(bindings['fb_suggest_done:i3_0']?.hidden).toBe(true);
    expect(bindings['fb_suggest_done:i4_0']?.hidden).toBe(true);
    expect(bindings['fb_suggest_done:i5_0']?.label).toBe('suggestions.backToOffers');
    expect(bindings['fb_suggest_done:i1_0']?.label).toBe('common.close');
    bindings['fb_suggest_done:i5_0']?.onPress?.();
    expect(backToOffers).toHaveBeenCalled();
    bindings['fb_suggest_done:i1_0']?.onPress?.();
    expect(backToOffers).toHaveBeenCalledTimes(2);
  });
});

describe('reportFrameId', () => {
  test('the sheet shows until the report is recorded', () => {
    expect(reportFrameId({ submitted: false })).toBe('fb_report');
    expect(reportFrameId({ submitted: true })).toBe('fb_report_done');
  });
});

describe('reportBindings', () => {
  const actions = {
    selectReason: jest.fn(),
    backToOffers: jest.fn(),
  };

  function input(overrides: Partial<Parameters<typeof reportBindings>[0]> = {}) {
    return {
      t,
      frameId: 'fb_report' as const,
      offerDescription: 'Taco Tuesday · 30% off',
      offerBusiness: 'Taco Place',
      reason: null,
      actions,
      ...overrides,
    };
  }

  test('the panel offers the five designed reasons and requires a selection', () => {
    const bindings = reportBindings(input({ reason: 'reports.reason.location' }));
    REPORT_REASON_KEYS.forEach((key, index) => {
      expect(bindings[`fb_report:i${4 + index}_0`]?.label).toBe(key);
    });
    expect(bindings['fb_report:i4_0']?.checked).toBe(false);
    expect(bindings['fb_report:i5_0']?.checked).toBe(true);

    bindings['fb_report:i4_0']?.onPress?.();
    expect(actions.selectReason).toHaveBeenCalledWith('reports.reason.gone');
  });

  test('the panel shows the offer preview and hides what it draws itself', () => {
    const bindings = reportBindings(input({ offerImageUri: 'file:///offer.jpg' }));
    // The rising panel draws the surface, the bar (title, help, close) and the
    // footer (REPORTS.SHEET.001-R1/R2); the screen draws its own message field.
    ['i0_0', 'i1_0', 'i2_0', 'i9_0', 'i10_0', 'i11_0', 'i12_0', 'i12_1'].forEach((suffix) =>
      expect(bindings[`fb_report:${suffix}`]?.hidden).toBe(true)
    );
    expect(bindings['fb_report:i3_0']?.label).toBe('Taco Tuesday · 30% off');
    expect(bindings['fb_report:i3_0']?.supporting).toBe('Taco Place');
    // The preview leads with the offer photo, not an icon.
    expect(bindings['fb_report:i3_0']?.leadingImageUri).toBe('file:///offer.jpg');
  });

  test('the recorded frame states the demotion and waits for a return', () => {
    const backToOffers = jest.fn();
    const bindings = reportBindings(
      input({ frameId: 'fb_report_done', actions: { ...actions, backToOffers } })
    );
    expect(bindings['fb_report_done:i2_0']?.hidden).toBe(true);
    expect(bindings['fb_report_done:i3_0']?.hidden).toBe(true);
    expect(bindings['fb_report_done:i4_0']?.hidden).toBe(true);
    expect(bindings['fb_report_done:i6_0']?.label).toBe('reports.doneSnackbar');
    bindings['fb_report_done:i5_0']?.onPress?.();
    expect(backToOffers).toHaveBeenCalled();
  });
});

describe('reportConfirmationLines', () => {
  test('restates the reason, the message and the offer without identifiers', () => {
    expect(
      reportConfirmationLines({
        t,
        reason: 'reports.reason.content',
        message: '  Spam photos ',
        offerBusiness: 'Taco Place',
      })
    ).toEqual(['reports.reason.content', 'Spam photos', 'Taco Place']);
  });

  test('drops empty lines', () => {
    expect(
      reportConfirmationLines({ t, reason: null, message: '   ', offerBusiness: 'Taco Place' })
    ).toEqual(['Taco Place']);
  });
});
