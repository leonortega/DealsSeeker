/**
 * APP.M3E.001 `ad_*` (A1–A11 · Add Offer) for Android.
 *
 * The designed frames draw the stepped flow; the frame/data mapping lives in
 * `addOfferBindings` (testable without Compose or a device). This view owns the
 * pieces the design leaves to the implementation: the real Google Maps preview
 * of the place step, the address suggestions of the three-character search
 * (ADD.OFFER.LOCATION.001-R3), and the description/tag inputs.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { OfferLocationDto, GeoPoint } from '../api/types';
import type { Palette } from '../utils/theme';
import { NativeMapPreview } from '../components/NativeMapPreview';
import type { AddOfferFrameId } from '../screens/addOfferBindings';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import { Column, M3eChip, M3eDialog, M3eIconButton, M3eListItem, M3eTextField, M3eTheme, Row, horizontalScroll } from './kit.android';

/** The design canvas of every `ad_*` frame: full height, no designed footer drawn. */
const CANVAS_HEIGHT = 892;
/** The map slot of the place step and the edit form. */
const PLACE_MAP = { x: 16, y: 232, width: 380, height: 230 };
const EDIT_MAP = { x: 16, y: 492, width: 380, height: 170 };
/** The description field and the tag row of the details step. */
const DETAILS_DESCRIPTION = { x: 16, y: 164, width: 380, height: 112 };
const DETAILS_TAG_ROW = { x: 16, y: 366, width: 380, height: 40 };
const DETAILS_TAG_FIELD = { x: 16, y: 414, width: 380, height: 56 };
/** Address suggestions sit under the search pill, over the map (APP.M3E.001-R9). */
const PLACE_RESULTS = { x: 16, y: 220, width: 380, height: 224 };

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
  locationResults: AddOfferLocationResult[];
  description: string;
  descriptionMaxLength: number;
  descriptionError?: boolean;
  tags: string[];
  dialog: 'resume' | 'discard' | null;
  onMapTap: (point: GeoPoint) => void;
  onMapDragEnd: (point: GeoPoint) => void;
  onSelectLocation: (result: AddOfferLocationResult) => void;
  onDescriptionChange: (value: string) => void;
  onCommitTag: (value: string) => void;
  onRemoveTag: (tag: string) => void;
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
  // 412dp form column instead of stretching (ADD.OFFER.TABLET.LAYOUT.001).
  const frameWidth = viewport.width >= 840 && frameId !== 'adp_add_tablet' ? 412 : undefined;
  // The native stack header is this screen's app bar, so the contextual help of
  // APP.HELP.CONTEXTUAL.001 stays reachable inside the content (APP.M3E.001-R9).
  plan.extras.push({
    id: 'ad:help',
    x: 352,
    y: 8,
    width: 48,
    height: 48,
    render: () => (
      <M3eIconButton icon="help" label={t('help.heading')} onClick={onOpenHelp} variant="standard" testID="m3e-add-help" />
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
                dismissLabel={dialog === 'resume' ? t('add.discardConfirm') : t('add.keepEditing')}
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

/** Adds the pieces the frame cannot draw: the map view, the address list and the inputs. */
function planFrame(
  input: M3eAddOfferScreenProps,
  tagDraft: string,
  setTagDraft: (value: string) => void
): { bindings: Record<string, M3eFrameBinding>; extras: M3eFrameExtra[] } {
  const { frameId, t } = input;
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

  if (frameId === 'ad_step_place' || frameId === 'adp_add_tablet') {
    const resultsSlot =
      frameId === 'adp_add_tablet' ? { x: 244, y: 220, width: 380, height: 224 } : PLACE_RESULTS;
    const center = input.location?.position ?? input.mapCenter;
    if (center) {
      bindings[`${frameId}:i5_0`] = { render: mapPreview(center) };
    }
    if (input.locationResults.length > 0) {
      // Suggestions appear from three characters (ADD.OFFER.LOCATION.001-R3); the
      // design has no results slot, so they take the map area while open.
      const rows = input.locationResults.slice(0, 4);
      extras.push({
        id: `${frameId}:results`,
        ...resultsSlot,
        render: () => (
          <Column>
            {rows.map((result) => (
              <M3eListItem
                key={`${result.label}:${result.position.lat}:${result.position.lng}`}
                icon="near_me"
                onClick={() => input.onSelectLocation(result)}
                title={result.label}
              />
            ))}
          </Column>
        ),
      });
    }
  }

  if (frameId === 'ad_step_details') {
    // The design draws the container, its label and the counter; the real field
    // carries the live counter as supporting text.
    bindings['ad_step_details:i6_0'] = { hidden: true };
    extras.push({
      id: 'ad_step_details:description',
      ...DETAILS_DESCRIPTION,
      render: () => (
        <M3eTextField
          isError={input.descriptionError}
          label={t('add.description')}
          maxLength={input.descriptionMaxLength}
          minLines={3}
          multiline
          onValueChange={input.onDescriptionChange}
          supporting={`${input.description.length}/${input.descriptionMaxLength}`}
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
          imeAction="done"
          label={t('add.addTag')}
          onImeAction={() => {
            input.onCommitTag(tagDraft);
            setTagDraft('');
          }}
          onValueChange={setTagDraft}
          value={tagDraft}
          testID="m3e-add-tag-field"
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

  return { bindings, extras };
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  dialogWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
