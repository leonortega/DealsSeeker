/**
 * APP.M3E.001 `of_search` (O3 · Search): the search destination draws the approved
 * frame on the shared rising panel (OFFERS.SEARCH.001-R26), the same panel the
 * offer comments sheet uses: grabber, title and close action in its top app bar
 * and the save-filters action in its footer. The frame/data mapping lives in
 * `searchBindings`; this view renders it and owns the Compose-only overlays: the
 * distance options panel, the query validation hint and the scrolling bands for
 * accelerator lists that outgrow the designed slots.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Shape } from '@expo/ui/jetpack-compose';
import { COVERAGE_DISTANCE_OPTIONS, formatCoverageDistance } from '../components/CoverageDistanceControl';
import { M3eFrame } from '../m3e/frame.android';
import { M3eRisingSheet } from '../m3e/M3eRisingSheet.android';
import {
  Box,
  Column,
  M3eButton,
  M3eChip,
  M3eListItem,
  M3eRadioRow,
  M3eSheetFooter,
  M3eText,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  horizontalScroll,
  padding,
  verticalScroll,
} from '../m3e/kit.android';
import { PRESET_ROW_SLOTS, RECENT_CHIP_SLOTS, searchFrameBindings } from './searchBindings';
import type { M3eSearchViewProps } from './searchViewProps';

export function SearchView(props: M3eSearchViewProps) {
  const {
    onApplyPreset,
    onApplyRecent,
    onClearRecents,
    onClose,
    onQueryChange,
    onQuerySubmit,
    onSelectDistance,
    onSavePreset,
    palette,
    presets,
    query,
    radiusMeters,
    recentSearches,
    t,
    validationMessage,
  } = props;

  const [distanceOpen, setDistanceOpen] = useState(false);

  const bindings = searchFrameBindings({
    actions: {
      onApplyRecent,
      onClearRecents,
      onApplyPreset,
      onQueryChange,
      onQuerySubmit,
      onToggleDistance: () => setDistanceOpen((current) => !current),
    },
    presets,
    query,
    radiusMeters,
    recentSearches,
    t,
    validationMessage,
  });

  // Accelerator lists longer than the designed slots move to a scrolling band
  // inside the same area, so no entry is hidden (APP.M3E.001 edge cases).
  const recentsOverflow = recentSearches.length > RECENT_CHIP_SLOTS;
  const presetsOverflow = presets.length > PRESET_ROW_SLOTS;
  if (recentsOverflow) {
    for (let index = 0; index < RECENT_CHIP_SLOTS; index += 1) {
      bindings[`of_search:i4_${index}`] = { hidden: true };
    }
  }
  if (presetsOverflow) {
    for (let index = 0; index < PRESET_ROW_SLOTS; index += 1) {
      bindings[`of_search:i7_${index}`] = { hidden: true };
    }
  }

  const extras = [
    ...(validationMessage
      ? [
          {
            id: 'of_search:validation',
            width: 380,
            height: 16,
            x: 16,
            y: 138,
            render: () => (
              <M3eText color={palette.danger} size={11} testID="search-validation">
                {validationMessage}
              </M3eText>
            ),
          },
        ]
      : []),
    ...(distanceOpen
      ? [
          {
            id: 'of_search:distance-options',
            width: 380,
            height: 288,
            x: 16,
            y: 228,
            render: () => (
              <Surface
                color={palette.card}
                shape={Shape.RoundedCorner({
                  cornerRadii: { topStart: 12, topEnd: 12, bottomStart: 12, bottomEnd: 12 },
                })}
                modifiers={[fillMaxSize()]}
              >
                <Column modifiers={[fillMaxSize(), padding(8, 8, 8, 8)]} verticalArrangement={{ spacedBy: 4 }}>
                  {/* The design's supporting hint lives with the options it describes. */}
                  <M3eText color={palette.inkMuted} size={12}>
                    {t('search.distanceSupporting')}
                  </M3eText>
                  {COVERAGE_DISTANCE_OPTIONS.map((option) => (
                    <M3eRadioRow
                      key={option}
                      label={`${option} m`}
                      selected={option === radiusMeters}
                      onClick={() => {
                        onSelectDistance(option);
                        setDistanceOpen(false);
                      }}
                      testID={`search-distance-${option}`}
                    />
                  ))}
                </Column>
              </Surface>
            ),
          },
        ]
      : []),
    ...(recentsOverflow
      ? [
          {
            id: 'of_search:recents-band',
            width: 380,
            height: 40,
            x: 16,
            y: 266,
            render: () => (
              <Row
                horizontalArrangement={{ spacedBy: 8 }}
                modifiers={[fillMaxSize(), horizontalScroll()]}
                verticalAlignment="center"
              >
                {recentSearches.map((entry) => (
                  <M3eChip
                    icon="history"
                    key={entry}
                    label={entry}
                    onClick={() => onApplyRecent(entry)}
                    testID={`search-recent-${entry}`}
                  />
                ))}
              </Row>
            ),
          },
        ]
      : []),
    ...(presetsOverflow
      ? [
          {
            id: 'of_search:presets-band',
            width: 380,
            height: 144,
            x: 16,
            y: 404,
            render: () => (
              <Column modifiers={[fillMaxSize(), verticalScroll()]}>
                {presets.map((preset) => (
                  <M3eListItem
                    icon={preset.favoritesOnly ? 'favorite' : 'near_me'}
                    key={preset.id}
                    supporting={preset.favoritesOnly ? t('search.filterPreset') : t('search.radiusPreset')}
                    title={formatCoverageDistance(preset.radiusMeters)}
                    onClick={() => onApplyPreset(preset)}
                    testID={`search-preset-${preset.id}`}
                  />
                ))}
              </Column>
            ),
          },
        ]
      : []),
  ];

  return (
    // The panel owns a Modal window, so the tab scene behind it is what shows
    // through while it rises. Paint it the app surface: switching to Search must
    // never flash a foreign page between Offers and the panel.
    <View style={[styles.scene, { backgroundColor: palette.background }]}>
      <M3eRisingSheet
        title={t('nav.search')}
        closeLabel={t('common.close')}
        palette={palette}
        testIDPrefix="m3e-search-panel"
        onClose={onClose}
        footer={
          // The save action is the panel footer, so the keyboard leaves it flush
          // above itself (OFFERS.SEARCH.001-R26).
          <M3eSheetFooter palette={palette}>
            <Box modifiers={[fillMaxWidth(), padding(16, 4, 16, 8)]}>
              <M3eButton
                label={t('offers.savePreset')}
                onClick={onSavePreset}
                testID="m3e-of_search:i8_0"
              />
            </Box>
          </M3eSheetFooter>
        }
      >
        <M3eFrame
          bindings={bindings}
          canvasBackground={palette.background}
          extras={extras}
          footer="frame"
          frameId="of_search"
          palette={palette}
          testID="m3e-search"
        />
      </M3eRisingSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1 },
});
