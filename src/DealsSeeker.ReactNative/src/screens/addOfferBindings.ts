/**
 * APP.M3E.001 `ad_*` (A1–A11 · Add Offer) frame selection and bindings.
 *
 * The stepped flow keeps one step on screen at a time (ADD.OFFER.SEQUENCED.001)
 * and every designed part is bound here so the Android view can stay a thin
 * renderer. Chrome is not drawn by these frames: the native stack header and the
 * shared footer stay the app's own (they are out of this view's scope).
 */
import type { M3eFrameBinding } from '../m3e/frame.android';

export type AddOfferStep = 'photo' | 'place' | 'details';

export type AddOfferFrameId =
  | 'ad_step_photo'
  | 'ad_add_photo'
  | 'ad_step_place'
  | 'ad_step_details'
  | 'ad_add_validation'
  | 'ad_edit'
  | 'ad_created'
  /** Wide-screen presentation of the place step (APP.M3E.001 D3). */
  | 'adp_add_tablet';

export interface AddOfferFrameState {
  step: AddOfferStep;
  editing: boolean;
  created: boolean;
  /** The submit attempt explained what is missing (ADD.OFFER.LAYOUT.001-R13). */
  validationVisible: boolean;
  imageCount: number;
  /** Camera permission was denied: the gallery path stays open (ADD.OFFER.IMAGE.001-R2). */
  cameraDenied: boolean;
  loadFailed: boolean;
}

/** Which designed frame describes the current state. */
export function addOfferFrameId(state: AddOfferFrameState): AddOfferFrameId {
  if (state.created) {
    return 'ad_created';
  }
  // `ad_edit` is the recoverable load-failure form (ADD.OFFER.LAYOUT.001-R17);
  // the edit flow itself keeps the same three steps, prefilled.
  if (state.loadFailed) {
    return 'ad_edit';
  }
  if (state.validationVisible) {
    return 'ad_add_validation';
  }
  if (state.step === 'photo') {
    if (state.cameraDenied) {
      return 'ad_add_photo';
    }
    // Attached photos present inside the Photo step itself (preview/grid),
    // so the step never leaves for a separate picker frame.
    return 'ad_step_photo';
  }
  return state.step === 'place' ? 'ad_step_place' : 'ad_step_details';
}

export interface AddOfferImage {
  uri: string | null;
  label: string;
}

export interface AddOfferBindingsInput {
  t: (key: string) => string;
  frameId: AddOfferFrameId;
  step: AddOfferStep;
  stepIndex: number;
  stepCount: number;
  images: AddOfferImage[];
  selectedImageIndex: number;
  maxPhotos: number;
  cameraDenied: boolean;
  locationQuery: string;
  locationLabel: string | null;
  locationConfirmed: boolean;
  hasLocation: boolean;
  /** Per-field validation, attached where each item is edited (ADD.OFFER.UX.001-R2). */
  photoError: boolean;
  tagError: string | null;
  locationError: boolean;
  /** First item the rejected submission pointed at (ADD.OFFER.UX.001-R11). */
  focusTarget: 'photo' | 'title' | 'description' | 'tags' | 'location' | null;
  description: string;
  descriptionMaxLength: number;
  tagCount: number;
  /** Related tags offered for opt-in acceptance (ADD.OFFER.TAGS.SUGGESTIONS.001). */
  suggestions: string[];
  /** Tags the description produced; they are already selected. */
  detectedTags: string[];
  editing: boolean;
  loadFailed: boolean;
  missing: AddOfferMissingPart[];
  actions: {
    takePhoto: () => void;
    chooseFromGallery: () => void;
    cancel: () => void;
    next: () => void;
    back: () => void;
    moveLeft: () => void;
    moveRight: () => void;
    removeImage: () => void;
    selectImage: (index: number) => void;
    changeLocationQuery: (value: string) => void;
    useMyLocation: () => void;
    editLocation: () => void;
    publish: () => void;
    fixDetails: () => void;
    saveChanges: () => void;
    viewOffer: () => void;
    done: () => void;
    retryLoad: () => void;
    addTag: (tag: string) => void;
    removeTag: (tag: string) => void;
    openSettings: () => void;
  };
}

/** "Step 2 of 3 · Place" as the frame writes it, from the real step order. */
export function addOfferStepLabel(t: (key: string) => string, step: AddOfferStep, index: number, count: number) {
  // The label mirrors the designed step text: the segmented progress already
  // says these are the flow's steps (ADD.OFFER.SEQUENCED.001-R1).
  return `${index + 1} ${t('add.ofWord')} ${count} · ${t(`add.step.${step}`)}`;
}

/**
 * The designed snackbar item of each frame, when the design draws one. The view
 * draws the status notice in that band only while the designed item is not
 * standing (APP.M3E.001-R9).
 */
export const ADD_OFFER_SNACKBAR_SLOT: Partial<Record<AddOfferFrameId, string>> = {
  ad_add_photo: 'i5_0',
  ad_add_validation: 'i4_0',
};

export function addOfferBindings(input: AddOfferBindingsInput): Record<string, M3eFrameBinding> {
  const { t, frameId, images, selectedImageIndex, actions } = input;
  const bindings: Record<string, M3eFrameBinding> = {};
  const progress = (input.stepIndex + 1) / input.stepCount;

  // The designed top app bar is this view's own chrome: the modal has no native
  // header of its own, so the frame keeps its listed bar and its icon is the
  // view's explicit exit (ADD.OFFER.EXIT.001-R1, APP.M3E.001-R1/R9). Stepping
  // back between steps stays on the frames' own Back controls.
  bindings[`${frameId}:i1_0`] =
    frameId === 'ad_created'
      ? { label: t('common.done'), onPress: actions.done }
      : { label: t('add.cancel'), onPress: actions.cancel };

  switch (frameId) {
    case 'ad_step_photo': {
      bindings['ad_step_photo:i3_0'] = {
        label: addOfferStepLabel(t, input.step, input.stepIndex, input.stepCount),
      };
      // The empty image area names its state; a rejected photo requirement is
      // explained in that same area (ADD.OFFER.UX.001-R2/R9).
      bindings['ad_step_photo:i4_0'] = {
        label: input.photoError ? t('add.photoRequired') : t('add.noPhoto'),
        onPress: actions.takePhoto,
      };
      // With photos attached, entry continues through the gallery pill; the
      // camera entry stands only on the empty step. Neither competes with the
      // step's one primary action (Next): the empty state's entries are the
      // mint tonal camera and the outlined gallery.
      bindings['ad_step_photo:i5_0'] = {
        label: t('add.takePhoto'),
        onPress: actions.takePhoto,
        hidden: images.length > 0,
        variant: 'tonal',
      };
      bindings['ad_step_photo:i6_0'] = {
        label: images.length > 0 ? t('add.addMorePhotos') : t('add.upload'),
        onPress: actions.chooseFromGallery,
        hidden: images.length >= input.maxPhotos,
        variant: images.length > 0 ? 'tonal' : 'outlined',
      };
      bindings['ad_step_photo:i7_0'] = { label: t('add.cancel'), onPress: actions.cancel };
      bindings['ad_step_photo:i7_1'] = { label: t('add.step.next'), onPress: actions.next };
      return bindings;
    }

    case 'ad_add_photo': {
      // The camera area explains the denied permission; the gallery stays open.
      bindings['ad_add_photo:i2_0'] = { label: t('add.cameraDenied'), onPress: actions.chooseFromGallery };
      bindings['ad_add_photo:i3_0'] = { label: t('add.takePhoto'), onPress: actions.takePhoto };
      bindings['ad_add_photo:i4_0'] = { label: t('add.upload'), onPress: actions.chooseFromGallery };
      bindings['ad_add_photo:i5_0'] = {
        label: t('add.cameraDenied'),
        supporting: t('add.openSettings'),
        onPress: actions.openSettings,
      };
      return bindings;
    }

    case 'ad_step_place': {
      bindings['ad_step_place:i3_0'] = {
        label: addOfferStepLabel(t, input.step, input.stepIndex, input.stepCount),
      };
      bindings['ad_step_place:i4_0'] = {
        label: t('add.locationSearch'),
        inputValue: input.locationQuery,
        onInputChange: actions.changeLocationQuery,
        maxLength: 120,
        autoFocus: input.focusTarget === 'location',
        isError: input.locationError,
      };
      bindings['ad_step_place:i6_0'] = { label: t('add.useMyLocation'), onPress: actions.useMyLocation };
      // The presented draft location, or the message that stands in its
      // place while the requirement is still unmet (ADD.OFFER.UX.001-R2).
      // The view draws the address row (label + edit pencil) around it.
      bindings['ad_step_place:i7_0'] = {
        label: input.locationError
          ? t('add.validationLocation')
          : input.locationLabel ?? t('add.locationUnavailable'),
      };
      // One action row like the other steps: Back leading, Next trailing.
      bindings['ad_step_place:i8_0'] = { label: t('add.step.back'), onPress: actions.back };
      bindings['ad_step_place:i8_1'] = { label: t('add.step.next'), onPress: actions.next };
      return bindings;
    }

    case 'ad_step_details': {
      bindings['ad_step_details:i3_0'] = {
        label: addOfferStepLabel(t, input.step, input.stepIndex, input.stepCount),
      };
      // The title, description and tag entry fields are the screen's own widgets
      // drawn over their designed slots; the design only reserves them. Both
      // tag chip rows and the filled description example are likewise the
      // screen's own wrapping rows over hidden designed slots.
      for (const slot of [
        'i4_0', 'i5_0', 'i6_0', 'i7_0', 'i9_0',
        'i13_0', 'i13_1', 'i13_2',
        'i17_0', 'i17_1',
        'i18_0', 'i19_0',
        'i21_0', 'i22_0', 'i23_0',
      ]) {
        bindings[`ad_step_details:${slot}`] = { hidden: true };
      }
      // The tag section names itself (ADD.OFFER.LAYOUT.001-R16/R20).
      bindings['ad_step_details:i8_0'] = { label: t('add.tags') };
      // The suggested group stays opt-in: each chip adds its tag and nothing
      // else enters the selected list without that tap
      // (ADD.OFFER.TAGS.SUGGESTIONS.001-R1/R8).
      bindings['ad_step_details:i11_0'] = { label: t('add.tagsSuggestedTitle') };
      bindings['ad_step_details:i12_0'] = {
        label: input.suggestions.length > 0 ? t('add.tagsSuggestedHint') : t('add.tagsSuggestedEmpty'),
      };
      // The selected group names itself and carries its removal hint
      // (ADD.OFFER.DESCRIPTION.TAGS.001-R18).
      bindings['ad_step_details:i15_0'] = { label: t('add.tagsSelectedTitle') };
      bindings['ad_step_details:i16_0'] = { label: t('add.tagsSelectedHint') };
      // One action row: Back on the leading edge, the save action on the trailing
      // (ADD.OFFER.LAYOUT.001-R20).
      bindings['ad_step_details:i20_0'] = { label: t('add.step.back'), onPress: actions.back };
      bindings['ad_step_details:i20_1'] = {
        label: input.editing ? t('add.saveChanges') : t('add.create'),
        onPress: actions.publish,
      };
      return bindings;
    }

    case 'ad_add_validation': {
      bindings['ad_add_validation:i2_0'] = { label: t('add.checkDetails') };
      for (let slot = 0; slot < 5; slot += 1) {
        const part = input.missing[slot];
        bindings[`ad_add_validation:i3_${slot}`] = part
          ? { label: part.label, supporting: part.message }
          : { hidden: true };
      }
      bindings['ad_add_validation:i5_0'] = { label: t('add.fixDetails'), onPress: actions.fixDetails };
      bindings['ad_add_validation:i4_0'] = { label: t('add.nothingSent') };
      return bindings;
    }

    case 'ad_edit': {
      bindings['ad_edit:i2_0'] = { value: Math.round(progress * 100), hidden: !input.loadFailed };
      bindings['ad_edit:i5_0'] = { hidden: true };
      bindings['ad_edit:i6_0'] = {
        label: input.loadFailed
          ? t('add.loadFailed')
          : input.description.trim() || t('add.descriptionPlaceholder'),
      };
      bindings['ad_edit:i7_0'] = {
        label: `${input.description.length}/${input.descriptionMaxLength}`,
        hidden: input.loadFailed,
      };
      bindings['ad_edit:i10_0'] = { label: t('add.cancel'), onPress: actions.cancel };
      bindings['ad_edit:i10_1'] = {
        label: input.loadFailed ? t('add.retry') : t('add.saveChanges'),
        onPress: input.loadFailed ? actions.retryLoad : actions.saveChanges,
      };
      return bindings;
    }

    case 'ad_created': {
      // The completion text stands inside the colored container on screen (APP.M3E.001-R15).
      bindings['ad_created:i2_0'] = { hidden: true };
      bindings['ad_created:i3_0'] = { hidden: true };
      bindings['ad_created:i4_0'] = { label: t('add.viewOffer'), onPress: actions.viewOffer };
      bindings['ad_created:i4_1'] = { label: t('common.done'), onPress: actions.done };
      return bindings;
    }

    default:
      break;
  }

  // APP.M3E.001 D3: the wide place step keeps the same bound actions.
  if (frameId === 'adp_add_tablet') {
    bindings['adp_add_tablet:i0_0'] = { hidden: true };
    bindings['adp_add_tablet:i2_0'] = { value: Math.round(progress * 100) };
    bindings['adp_add_tablet:i3_0'] = {
      label: `2 ${t('add.ofWord')} 3 · ${t('add.step.place')}`,
    };
    bindings['adp_add_tablet:i4_0'] = {
      label: t('add.locationSearch'),
      inputValue: input.locationQuery,
      onInputChange: actions.changeLocationQuery,
      maxLength: 120,
      autoFocus: input.focusTarget === 'location',
      isError: input.locationError,
    };
    bindings['adp_add_tablet:i6_0'] = {
      label: input.locationError
        ? t('add.validationLocation')
        : input.locationLabel ?? t('add.locationUnavailable'),
    };
    bindings['adp_add_tablet:i7_0'] = { label: t('add.useMyLocation'), onPress: actions.useMyLocation };
    bindings['adp_add_tablet:i8_0'] = { label: t('add.step.back'), onPress: actions.back };
    bindings['adp_add_tablet:i8_1'] = { label: t('add.step.next'), onPress: actions.next };
  }

  return bindings;
}

/** Missing parts shown by `ad_add_validation`, each with its own message and step. */
export interface AddOfferMissingPart {
  /** The item's field, so "Fix details" lands on its step (ADD.OFFER.UX.001-R11). */
  key: 'photo' | 'title' | 'description' | 'tag' | 'location';
  /** The designed row label (`Add a photo`, ...). */
  label: string;
  /** The same message the item's own field carries (ADD.OFFER.UX.001-R2). */
  message: string;
}

export function addOfferMissingParts(
  t: (key: string) => string,
  input: { hasImage: boolean; hasTitle?: boolean; hasDescription: boolean; hasTag: boolean; hasLocation: boolean }
): AddOfferMissingPart[] {
  const missing: AddOfferMissingPart[] = [];
  if (!input.hasImage) {
    missing.push({ key: 'photo', label: t('add.missing.photo'), message: t('add.photoRequired') });
  }
  if (input.hasTitle === false) {
    missing.push({ key: 'title', label: t('add.missing.title'), message: t('add.validationTitle') });
  }
  if (!input.hasDescription) {
    missing.push({
      key: 'description',
      label: t('add.missing.description'),
      message: t('add.validationDescription'),
    });
  }
  if (!input.hasTag) {
    missing.push({ key: 'tag', label: t('add.missing.tag'), message: t('add.validationTags') });
  }
  if (!input.hasLocation) {
    missing.push({
      key: 'location',
      label: t('add.missing.location'),
      message: t('add.validationLocation'),
    });
  }
  return missing;
}
