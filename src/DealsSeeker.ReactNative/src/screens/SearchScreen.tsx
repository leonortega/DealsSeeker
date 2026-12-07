import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, List, Searchbar, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CoverageDistanceControl, formatCoverageDistance } from '../components/CoverageDistanceControl';
import { useApp } from '../hooks/useApp';
import { platformTouchFloor } from '../utils/layout';
import { selectionFeedback } from '../utils/haptics';
import { announceStatus } from '../utils/announce';
import { radius, spacing } from '../theme';
import { SearchView } from './searchView.android';

/**
 * The Search footer destination (M3E O3): the one coverage-distance control, the recents and the
 * saved filters, each applying immediately (OFFERS.FILTER.SIMPLIFICATION.001-R1/R4,
 * OFFERS.SEARCH.RECENTS.001).
 */
export function SearchScreen() {
  const { palette, search, t } = useApp();
  const insets = useSafeAreaInsets();
  const { query, radiusMeters, favoritesOnly, recentSearches, presets } = search;
  // The query field lives here (OFFERS.LAYOUT.001-R1), so its inline validation does too.
  const validationMessage =
    query.trim().length > 0 && query.trim().length < 2 ? t('offers.searchMinLength') : null;

  function apply(nextQuery = query, nextRadius = radiusMeters, nextFavoritesOnly = favoritesOnly) {
    search.setQuery(nextQuery);
    search.setRadiusMeters(nextRadius);
    search.setFavoritesOnly(nextFavoritesOnly);
    // The state has not committed yet, so pass the applied query explicitly; otherwise
    // a recent chip would record the previous query (OFFERS.SEARCH.RECENTS.001-R1).
    search.apply(nextQuery);
    announceStatus(t('search.applied'));
    selectionFeedback();
  }

  function savePreset() {
    const preset = {
      id: `${radiusMeters}-${favoritesOnly}`,
      radiusMeters,
      favoritesOnly,
    };
    search.setPresets((current) => [preset, ...current.filter((entry) => entry.id !== preset.id)].slice(0, 5));
    announceStatus(t('search.presetSaved'));
    selectionFeedback();
  }

  if (Platform.OS === 'android') {
    // APP.M3E.001 O3: the Android search destination is the designed frame.
    return (
      <SearchView
        onApplyPreset={(preset) => apply(query, preset.radiusMeters, preset.favoritesOnly)}
        onApplyRecent={(entry) => apply(entry)}
        onClearRecents={() => search.setRecentSearches([])}
        onQueryChange={search.setQuery}
        onQuerySubmit={() => apply()}
        onSelectDistance={(nextRadius) => apply(query, nextRadius, favoritesOnly)}
        onSavePreset={savePreset}
        palette={palette}
        presets={presets}
        query={query}
        radiusMeters={radiusMeters}
        recentSearches={recentSearches}
        t={t}
        validationMessage={validationMessage}
      />
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120, paddingTop: insets.top + spacing.sm }]}
      style={{ backgroundColor: palette.background }}
      testID="search-screen"
    >
      <View style={styles.header}>
        <Text variant="headlineSmall" style={{ color: palette.ink }}>
          {t('nav.search')}
        </Text>
      </View>

      <Searchbar
        accessibilityLabel={t('offers.searchPlaceholder')}
        icon="magnify"
        iconColor={palette.inkMuted}
        inputStyle={[styles.input, { backgroundColor: palette.panel, borderColor: palette.border, color: palette.ink }]}
        maxLength={200}
        onChangeText={search.setQuery}
        onSubmitEditing={() => apply()}
        placeholder={t('offers.searchPlaceholder')}
        placeholderTextColor={palette.inkMuted}
        style={[styles.searchbar, { backgroundColor: palette.panel, borderColor: palette.border }]}
        testID="search-input"
        value={query}
      />
      {validationMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          variant="bodySmall"
          style={{ color: palette.danger }}
          testID="search-validation"
        >
          {validationMessage}
        </Text>
      ) : null}

      <View style={styles.distanceBlock}>
        <Text variant="titleSmall" style={{ color: palette.ink }}>
          {t('search.distance')}
        </Text>
        <CoverageDistanceControl
          onChange={(nextRadius) => apply(query, nextRadius, favoritesOnly)}
          palette={palette}
          radiusMeters={radiusMeters}
          t={t}
        />
        <Text variant="bodySmall" style={{ color: palette.inkMuted }} testID="search-distance-supporting">
          {t('search.distanceSupporting')}
        </Text>
      </View>

      <Text variant="titleMedium" style={{ color: palette.ink }}>
        {t('offers.recentSearches')}
      </Text>
      {recentSearches.length === 0 ? (
        <Text variant="bodyMedium" style={{ color: palette.inkMuted }} testID="search-recents-empty">
          {t('search.recentsEmpty')}
        </Text>
      ) : (
        <View style={styles.chipRow}>
          {recentSearches.map((entry) => (
            <Chip
              accessibilityLabel={entry}
              icon="history"
              key={entry}
              onPress={() => apply(entry)}
              style={{ backgroundColor: palette.panel, borderColor: palette.border }}
              testID={`search-recent-${entry}`}
              textStyle={{ color: palette.ink }}
            >
              {entry}
            </Chip>
          ))}
        </View>
      )}
      <Button
        accessibilityLabel={t('offers.clearRecents')}
        disabled={recentSearches.length === 0}
        icon="delete"
        mode="text"
        onPress={() => search.setRecentSearches([])}
        textColor={palette.accentText}
      >
        {t('offers.clearRecents')}
      </Button>

      <Text variant="titleMedium" style={{ color: palette.ink }}>
        {t('offers.savedPresets')}
      </Text>
      {presets.length === 0 ? (
        <Text variant="bodyMedium" style={{ color: palette.inkMuted }} testID="search-presets-empty">
          {t('search.presetsEmpty')}
        </Text>
      ) : (
        presets.map((preset) => (
          <List.Item
            accessibilityLabel={`${formatCoverageDistance(preset.radiusMeters)} · ${
              preset.favoritesOnly ? t('offers.favoritesOnly') : t('search.radiusPreset')
            }`}
            description={preset.favoritesOnly ? t('search.filterPreset') : t('search.radiusPreset')}
            descriptionStyle={{ color: palette.inkMuted }}
            key={preset.id}
            left={(props) => <List.Icon {...props} color={palette.ink} icon={preset.favoritesOnly ? 'heart' : 'near-me'} />}
            onPress={() => apply(query, preset.radiusMeters, preset.favoritesOnly)}
            style={styles.preset}
            testID={`search-preset-${preset.id}`}
            title={formatCoverageDistance(preset.radiusMeters)}
            titleStyle={{ color: palette.ink }}
          />
        ))
      )}
      <Button
        accessibilityLabel={t('offers.savePreset')}
        icon="bookmark-plus"
        mode="contained"
        onPress={savePreset}
        style={styles.action}
        testID="search-save-preset"
      >
        {t('offers.savePreset')}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  header: {
    minHeight: platformTouchFloor,
    justifyContent: 'center',
  },
  distanceBlock: {
    gap: spacing.sm,
  },
  searchbar: {
    borderRadius: radius.full,
    borderWidth: 1,
  },
  input: {
    borderColor: 'transparent',
    minHeight: platformTouchFloor,
  },
  action: {
    marginTop: spacing.md,
    borderRadius: radius.full,
    minHeight: platformTouchFloor,
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  preset: {
    borderRadius: radius.md,
  },
});
