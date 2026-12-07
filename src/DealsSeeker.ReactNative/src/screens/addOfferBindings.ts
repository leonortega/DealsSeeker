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
  | 'ad_photo_picker'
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
    return state.imageCount > 0 ? 'ad_photo_picker' : 'ad_step_photo';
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
  focusTarget: 'photo' | 'description' | 'tags' | 'location' | null;
  description: string;
  descriptionMaxLength: number;
  tagCount: number;
  suggestions: string[];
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
    setPinAtCenter: () => void;
    confirmLocation: () => void;
    editLocation: () => void;
    publish: () => void;
    fixDetails: () => void;
    saveChanges: () => void;
    viewOffer: () => void;
    done: () => void;
    retryLoad: () => void;
    addTag: (tag: string) => void;
    openSettings: () => void;
  };
}

/** "Step 2 of 3 · Place" as the frame writes it, from the real step order. */
export function addOfferStepLabel(t: (key: string) => string, step: AddOfferStep, index: number, count: number) {
  return `${t('add.stepWord')} ${index + 1} ${t('add.ofWord')} ${count} · ${t(`add.step.${step}`)}`;
}

/**
 * The designed snackbar item of each frame, when the design draws one. The view
 * draws the status notice in that band only while the designed item is not
 * standing (APP.M3E.001-R9).
 */
export const ADD_OFFER_SNACKBAR_SLOT: Partial<Record<AddOfferFrameId, string>> = {
  ad_add_photo: 'i5_0',
  ad_photo_picker: 'i7_0',
  ad_step_place: 'i10_0',
  ad_add_validation: 'i4_0',
};

export function addOfferBindings(input: AddOfferBindingsInput): Record<string, M3eFrameBinding> {
  const { t, frameId, images, selectedImageIndex, actions } = input;
  const bindings: Record<string, M3eFrameBinding> = {};
  const progress = (input.stepIndex + 1) / input.stepCount;

  // The designed top app bar is this view's own chrome: the modal has no native
  // header of its own, so the frame keeps its listed bar and its icon is the
  // view's explicit exit (ADD.OFFER.EXIT.001-R1, APP.M3E.001-R1/R9).
  bindings[`${frameId}:i1_0`] =
    frameId === 'ad_created'
      ? { label: t('common.done'), onPress: actions.done }
      : frameId === 'ad_add_photo' || frameId === 'ad_photo_picker'
        ? { label: t('add.step.back'), onPress: actions.back }
        : { label: t('add.cancel'), onPress: actions.cancel };

  switch (frameId) {
    case 'ad_step_photo': {
      bindings['ad_step_photo:i2_0'] = { value: Math.round(progress * 100) };
      bindings['ad_step_photo:i3_0'] = {
        label: addOfferStepLabel(t, input.step, input.stepIndex, input.stepCount),
      };
      // The empty image area names its state; a rejected photo requirement is
      // explained in that same area (ADD.OFFER.UX.001-R2/R9).
      bindings['ad_step_photo:i4_0'] = {
        label: input.photoError ? t('add.photoRequired') : t('add.noPhoto'),
        onPress: actions.takePhoto,
      };
      bindings['ad_step_photo:i5_0'] = { label: t('add.takePhoto'), onPress: actions.takePhoto };
      bindings['ad_step_photo:i6_0'] = { label: t('add.upload'), onPress: actions.chooseFromGallery };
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

    case 'ad_photo_picker': {
      const first = images[0];
      const second = images[1];
      bindings['ad_photo_picker:i2_0'] = { label: first?.label, imageUri: first?.uri, hidden: !first };
      bindings['ad_photo_picker:i3_0'] = { label: second?.label, imageUri: second?.uri, hidden: !second };
      for (let index = 0; index < 4; index += 1) {
        bindings[`ad_photo_picker:i4_${index}`] = {
          label: String(index + 1),
          checked: index === selectedImageIndex,
          disabled: index >= images.length,
          onPress: () => actions.selectImage(index),
        };
      }
      bindings['ad_photo_picker:i5_0'] = {
        label: t('add.moveLeft'),
        disabled: selectedImageIndex <= 0,
        onPress: actions.moveLeft,
      };
      bindings['ad_photo_picker:i5_1'] = {
        label: t('add.moveRight'),
        disabled: selectedImageIndex >= images.length - 1,
        onPress: actions.moveRight,
      };
      bindings['ad_photo_picker:i6_0'] = { label: t('add.removePhoto'), onPress: actions.removeImage };
      bindings['ad_photo_picker:i8_0'] = { label: t('add.step.next'), onPress: actions.next };
      // The limit message stands only while a notice is up or the cap is reached
      // (ADD.OFFER.IMAGE.SIZE.001-R2).
      bindings['ad_photo_picker:i7_0'] = {
        label: t('add.maxPhotos'),
        hidden: images.length < input.maxPhotos,
      };
      return bindings;
    }

    case 'ad_step_place': {
      bindings['ad_step_place:i2_0'] = { value: Math.round(progress * 100) };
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
      // The confirmation state of the location, or the message that stands in its
      // place while the requirement is still unmet (ADD.OFFER.UX.001-R2).
      bindings['ad_step_place:i6_0'] = {
        label: input.locationError
          ? t('add.validationLocation')
          : input.locationLabel ?? t('add.locationUnavailable'),
      };
      bindings['ad_step_place:i7_0'] = { label: t('add.setPinAtCenter'), onPress: actions.setPinAtCenter };
      bindings['ad_step_place:i8_0'] = {
        label: t('add.confirmLocation'),
        disabled: !input.hasLocation || input.locationConfirmed,
        onPress: actions.confirmLocation,
      };
      bindings['ad_step_place:i8_1'] = {
        label: t('add.editLocation'),
        disabled: !input.locationConfirmed,
        onPress: actions.editLocation,
      };
      bindings['ad_step_place:i9_0'] = { label: t('add.step.back'), onPress: actions.back };
      bindings['ad_step_place:i9_1'] = { label: t('add.step.next'), onPress: actions.next };
      bindings['ad_step_place:i10_0'] = {
        label: t('add.locationConfirmed'),
        hidden: !input.locationConfirmed,
      };
      return bindings;
    }

    case 'ad_step_details': {
      bindings['ad_step_details:i2_0'] = { value: Math.round(progress * 100) };
      bindings['ad_step_details:i3_0'] = {
        label: addOfferStepLabel(t, input.step, input.stepIndex, input.stepCount),
      };
      // The description field and its counter are the screen's own widgets.
      bindings['ad_step_details:i5_0'] = { hidden: true };
      bindings['ad_step_details:i7_0'] = { label: t('add.tagsHint'), hidden: input.tagCount === 0 };
      bindings['ad_step_details:i12_0'] = { label: t('add.step.back'), onPress: actions.back };
      bindings['ad_step_details:i12_1'] = {
        label: input.editing ? t('add.saveChanges') : t('add.publish'),
        onPress: actions.publish,
      };
      // Suggested tags keep their designed row; tapping one adds it.
      bindings['ad_step_details:i8_0'] = {
        label: t('add.suggestionsTitle'),
        hidden: input.suggestions.length === 0,
      };
      for (let slot = 0; slot < 3; slot += 1) {
        const suggestion = input.suggestions[slot];
        bindings[`ad_step_details:i9_${slot}`] = suggestion
          ? { label: suggestion, onPress: () => actions.addTag(suggestion) }
          : { hidden: true };
      }
      return bindings;
    }

    case 'ad_add_validation': {
      bindings['ad_add_validation:i2_0'] = { label: t('add.checkDetails') };
      for (let slot = 0; slot < 4; slot += 1) {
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
      bindings['ad_created:i2_0'] = { label: t('add.created') };
      bindings['ad_created:i3_0'] = { label: input.description.trim() };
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
      label: addOfferStepLabel(t, input.step, input.stepIndex, input.stepCount),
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
    bindings['adp_add_tablet:i7_0'] = {
      label: t('add.confirmLocation'),
      disabled: !input.hasLocation || input.locationConfirmed,
      onPress: actions.confirmLocation,
    };
    bindings['adp_add_tablet:i7_1'] = {
      label: t('add.editLocation'),
      disabled: !input.locationConfirmed,
      onPress: actions.editLocation,
    };
    bindings['adp_add_tablet:i8_0'] = { label: t('add.step.back'), onPress: actions.back };
    bindings['adp_add_tablet:i8_1'] = { label: t('add.step.next'), onPress: actions.next };
  }

  return bindings;
}

/** Missing parts shown by `ad_add_validation`, each with its own message and step. */
export interface AddOfferMissingPart {
  /** The item's field, so "Fix details" lands on its step (ADD.OFFER.UX.001-R11). */
  key: 'photo' | 'description' | 'tag' | 'location';
  /** The designed row label (`Add a photo`, ...). */
  label: string;
  /** The same message the item's own field carries (ADD.OFFER.UX.001-R2). */
  message: string;
}

export function addOfferMissingParts(
  t: (key: string) => string,
  input: { hasImage: boolean; hasDescription: boolean; hasTag: boolean; hasLocation: boolean }
): AddOfferMissingPart[] {
  const missing: AddOfferMissingPart[] = [];
  if (!input.hasImage) {
    missing.push({ key: 'photo', label: t('add.missing.photo'), message: t('add.photoRequired') });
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
