import {
  addOfferBindings,
  addOfferFrameId,
  addOfferMissingParts,
  addOfferStepLabel,
  type AddOfferBindingsInput,
  type AddOfferFrameState,
} from '../../../src/DealsSeeker.ReactNative/src/screens/addOfferBindings';

const t = (key: string) => key;

const baseState: AddOfferFrameState = {
  step: 'photo',
  editing: false,
  created: false,
  validationVisible: false,
  imageCount: 0,
  cameraDenied: false,
  loadFailed: false,
};

function baseInput(overrides: Partial<AddOfferBindingsInput> = {}): AddOfferBindingsInput {
  const actions = {
    takePhoto: jest.fn(),
    chooseFromGallery: jest.fn(),
    cancel: jest.fn(),
    next: jest.fn(),
    back: jest.fn(),
    moveLeft: jest.fn(),
    moveRight: jest.fn(),
    removeImage: jest.fn(),
    selectImage: jest.fn(),
    changeLocationQuery: jest.fn(),
    useMyLocation: jest.fn(),
    editLocation: jest.fn(),
    publish: jest.fn(),
    fixDetails: jest.fn(),
    saveChanges: jest.fn(),
    viewOffer: jest.fn(),
    done: jest.fn(),
    retryLoad: jest.fn(),
    addTag: jest.fn(),
    removeTag: jest.fn(),
    openSettings: jest.fn(),
  };
  return {
    t,
    frameId: 'ad_step_photo',
    step: 'photo',
    stepIndex: 0,
    stepCount: 3,
    images: [],
    selectedImageIndex: 0,
    maxPhotos: 4,
    cameraDenied: false,
    locationQuery: '',
    locationLabel: null,
    locationConfirmed: false,
    hasLocation: false,
    description: '',
    descriptionMaxLength: 500,
    tagCount: 0,
    suggestions: [],
    detectedTags: [],
    editing: false,
    loadFailed: false,
    missing: [],
    actions,
    ...overrides,
  };
}

describe('addOfferFrameId', () => {
  test('a completed submission shows the created frame', () => {
    expect(addOfferFrameId({ ...baseState, created: true })).toBe('ad_created');
  });

  test('a failed draft load shows the edit frame with its recovery actions', () => {
    expect(addOfferFrameId({ ...baseState, loadFailed: true })).toBe('ad_edit');
  });

  test('missing content shows the validation frame', () => {
    expect(addOfferFrameId({ ...baseState, validationVisible: true })).toBe('ad_add_validation');
  });

  test('the photo step distinguishes empty, denied and picked states', () => {
    expect(addOfferFrameId(baseState)).toBe('ad_step_photo');
    expect(addOfferFrameId({ ...baseState, cameraDenied: true })).toBe('ad_add_photo');
    expect(addOfferFrameId({ ...baseState, imageCount: 2 })).toBe('ad_step_photo');
  });

  test('the remaining steps keep their designed frames in edit mode too', () => {
    expect(addOfferFrameId({ ...baseState, step: 'place', editing: true })).toBe('ad_step_place');
    expect(addOfferFrameId({ ...baseState, step: 'details', editing: true })).toBe('ad_step_details');
  });
});

describe('addOfferBindings', () => {
  test('the photo step binds the real actions and keeps the designed bar as the exit', () => {
    const bindings = addOfferBindings(baseInput());
    expect(bindings['ad_step_photo:i1_0']?.label).toBe('add.cancel');
    expect(bindings['ad_step_photo:i5_0']?.label).toBe('add.takePhoto');
    expect(bindings['ad_step_photo:i6_0']?.label).toBe('add.upload');
    expect(bindings['ad_step_photo:i7_0']?.label).toBe('add.cancel');
    expect(bindings['ad_step_photo:i7_1']?.label).toBe('add.step.next');
    expect(bindings['ad_step_photo:i3_0']?.label).toBe('1 add.ofWord 3 · add.step.photo');
  });

  test('the designed bar leaves the view, or finishes the flow', () => {
    const input = baseInput();
    const photo = addOfferBindings({ ...input, frameId: 'ad_step_photo' });
    photo['ad_step_photo:i1_0']?.onPress?.();
    expect(input.actions.cancel).toHaveBeenCalledTimes(1);

    const created = addOfferBindings({ ...input, frameId: 'ad_created' });
    expect(created['ad_created:i1_0']?.label).toBe('common.done');
    created['ad_created:i1_0']?.onPress?.();
    expect(input.actions.done).toHaveBeenCalledTimes(1);
  });

  test('the denied-camera frame keeps the gallery path and explains recovery', () => {
    const input = baseInput({ frameId: 'ad_add_photo', cameraDenied: true });
    const bindings = addOfferBindings(input);
    expect(bindings['ad_add_photo:i3_0']?.label).toBe('add.takePhoto');
    expect(bindings['ad_add_photo:i4_0']?.label).toBe('add.upload');
    expect(bindings['ad_add_photo:i5_0']?.label).toBe('add.cameraDenied');
    // The designed snackbar carries one action that opens the system settings.
    expect(bindings['ad_add_photo:i5_0']?.supporting).toBe('add.openSettings');
    bindings['ad_add_photo:i5_0']?.onPress?.();
    expect(input.actions.openSettings).toHaveBeenCalled();
  });

  test('the photo step with photos attached keeps entry through the add-more pill', () => {
    const input = baseInput({
      frameId: 'ad_step_photo',
      images: [
        { uri: 'a', label: 'Photo 1' },
        { uri: 'b', label: 'Photo 2' },
      ],
      selectedImageIndex: 0,
      maxPhotos: 4,
    });
    const bindings = addOfferBindings(input);
    expect(bindings['ad_step_photo:i5_0']?.hidden).toBe(true);
    expect(bindings['ad_step_photo:i6_0']?.label).toBe('add.addMorePhotos');
    expect(bindings['ad_step_photo:i6_0']?.hidden).toBeFalsy();

    const atCap = addOfferBindings(
      baseInput({
        frameId: 'ad_step_photo',
        images: [
          { uri: 'a', label: 'Photo 1' },
          { uri: 'b', label: 'Photo 2' },
          { uri: 'c', label: 'Photo 3' },
          { uri: 'd', label: 'Photo 4' },
        ],
        maxPhotos: 4,
      })
    );
    expect(atCap['ad_step_photo:i6_0']?.hidden).toBe(true);
  });

  test('the place step binds the search, use-my-location and the presented label', () => {
    const input = baseInput({
      frameId: 'ad_step_place',
      step: 'place',
      stepIndex: 1,
      locationQuery: 'Cór',
      locationLabel: 'Córdoba',
      hasLocation: true,
      locationConfirmed: true,
    });
    const bindings = addOfferBindings(input);
    expect(bindings['ad_step_place:i4_0']?.inputValue).toBe('Cór');
    expect(bindings['ad_step_place:i6_0']?.label).toBe('add.useMyLocation');
    bindings['ad_step_place:i6_0']?.onPress?.();
    expect(input.actions.useMyLocation).toHaveBeenCalledTimes(1);
    expect(bindings['ad_step_place:i7_0']?.label).toBe('Córdoba');
    expect(bindings['ad_step_place:i8_1']?.disabled).toBeFalsy();
    expect(bindings['ad_step_place:i8_0']?.disabled).toBeFalsy();
  });

  test('the place step presents the location without a confirmation state', () => {
    const bindings = addOfferBindings(baseInput({ frameId: 'ad_step_place', step: 'place', stepIndex: 1 }));
    expect(bindings['ad_step_place:i6_0']?.label).toBe('add.useMyLocation');
    expect(bindings['ad_step_place:i6_0']?.disabled).toBeFalsy();
    expect(bindings['ad_step_place:i7_0']?.label).toBe('add.locationUnavailable');
  });

  test('the details step publishes in create mode and saves in edit mode', () => {
    const created = addOfferBindings(baseInput({ frameId: 'ad_step_details', step: 'details', stepIndex: 2 }));
    expect(created['ad_step_details:i20_1']?.label).toBe('add.create');
    const edited = addOfferBindings(
      baseInput({ frameId: 'ad_step_details', step: 'details', stepIndex: 2, editing: true })
    );
    expect(edited['ad_step_details:i20_1']?.label).toBe('add.saveChanges');
  });

  test('the details step groups suggested and selected tags in their panels', () => {
    const without = addOfferBindings(baseInput({ frameId: 'ad_step_details', step: 'details', stepIndex: 2 }));
    // No suggestions yet: the panel explains itself instead of showing chips.
    // The designed suggestion chips stay hidden; the screen draws its own
    // wrapping row over them (ADD.OFFER.DESCRIPTION.TAGS.001-R19).
    expect(without['ad_step_details:i12_0']?.label).toBe('add.tagsSuggestedEmpty');
    expect(without['ad_step_details:i13_0']?.hidden).toBe(true);
    expect(without['ad_step_details:i15_0']?.label).toBe('add.tagsSelectedTitle');
    expect(without['ad_step_details:i16_0']?.label).toBe('add.tagsSelectedHint');
    expect(without['ad_step_details:i8_0']?.label).toBe('add.tags');
    expect(without['ad_step_details:i20_0']?.label).toBe('add.step.back');

    const input = baseInput({
      frameId: 'ad_step_details',
      step: 'details',
      stepIndex: 2,
      tagCount: 1,
      detectedTags: ['tacos'],
      suggestions: ['taco'],
    });
    const withTags = addOfferBindings(input);
    expect(withTags['ad_step_details:i12_0']?.label).toBe('add.tagsSuggestedHint');
    expect(withTags['ad_step_details:i11_0']?.label).toBe('add.tagsSuggestedTitle');
  });

  test('the validation frame lists the missing parts in the design order', () => {
    const bindings = addOfferBindings(
      baseInput({
        frameId: 'ad_add_validation',
        missing: [
          { key: 'photo', label: 'add.missing.photo', message: 'add.photoRequired' },
          { key: 'tag', label: 'add.missing.tag', message: 'add.validationTags' },
        ],
      })
    );
    expect(bindings['ad_add_validation:i3_0']?.label).toBe('add.missing.photo');
    expect(bindings['ad_add_validation:i3_0']?.supporting).toBe('add.photoRequired');
    expect(bindings['ad_add_validation:i3_1']?.label).toBe('add.missing.tag');
    expect(bindings['ad_add_validation:i3_1']?.supporting).toBe('add.validationTags');
    expect(bindings['ad_add_validation:i3_2']?.hidden).toBe(true);
    expect(bindings['ad_add_validation:i3_3']?.hidden).toBe(true);
    expect(bindings['ad_add_validation:i4_0']?.label).toBe('add.nothingSent');
    expect(bindings['ad_add_validation:i5_0']?.label).toBe('add.fixDetails');
  });

  test('a failed draft load offers retry instead of saving', () => {
    const input = baseInput({ frameId: 'ad_edit', editing: true, loadFailed: true });
    const bindings = addOfferBindings(input);
    expect(bindings['ad_edit:i6_0']?.label).toBe('add.loadFailed');
    expect(bindings['ad_edit:i10_1']?.label).toBe('add.retry');
    bindings['ad_edit:i10_1']?.onPress?.();
    expect(input.actions.retryLoad).toHaveBeenCalled();
  });

  test('the created frame names the offer and waits for an explicit completion', () => {
    const input = baseInput({
      frameId: 'ad_created',
      created: false,
      description: 'Taco Tuesday · 30% off',
    });
    const bindings = addOfferBindings(input);
    // The completion text stands inside the colored container on screen (APP.M3E.001-R15).
    expect(bindings['ad_created:i2_0']?.hidden).toBe(true);
    expect(bindings['ad_created:i3_0']?.hidden).toBe(true);
    expect(bindings['ad_created:i4_0']?.label).toBe('add.viewOffer');
    expect(bindings['ad_created:i4_1']?.label).toBe('common.done');
  });
});

describe('addOfferMissingParts', () => {
  test('reports every missing part in the design order, each with its own message', () => {
    expect(
      addOfferMissingParts(t, {
        hasImage: false,
        hasDescription: false,
        hasTag: false,
        hasLocation: false,
      })
    ).toEqual([
      { key: 'photo', label: 'add.missing.photo', message: 'add.photoRequired' },
      { key: 'description', label: 'add.missing.description', message: 'add.validationDescription' },
      { key: 'tag', label: 'add.missing.tag', message: 'add.validationTags' },
      { key: 'location', label: 'add.missing.location', message: 'add.validationLocation' },
    ]);
  });

  test('reports nothing when the offer is complete', () => {
    expect(
      addOfferMissingParts(t, {
        hasImage: true,
        hasDescription: true,
        hasTag: true,
        hasLocation: true,
      })
    ).toEqual([]);
  });
});

describe('addOfferStepLabel', () => {
  test('follows the design wording with the real step order', () => {
    expect(addOfferStepLabel(t, 'place', 1, 3)).toBe('2 add.ofWord 3 · add.step.place');
  });
});
