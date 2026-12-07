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

  test('the form keeps the designed title, submit and failure snackbar', () => {
    const bindings = suggestionBindings({
      t,
      frameId: 'fb_suggest',
      message: '',
      messageMaxLength: 120,
      contact: '',
      contactMaxLength: 254,
      status: 'suggestions.sendFailed',
      actions,
    });
    expect(bindings['fb_suggest:i1_0']?.label).toBe('suggestions.title');
    expect(bindings['fb_suggest:i9_0']?.label).toBe('suggestions.submit');
    expect(bindings['fb_suggest:i10_0']?.label).toBe('suggestions.sendFailed');
    expect(bindings['fb_suggest:i10_0']?.hidden).toBe(false);
    // The fields are the screen's own widgets; their designed labels stay hidden.
    expect(bindings['fb_suggest:i3_0']?.hidden).toBe(true);
    expect(bindings['fb_suggest:i6_0']?.hidden).toBe(true);
  });

  test('the form hides the snackbar while nothing failed', () => {
    const bindings = suggestionBindings({
      t,
      frameId: 'fb_suggest',
      message: '',
      messageMaxLength: 120,
      contact: '',
      contactMaxLength: 254,
      status: null,
      actions,
    });
    expect(bindings['fb_suggest:i10_0']?.hidden).toBe(true);
  });

  test('the completion frame never redirects on its own', () => {
    const backToOffers = jest.fn();
    const bindings = suggestionBindings({
      t,
      frameId: 'fb_suggest_done',
      message: '',
      messageMaxLength: 120,
      contact: '',
      contactMaxLength: 254,
      status: null,
      actions: { backToOffers },
    });
    expect(bindings['fb_suggest_done:i2_0']?.label).toBe('suggestions.success');
    expect(bindings['fb_suggest_done:i3_0']?.label).toBe('suggestions.doneBody');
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
    cancel: jest.fn(),
    review: jest.fn(),
    backToOffers: jest.fn(),
  };

  function input(overrides: Partial<Parameters<typeof reportBindings>[0]> = {}) {
    return {
      t,
      frameId: 'fb_report' as const,
      offerDescription: 'Taco Tuesday · 30% off',
      offerBusiness: 'Taco Place',
      reason: null,
      message: '',
      messageMaxLength: 120,
      canReview: false,
      status: null,
      actions,
      ...overrides,
    };
  }

  test('the sheet offers the five designed reasons and requires a selection', () => {
    const bindings = reportBindings(input({ reason: 'reports.reason.location' }));
    REPORT_REASON_KEYS.forEach((key, index) => {
      expect(bindings[`fb_report:i${4 + index}_0`]?.label).toBe(key);
    });
    expect(bindings['fb_report:i4_0']?.checked).toBe(false);
    expect(bindings['fb_report:i5_0']?.checked).toBe(true);
    expect(bindings['fb_report:i12_1']?.label).toBe('reports.review');
    expect(bindings['fb_report:i12_1']?.disabled).toBe(true);

    bindings['fb_report:i4_0']?.onPress?.();
    expect(actions.selectReason).toHaveBeenCalledWith('reports.reason.gone');
  });

  test('the sheet shows the offer preview and hides the app bar it does not draw', () => {
    const bindings = reportBindings(input());
    expect(bindings['fb_report:i0_0']?.hidden).toBe(true);
    expect(bindings['fb_report:i2_0']?.label).toBe('reports.sheetTitle');
    expect(bindings['fb_report:i3_0']?.label).toBe('Taco Tuesday · 30% off');
    expect(bindings['fb_report:i3_0']?.supporting).toBe('Taco Place');
  });

  test('reviewing is available once a reason and a message exist', () => {
    const bindings = reportBindings(input({ canReview: true }));
    expect(bindings['fb_report:i12_1']?.disabled).toBe(false);
    bindings['fb_report:i12_1']?.onPress?.();
    expect(actions.review).toHaveBeenCalled();
  });

  test('the recorded frame states the demotion and waits for a return', () => {
    const backToOffers = jest.fn();
    const bindings = reportBindings(
      input({ frameId: 'fb_report_done', actions: { ...actions, backToOffers } })
    );
    expect(bindings['fb_report_done:i2_0']?.label).toBe('reports.doneTitle');
    expect(bindings['fb_report_done:i3_0']?.label).toBe('reports.doneBody');
    expect(bindings['fb_report_done:i4_0']?.label).toBe('reports.doneHint');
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
