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
import { Shape } from '@expo/ui/jetpack-compose';
import { padding as paddingModifier } from '@expo/ui/jetpack-compose/modifiers';
import {
  Box,
  Column,
  M3eButton,
  M3eChip,
  M3eDialog,
  M3eIconButton,
  M3eListItem,
  M3eLoading,
  M3eSnackbar,
  M3eText,
  M3eTextField,
  M3eTheme,
  Row,
  Surface,
  fillMaxSize,
  horizontalScroll,
  size,
} from './kit.android';
import { HELP_CHIP_COLOR, REFERENCE_COLORS } from './referenceDesign';

/** The design canvas of every `ad_*` frame: full height, no designed footer drawn. */
const CANVAS_HEIGHT = 892;
/** The designed phone canvas and the wide place canvas, for canvas-relative parts. */
const PHONE_CANVAS_WIDTH = 412;
const TABLET_CANVAS_WIDTH = 1280;
/** The map slot of the place step and the edit form. */
const PLACE_MAP = { x: 16, y: 232, width: 380, height: 230 };
const EDIT_MAP = { x: 16, y: 492, width: 380, height: 170 };
/** The description field and the tag row of the details step. */
const DETAILS_DESCRIPTION = { x: 16, y: 164, width: 380, height: 112 };
const DETAILS_TAG_ROW = { x: 16, y: 366, width: 380, height: 40 };
const DETAILS_TAG_FIELD = { x: 16, y: 414, width: 380, height: 56 };
/** Address suggestions take the map slot while the search is open (APP.M3E.001-R9). */
const PLACE_RESULTS = { x: 16, y: 232, width: 380, height: 230 };
/**
 * Photo entry stays reachable on the limit step, in the band the design leaves
 * free under its controls (APP.M3E.001-R9, ADD.OFFER.IMAGE.001-R1).
 */
const PICKER_ACTIONS = { x: 16, y: 596, width: 380, height: 104 };
/** The design's transient status band, below the step's own content. */
const STATUS_BAND = { x: 34, y: 732, width: 344, height: 48 };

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
  location: OfferLocationDto | null;
  mapCenter: GeoPoint | null;
  searchState: AddOfferSearchState;
  locationResults: AddOfferLocationResult[];
  description: string;
  descriptionMaxLength: number;
  descriptionError?: boolean;
  tagError?: string | null;
  focusTarget: 'photo' | 'description' | 'tags' | 'location' | null;
  tags: string[];
  /** Transient status notice drawn in the frame's snackbar band. */
  status: string | null;
  statusIsError: boolean;
  dialog: 'resume' | 'discard' | null;
  onMapTap: (point: GeoPoint) => void;
  onMapDragEnd: (point: GeoPoint) => void;
  onSelectLocation: (result: AddOfferLocationResult) => void;
  onRetrySearch: () => void;
  onDescriptionChange: (value: string) => void;
  onDescriptionBlur: () => void;
  onCommitTag: (value: string) => void;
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
  // so its canvas x follows the designed canvas width.
  const canvasWidth = frameId === 'adp_add_tablet' ? TABLET_CANVAS_WIDTH : PHONE_CANVAS_WIDTH;
  plan.extras.push({
    id: 'ad:help',
    x: canvasWidth - 60,
    y: 8,
    width: 48,
    height: 48,
    render: () => (
      // The help control wears the pale-blue filled circular chip (APP.M3E.001-R11).
      <Surface color={HELP_CHIP_COLOR} contentColor={REFERENCE_COLORS.ink} shape={Shape.Circle({ radius: 1 })} modifiers={[size(48, 48)]}>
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
        contentHeight={CANVAS_HEIGHT}
        extras={plan.extras}
        footer="native"
        frameId={frameId}
        palette={palette}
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
  );

  const snackbar = (id: string) => (
    <M3eSnackbar
      containerColor={input.statusIsError ? palette.danger : palette.inverseSurface}
      contentColor={input.statusIsError ? palette.onDanger : palette.inverseOnSurface}
      message={input.status ?? ''}
      testID={id}
    />
  );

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

  if (frameId === 'ad_photo_picker') {
    // The design draws no photo-entry part on the limit step, so the two actions
    // of the Photo step stay available in the free band under it (APP.M3E.001-R9)
    // with the same treatment: a camera user can still reach the four-photo
    // budget (ADD.OFFER.IMAGE.001-R1, ADD.OFFER.IMAGE.SIZE.001-R1).
    extras.push({
      id: 'ad_photo_picker:entry',
      ...PICKER_ACTIONS,
      render: () => (
        <Column verticalArrangement={{ spacedBy: 8 }}>
          <M3eButton
            label={t('add.takePhoto')}
            onClick={input.onTakePhoto}
            testID="m3e-add-take-photo"
            variant="filled"
            width={380}
          />
          <M3eButton
            label={t('add.upload')}
            onClick={input.onChooseFromGallery}
            testID="m3e-add-upload"
            variant="tonal"
            width={380}
          />
        </Column>
      ),
    });
  }

  if (frameId === 'ad_step_details') {
    // The design draws the container, its label and the counter; the real field
    // carries the live counter or the field's own message as supporting text.
    bindings['ad_step_details:i6_0'] = { hidden: true };
    extras.push({
      id: 'ad_step_details:description',
      ...DETAILS_DESCRIPTION,
      render: () => (
        <M3eTextField
          autoFocus={input.focusTarget === 'description'}
          isError={input.descriptionError}
          label={t('add.description')}
          maxLength={input.descriptionMaxLength}
          minLines={3}
          multiline
          onBlur={input.onDescriptionBlur}
          onValueChange={input.onDescriptionChange}
          supporting={
            input.descriptionError
              ? t('add.validationDescription')
              : `${input.description.length}/${input.descriptionMaxLength}`
          }
          value={input.description}
          testID="m3e-add-description"
        />
      ),
    });
    // Selected tags: one scrollable row so every tag stays removable at any count
    // (APP.M3E.001-R9 keeps the designed row and adds no new parts).
    bindings['ad_step_details:i10_0'] = { hidden: true };
    bindings['ad_step_details:i10_1'] = { hidden: true };
    if (input.tags.length > 0) {
      extras.push({
        id: 'ad_step_details:tags',
        ...DETAILS_TAG_ROW,
        render: () => (
          <Row modifiers={[horizontalScroll()]}>
            {input.tags.map((tag) => (
              <M3eChip
                key={tag}
                label={tag}
                onClick={() => input.onRemoveTag(tag)}
                selected
                testID={`m3e-add-tag-${tag}`}
                variant="tonal"
              />
            ))}
          </Row>
        ),
      });
    }
    bindings['ad_step_details:i11_0'] = { hidden: true };
    extras.push({
      id: 'ad_step_details:tag-field',
      ...DETAILS_TAG_FIELD,
      render: () => (
        <M3eTextField
          autoFocus={input.focusTarget === 'tags'}
          imeAction="done"
          isError={Boolean(input.tagError)}
          label={t('add.addTag')}
          onImeAction={() => {
            input.onCommitTag(tagDraft);
            setTagDraft('');
          }}
          onValueChange={setTagDraft}
          supporting={input.tagError ?? undefined}
          value={tagDraft}
          testID="m3e-add-tag-input"
        />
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
  if (input.status && frameId !== 'ad_created' && !designedSnackbarStanding) {
    extras.push({
      id: `${frameId}:status`,
      ...STATUS_BAND,
      render: () => snackbar('m3e-add-status'),
    });
  }

  return { bindings, extras };
}

interface SearchAreaProps {
  state: AddOfferSearchState;
  results: AddOfferLocationResult[];
  t: (key: string) => string;
  onRetry: () => void;
  onSelect: (result: AddOfferLocationResult) => void;
}

/** The address suggestions and their loading/empty/failure states. */
function SearchArea({ state, results, t, onRetry, onSelect }: SearchAreaProps) {
  if (state === 'searching') {
    return (
      <Row horizontalArrangement={{ spacedBy: 12 }} verticalAlignment="center">
        <M3eLoading testID="m3e-add-searching" />
        <M3eText size={14}>{t('add.searchingLocations')}</M3eText>
      </Row>
    );
  }

  if (state === 'failed') {
    return (
      <Column verticalArrangement={{ spacedBy: 8 }}>
        <M3eText size={14}>{t('add.locationSearchFailed')}</M3eText>
        <M3eButton label={t('add.retry')} onClick={onRetry} testID="m3e-add-search-retry" variant="text" />
      </Column>
    );
  }

  if (state === 'empty') {
    return <M3eText size={14}>{t('add.noLocationResults')}</M3eText>;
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
});
