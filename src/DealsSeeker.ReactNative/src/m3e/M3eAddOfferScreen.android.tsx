/**
 * APP.M3E.001 `ad_*` (A1–A11 · Add Offer) for Android.
 *
 * The designed frames draw the stepped flow; the frame/data mapping lives in
 * `addOfferBindings` (testable without Compose or a device). This view owns the
 * pieces the design leaves to the implementation: the real Google Maps preview
 * of the place step, the address suggestions of the three-character search
 * (ADD.OFFER.LOCATION.001-R3), the description/tag inputs and the status notice.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { OfferLocationDto, GeoPoint } from '../api/types';
import type { Palette } from '../utils/theme';
import { NativeMapPreview } from '../components/NativeMapPreview';
import { ADD_OFFER_SNACKBAR_SLOT, type AddOfferFrameId } from '../screens/addOfferBindings';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import { FlowRow, RNHostView, Shape } from '@expo/ui/jetpack-compose';
import { PhotoGrid, PhotoPreview, type PhotoGridImage } from '../components/PhotoGrid';
import {
  align,
  clickable,
  offset as offsetModifier,
  padding as paddingModifier,
  semantics,
} from '@expo/ui/jetpack-compose/modifiers';
import {
  Box,
  Column,
  Icon,
  Image,
  M3eButton,
  M3eTag,
  M3eDialog,
  M3eIconButton,
  M3eListItem,
  M3eSnackbar,
  M3eText,
  M3eTextField,
  M3eTheme,
  Row,
  Surface,
  fillMaxSize,
  m3eAndroidIconSource,
  m3eShape,
  M3E_SHAPE,
  size,
  weight,
} from './kit.android';
import { artUriForMode, referenceColorsForMode, referenceFieldColorsForMode, referenceFieldShape, referenceLeadingChipForMode, stateLocationSearchDarkUri, stateLocationSearchUri, topChipColorsForMode, type ReferenceMode } from './referenceDesign';
import { StateHeroImage, StateSkeletonRows, completionTextExtras } from './stateHero';

/** The design canvas of every `ad_*` frame: full height, no designed footer drawn. */
const CANVAS_HEIGHT = 892;
/** The Details frame is taller (its panels hold wrapped chip rows) and scrolls. */
const DETAILS_CANVAS_HEIGHT = 1028;
/** The designed phone canvas and the wide place canvas, for canvas-relative parts. */
const PHONE_CANVAS_WIDTH = 412;
const TABLET_CANVAS_WIDTH = 1280;
/** The map slot of the place step and the edit form. */
const PLACE_MAP = { x: 16, y: 240, width: 380, height: 230 };
const EDIT_MAP = { x: 16, y: 492, width: 380, height: 170 };
/** The title field, description, both tag chip rows, tag entry field, and notice of the details step. */
const DETAILS_TITLE = { x: 16, y: 176, width: 380, height: 88 };
const DETAILS_DESCRIPTION = { x: 16, y: 268, width: 380, height: 124 };
const DETAILS_SUGGESTED_ROW = { x: 16, y: 568, width: 380, height: 104 };
const DETAILS_TAG_ROW = { x: 16, y: 730, width: 380, height: 160 };
const DETAILS_TAG_FIELD = { x: 16, y: 430, width: 380, height: 88 };
const DETAILS_BANNER = { x: 16, y: 906, width: 380, height: 48 };
/** Address suggestions take the map slot while the search is open (APP.M3E.001-R9). */
const PLACE_RESULTS = { x: 16, y: 240, width: 380, height: 230 };

/** The design's transient status band, below the step's own content. */
const STATUS_BAND = { x: 34, y: 732, width: 344, height: 48 };
/** Stacked-photo illustration of the empty photo area (APP.M3E.001-R11), per appearance. */
const photoPlaceholderSource = require('./icons/photo_placeholder.xml');
const photoPlaceholderDarkSource = require('./icons/photo_placeholder_dark.xml');

/** What the three-character address search is showing (ADD.OFFER.LOCATION.001-R3). */
export type AddOfferSearchState = 'idle' | 'searching' | 'results' | 'empty' | 'failed';

export interface AddOfferLocationResult {
  label: string;
  position: GeoPoint;
}

export interface M3eAddOfferScreenProps {
  palette: Palette;
  t: (key: string) => string;
  frameId: AddOfferFrameId;
  bindings: Record<string, M3eFrameBinding>;
  /** The first photo, shown by the edit frame's image slot. */
  photoUri: string | null;
  /** Draft photos presented inside the Photo step (preview/grid). */
  photoImages: PhotoGridImage[];
  selectedImageIndex: number;
  maxPhotos: number;
  onSelectImage: (index: number) => void;
  onRemoveImageAt: (index: number) => void;
  onReorderImages: (from: number, to: number) => void;
  location: OfferLocationDto | null;
  mapCenter: GeoPoint | null;
  searchState: AddOfferSearchState;
  locationResults: AddOfferLocationResult[];
  title: string;
  titleError?: boolean;
  onTitleChange: (value: string) => void;
  onEditLocation: () => void;
  description: string;
  descriptionMaxLength: number;
  descriptionError?: boolean;
  tagError?: string | null;
  focusTarget: 'photo' | 'title' | 'description' | 'tags' | 'location' | null;
  tags: string[];
  /** Transient status notice drawn in the frame's snackbar band. */
  status: string | null;
  statusIsError: boolean;
  statusActionLabel?: string;
  onStatusAction?: () => void;
  dialog: 'resume' | 'discard' | null;
  onMapTap: (point: GeoPoint) => void;
  onMapDragEnd: (point: GeoPoint) => void;
  onSelectLocation: (result: AddOfferLocationResult) => void;
  onRetrySearch: () => void;
  onDescriptionChange: (value: string) => void;
  onDescriptionBlur: () => void;
  onCommitTag: (value: string) => void;
  /** Accepts a suggested tag chip into the selected list. */
  onAddSuggestion?: (tag: string) => void;
  /** Suggested tags offered inside the mint panel, as opt-in chips. */
  suggestions?: string[];
  onRemoveTag: (tag: string) => void;
  onTakePhoto: () => void;
  onChooseFromGallery: () => void;
  onOpenHelp: () => void;
  onDialogConfirm: () => void;
  onDialogDismiss: () => void;
}

export function M3eAddOfferScreen(props: M3eAddOfferScreenProps) {
  const { palette, t, frameId, dialog, onDialogConfirm, onDialogDismiss, onOpenHelp } = props;
  const viewport = useWindowDimensions();
  const [tagDraft, setTagDraft] = useState('');
  const plan = planFrame(props, tagDraft, setTagDraft);
  // On an expanded viewport the steps without a designed wide frame keep their
  // 412dp form column instead of stretching (ADD.OFFER.TABLET.LAYOUT.001-R6).
  const frameWidth = viewport.width >= 840 && frameId !== 'adp_add_tablet' ? 412 : undefined;
  // The help action sits at the right end of the frame's own bar (APP.M3E.001-R9),
  // so its canvas x follows the designed canvas width. Its center aligns with
  // the back chip's rendered center on the bar line (chip center canvas y48).
  const canvasWidth = frameId === 'adp_add_tablet' ? TABLET_CANVAS_WIDTH : PHONE_CANVAS_WIDTH;
  plan.extras.push({
    id: 'ad:help',
    x: canvasWidth - 60,
    y: 24,
    width: 48,
    height: 48,
    render: () => (
      // The help control wears the pale-blue filled circular chip (APP.M3E.001-R11).
      <Surface color={topChipColorsForMode(palette.mode).help.container} contentColor={topChipColorsForMode(palette.mode).help.content} shape={Shape.Circle({ radius: 1 })} modifiers={[size(48, 48)]}>
        <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
          <M3eIconButton icon="help" label={t('help.heading')} onClick={onOpenHelp} variant="standard" testID="m3e-add-help" />
        </Box>
      </Surface>
    ),
  });

  return (
    <View style={styles.host} testID={`m3e-${frameId}`}>
      <M3eFrame
        bindings={plan.bindings}
        contentHeight={frameId === 'ad_step_details' ? DETAILS_CANVAS_HEIGHT : CANVAS_HEIGHT}
        extras={plan.extras}
        footer="native"
        frameId={frameId}
        palette={palette}
        scroll={frameId === 'ad_step_details'}
        width={frameWidth}
      />
      {dialog ? (
        <View style={StyleSheet.absoluteFill}>
          <Pressable
            accessibilityLabel={t(dialog === 'resume' ? 'common.resume' : 'add.keepEditing')}
            accessibilityRole="button"
            onPress={onDialogDismiss}
            style={[StyleSheet.absoluteFill, { backgroundColor: palette.overlay }]}
            testID={`m3e-add-${dialog}-scrim`}
          />
          <View pointerEvents="box-none" style={styles.dialogWrap}>
            <M3eTheme palette={palette}>
              <M3eDialog
                confirmLabel={dialog === 'resume' ? t('common.resume') : t('add.discardConfirm')}
                confirmTestID={`m3e-add-${dialog}:confirm`}
                dismissLabel={dialog === 'resume' ? t('add.discardConfirm') : t('add.keepEditing')}
                dismissTestID={`m3e-add-${dialog}:dismiss`}
                onConfirm={onDialogConfirm}
                onDismiss={onDialogDismiss}
                supporting={dialog === 'resume' ? t('add.draftRestored') : t('add.discardBody')}
                title={dialog === 'resume' ? t('add.draftResumeTitle') : t('add.discardTitle')}
              />
            </M3eTheme>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Adds the pieces the frame cannot draw: map, address list, inputs and status. */
function planFrame(
  input: M3eAddOfferScreenProps,
  tagDraft: string,
  setTagDraft: (value: string) => void
): { bindings: Record<string, M3eFrameBinding>; extras: M3eFrameExtra[] } {
  const { frameId, t, palette } = input;
  const bindings: Record<string, M3eFrameBinding> = { ...input.bindings };
  const extras: M3eFrameExtra[] = [];

  const mapPreview = (center: GeoPoint) => () => (
    <View style={styles.mapFrame}>
      <NativeMapPreview
        businesses={[]}
        center={center}
        interactive
        onMapDragEnd={input.onMapDragEnd}
        onMapTap={input.onMapTap}
        pin={input.location?.position ?? input.mapCenter}
        radiusMeters={500}
        showCoverage={false}
        showUserMarker={false}
      />
    </View>
  );

  const snackbar = (id: string) => (
    <M3eSnackbar
      action={input.statusActionLabel}
      containerColor={input.statusIsError ? palette.danger : palette.inverseSurface}
      contentColor={input.statusIsError ? palette.onDanger : palette.inverseOnSurface}
      message={input.status ?? ''}
      onAction={input.onStatusAction}
      testID={id}
    />
  );

  // The step label stands plain under the segmented progress: the segments
  // already say which step is running (ADD.OFFER.SEQUENCED.001).

  if (frameId === 'ad_step_photo') {
    // Illustration placeholder (APP.M3E.001-R11): the empty photo area draws
    // the stacked-photo illustration with its camera badge instead of the
    // generic camera glyph. This frame stands only while no photo is
    // selected, so the illustration never covers a real photo.
    const photoLabel = bindings['ad_step_photo:i4_0']?.label;
    // The illustration is an extra, not a slot render: camera/map slot
    // renders are hosted in an RNHostView for native views, which would put
    // an RN view group between the Host and this Compose tree. The designed
    // camera item stays hidden underneath the extra.
    bindings['ad_step_photo:i4_0'] = { ...bindings['ad_step_photo:i4_0'], hidden: true };
    extras.push({
      id: 'ad_step_photo:photo-area',
      x: 16,
      y: 172,
      width: 380,
      height: 260,
      // Attached photos present inside the step: one fills the area as a
      // preview, several form the drag-reorder grid (RN views hosted here).
      render: () =>
        input.photoImages.length === 0 ? (
          <Surface
            color={palette.panelAlt}
            shape={m3eShape(M3E_SHAPE.dialog)}
            modifiers={[fillMaxSize(), clickable(input.onTakePhoto)]}
          >
          <Column
            modifiers={[fillMaxSize(), paddingModifier(16, 24, 16, 24)]}
            horizontalAlignment="center"
            verticalArrangement="center"
          >
            <Box modifiers={[size(168, 118)]}>
              <Image source={palette.mode === 'dark' ? photoPlaceholderDarkSource : photoPlaceholderSource} contentScale="fit" modifiers={[fillMaxSize()]} />
              <Box modifiers={[align('bottomEnd'), offsetModifier(10, 10)]}>
                <Surface
                  color={palette.card}
                  contentColor={palette.ink}
                  shadowElevation={4}
                  shape={Shape.Circle({ radius: 1 })}
                  modifiers={[size(44, 44)]}
                >
                  <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                    <Icon source={m3eAndroidIconSource('photo_camera')} modifiers={[size(24, 24)]} />
                  </Box>
                </Surface>
              </Box>
            </Box>
            <Box modifiers={[paddingModifier(0, 16, 0, 0)]}>
              <M3eText size={15} color={palette.inkMuted}>
                {photoLabel}
              </M3eText>
            </Box>
          </Column>
          </Surface>
        ) : (
          <RNHostView modifiers={[fillMaxSize()]}>
            {input.photoImages.length === 1 ? (
              <PhotoPreview
                mode={palette.mode}
                image={input.photoImages[0]}
                positionLabel={`${input.selectedImageIndex + 1}/${input.maxPhotos}`}
                removeLabel={t('add.removePhoto')}
                onRemove={() => input.onRemoveImageAt(0)}
              />
            ) : (
              <PhotoGrid
                mode={palette.mode}
                images={input.photoImages}
                selectedIndex={input.selectedImageIndex}
                maxPhotos={input.maxPhotos}
                addLabel={t('add.addPhoto')}
                removeLabel={t('add.removePhoto')}
                dragHintLabel={t('add.dragToReorder')}
                moveForwardLabel={t('add.moveRight')}
                moveBackwardLabel={t('add.moveLeft')}
                onSelect={input.onSelectImage}
                onRemove={input.onRemoveImageAt}
                onReorder={input.onReorderImages}
                onAdd={input.onChooseFromGallery}
              />
            )}
          </RNHostView>
        ),
    });
  }

  if (frameId === 'ad_step_place') {
    // Address row (APP.M3E.001-R11): pin glyph, presented label, and the
    // pencil that returns focus to the search input to change it.
    const locationText = bindings['ad_step_place:i7_0']?.label;
    bindings['ad_step_place:i7_0'] = {
      ...bindings['ad_step_place:i7_0'],
      render: () => (
        <Row
          modifiers={[paddingModifier(4, 0, 4, 0)]}
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: 12 }}
        >
          <Icon source={m3eAndroidIconSource('location_on')} modifiers={[size(22, 22)]} />
          <Box modifiers={[weight(1)]}>
            <M3eText size={15} color={palette.ink} maxLines={2}>
              {locationText}
            </M3eText>
          </Box>
          <M3eIconButton
            icon="edit"
            label={t('add.editLocation')}
            onClick={input.onEditLocation}
            testID="m3e-add-edit-location"
            variant="standard"
          />
        </Row>
      ),
    };
  }

  if (frameId === 'ad_step_place' || frameId === 'adp_add_tablet') {
    const resultsSlot =
      frameId === 'adp_add_tablet' ? { x: 244, y: 220, width: 380, height: 224 } : PLACE_RESULTS;
    const center = input.location?.position ?? input.mapCenter;
    // While the address search is open the suggestions take the map area, so the
    // map is not drawn behind them (ADD.OFFER.LOCATION.001-R3).
    if (center && input.searchState === 'idle') {
      bindings[
        frameId === 'adp_add_tablet' ? 'adp_add_tablet:i5_0' : 'ad_step_place:i5_0'
      ] = { render: mapPreview(center) };
    }
    if (input.searchState !== 'idle') {
      extras.push({
        id: `${frameId}:results`,
        ...resultsSlot,
        render: () => (
          <Surface
            color={palette.card}
            shadowElevation={4}
            shape={Shape.RoundedCorner({
              cornerRadii: { topStart: 16, topEnd: 16, bottomStart: 16, bottomEnd: 16 },
            })}
            modifiers={[fillMaxSize()]}
          >
            <Column modifiers={[paddingModifier(12, 8, 12, 8)]}>
              <SearchArea
                mode={palette.mode}
                skeletonColor={palette.panelAlt}
                state={input.searchState}
                results={input.locationResults}
                t={t}
                onRetry={input.onRetrySearch}
                onSelect={input.onSelectLocation}
              />
            </Column>
          </Surface>
        ),
      });
    }
  }

  if (frameId === 'ad_step_details') {
    // The design draws the containers and their labels; the real fields carry
    // the live text (and the description's live counter).
    for (const slot of [
      'i4_0', 'i5_0', 'i6_0', 'i7_0', 'i9_0',
      'i13_0', 'i13_1', 'i13_2',
      'i17_0', 'i17_1',
      'i18_0', 'i19_0',
      'i21_0', 'i22_0', 'i23_0',
    ]) {
      bindings[`ad_step_details:${slot}`] = { hidden: true };
    }
    extras.push({
      id: 'ad_step_details:title',
      ...DETAILS_TITLE,
      render: () => (
        <M3eTextField
          autoFocus={input.focusTarget === 'title'}
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="sell"
          isError={input.titleError}
          label={t('add.offerTitle')}
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          maxLength={80}
          onValueChange={input.onTitleChange}
          placeholder={t('add.offerTitlePlaceholder')}
          shape={referenceFieldShape}
          supporting={input.titleError ? t('add.validationTitle') : undefined}
          value={input.title}
          variant="filled"
          testID="m3e-add-title-input"
        />
      ),
    });
    extras.push({
      id: 'ad_step_details:description',
      ...DETAILS_DESCRIPTION,
      render: () => (
        <M3eTextField
          autoFocus={input.focusTarget === 'description'}
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="notes"
          isError={input.descriptionError}
          label={t('add.description')}
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          maxLength={input.descriptionMaxLength}
          minLines={2}
          multiline
          onBlur={input.onDescriptionBlur}
          onValueChange={input.onDescriptionChange}
          placeholder={t('add.descriptionPlaceholder')}
          shape={referenceFieldShape}
          variant="filled"
          supporting={
            input.descriptionError
              ? t('add.validationDescription')
              : `${input.description.length} / ${input.descriptionMaxLength}`
          }
          value={input.description}
          testID="m3e-add-description"
        />
      ),
    });
    // The tag section names itself with the tag glyph.
    bindings['ad_step_details:i8_0'] = {
      ...bindings['ad_step_details:i8_0'],
      render: () => (
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
          <Icon source={m3eAndroidIconSource('sell')} modifiers={[size(20, 20)]} />
          <M3eText size={16} bold color={palette.ink}>
            {t('add.tags')}
          </M3eText>
        </Row>
      ),
    };
    // The suggested panel names itself with the stars glyph in the panel's
    // green ink (APP.M3E.001-R11).
    bindings['ad_step_details:i11_0'] = {
      ...bindings['ad_step_details:i11_0'],
      render: () => (
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
          <Surface color="transparent" contentColor={referenceColorsForMode(palette.mode).iconGreen} modifiers={[size(20, 20)]}>
            <Icon source={m3eAndroidIconSource('stars')} modifiers={[size(20, 20)]} />
          </Surface>
          <M3eText size={14} bold color={palette.ink}>
            {t('add.tagsSuggestedTitle')}
          </M3eText>
        </Row>
      ),
    };
    // The selected panel names itself with the check glyph in the panel's
    // accent ink (APP.M3E.001-R11).
    bindings['ad_step_details:i15_0'] = {
      ...bindings['ad_step_details:i15_0'],
      render: () => (
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
          <Surface color="transparent" contentColor={referenceColorsForMode(palette.mode).accentInk} modifiers={[size(20, 20)]}>
            <Icon source={m3eAndroidIconSource('check_circle')} modifiers={[size(20, 20)]} />
          </Surface>
          <M3eText size={14} bold color={palette.ink}>
            {t('add.tagsSelectedTitle')}
          </M3eText>
        </Row>
      ),
    };
    // The suggested group is opt-in: each chip adds its tag on tap
    // (ADD.OFFER.TAGS.SUGGESTIONS.001-R1/R8). Its tags wear the map-view tag
    // style (M3eTag pills) in the opposite tint to the light-blue panel —
    // rose pills — and wrap inside the panel instead of scrolling
    // (ADD.OFFER.DESCRIPTION.TAGS.001-R19).
    const refColors = referenceColorsForMode(palette.mode);
    const suggestedTagPalette = { ...palette, accentMuted: refColors.accentSoft, accentText: refColors.ink };
    const selectedTagPalette = { ...palette, accentMuted: refColors.helpChip, accentText: refColors.ink };
    const suggestedTags = input.suggestions ?? [];
    if (suggestedTags.length > 0) {
      extras.push({
        id: 'ad_step_details:suggestions',
        ...DETAILS_SUGGESTED_ROW,
        render: () => (
          <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 4 }}>
            {suggestedTags.slice(0, 6).map((tag) => (
              <M3eTag
                key={tag}
                label={tag}
                large
                leadingIcon="add"
                onClick={() => input.onAddSuggestion?.(tag)}
                palette={suggestedTagPalette}
                testID={`m3e-add-suggestion-${tag}`}
              />
            ))}
          </FlowRow>
        ),
      });
    }
    extras.push({
      id: 'ad_step_details:tag-field',
      ...DETAILS_TAG_FIELD,
      render: () => (
        <M3eTextField
          autoFocus={input.focusTarget === 'tags'}
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="add"
          imeAction="done"
          isError={Boolean(input.tagError)}
          label={t('add.addTag')}
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          onImeAction={() => {
            input.onCommitTag(tagDraft);
            setTagDraft('');
          }}
          onValueChange={setTagDraft}
          placeholder={t('add.addTagPlaceholder')}
          shape={referenceFieldShape}
          supporting={input.tagError ?? undefined}
          value={tagDraft}
          variant="filled"
          testID="m3e-add-tag-input"
        />
      ),
    });
    // The selected tags stand in their group above the entry field, each
    // with its own dismiss affordance (ADD.OFFER.DESCRIPTION.TAGS.001-R18).
    if (input.tags.length > 0) {
      extras.push({
        id: 'ad_step_details:tags',
        ...DETAILS_TAG_ROW,
        render: () => (
          <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 4 }}>
            {input.tags.map((tag) => (
              <M3eTag
                key={tag}
                label={tag}
                large
                onClick={() => input.onRemoveTag(tag)}
                onTrailingClick={() => input.onRemoveTag(tag)}
                palette={selectedTagPalette}
                testID={`m3e-add-tag-${tag}`}
                trailingIcon="close"
                trailingLabel={`${t('add.removeTag')} ${tag}`}
              />
            ))}
          </FlowRow>
        ),
      });
    }
    // Visible-to-others notice as a plain row above the action row
    // (APP.M3E.001-R11).
    extras.push({
      id: 'ad_step_details:banner',
      ...DETAILS_BANNER,
      render: () => (
        <Row
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: 12 }}
          modifiers={[fillMaxSize(), paddingModifier(8, 12, 8, 12)]}
        >
          <Icon source={m3eAndroidIconSource('verified_user')} modifiers={[size(24, 24)]} />
          <Box modifiers={[weight(1)]}>
            <M3eText size={14} color={palette.ink}>
              {t('add.offerVisible')}
            </M3eText>
          </Box>
        </Row>
      ),
    });
  }

  if (frameId === 'ad_edit') {
    const center = input.location?.position ?? input.mapCenter;
    if (center) {
      bindings['ad_edit:i9_0'] = { render: mapPreview(center) };
    }
    const first = input.photoUri;
    if (first) {
      bindings['ad_edit:i3_0'] = { ...bindings['ad_edit:i3_0'], imageUri: first };
    }
    // Edit-mode tags remove on tap, matching the details step.
    for (let slot = 0; slot < 2; slot += 1) {
      const tag = input.tags[slot];
      bindings[`ad_edit:i8_${slot}`] = tag
        ? { label: tag, checked: true, onPress: () => input.onRemoveTag(tag) }
        : { hidden: true };
    }
  }

  // A frame whose designed status surface is not standing still reports the
  // view's status in the same band (APP.M3E.001-R9, ADD.OFFER.UX.001-R6). The
  // completion frame states the outcome itself, so it never adds a band.
  const slot = ADD_OFFER_SNACKBAR_SLOT[frameId];
  const slotBinding = slot ? bindings[`${frameId}:${slot}`] : undefined;
  const designedSnackbarStanding = Boolean(slot && slotBinding && slotBinding.hidden !== true);
  // The completion frame states its outcome in its heading; with an undo
  // action the band carries that message instead, so the heading stands down.
  const completionBand = frameId === 'ad_created' && Boolean(input.statusActionLabel);
  if (completionBand && bindings['ad_created:i2_0']) {
    bindings['ad_created:i2_0'] = { ...bindings['ad_created:i2_0'], hidden: true };
  }
  if (input.status && (frameId !== 'ad_created' || completionBand) && !designedSnackbarStanding) {
    extras.push({
      id: `${frameId}:status`,
      ...STATUS_BAND,
      render: () => snackbar('m3e-add-status'),
    });
  }

  // The completion text stands inside the colored container (APP.M3E.001-R15);
  // with an undo band standing, it carries the title instead (as the heading did).
  if (frameId === 'ad_created') {
    const description = input.description.trim();
    extras.push(
      ...completionTextExtras('ad_created', 'check_circle', {
        title: completionBand ? '' : t('add.created'),
        hints: description ? [description] : [],
      }, palette.mode)
    );
  }

  return { bindings, extras };
}

interface SearchAreaProps {
  mode?: ReferenceMode;
  skeletonColor: string;
  state: AddOfferSearchState;
  results: AddOfferLocationResult[];
  t: (key: string) => string;
  onRetry: () => void;
  onSelect: (result: AddOfferLocationResult) => void;
}

/** The address suggestions and their loading/empty/failure states (APP.M3E.001-R14). */
function SearchArea({ mode = 'light', skeletonColor, state, results, t, onRetry, onSelect }: SearchAreaProps) {
  if (state === 'searching') {
    return <StateSkeletonRows color={skeletonColor} rows={3} rowHeight={40} testID="m3e-add-searching" />;
  }

  if (state === 'failed') {
    return (
      <Column verticalArrangement={{ spacedBy: 8 }}>
        <M3eText size={14}>{t('add.locationSearchFailed')}</M3eText>
        <M3eButton label={t('add.retry')} onClick={onRetry} testID="m3e-add-search-retry" />
      </Column>
    );
  }

  if (state === 'empty') {
    return (
      <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 8 }}>
        <StateHeroImage uri={artUriForMode(mode, stateLocationSearchUri, stateLocationSearchDarkUri)} imageHeight={110} />
        <M3eText size={14} align="center">
          {t('add.noLocationResults')}
        </M3eText>
      </Column>
    );
  }

  return (
    <Column>
      {results.slice(0, 4).map((result) => (
        <M3eListItem
          key={`${result.label}:${result.position.lat}:${result.position.lng}`}
          icon="near_me"
          onClick={() => onSelect(result)}
          testID={`m3e-add-result-${result.label}`}
          title={result.label}
        />
      ))}
    </Column>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  dialogWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  // The place map keeps the designed rounded card edge (APP.M3E.001-R11).
  mapFrame: { borderRadius: 24, flex: 1, overflow: 'hidden' },
});
