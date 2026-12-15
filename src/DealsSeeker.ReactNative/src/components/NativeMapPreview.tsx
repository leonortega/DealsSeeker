import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typeScale } from '../theme';
import { REFERENCE_COLORS } from '../m3e/referenceDesign';
import MapView, { Circle, Marker } from 'react-native-maps';
import { BusinessMarkerDto, GeoPoint } from '../api/types';
import { useApp } from '../hooks/useApp';

export interface NativeMapPreviewProps {
  center: GeoPoint;
  businesses: BusinessMarkerDto[];
  radiusMeters: number;
  showUserMarker?: boolean;
  onSelectMarker?: (marker: BusinessMarkerDto) => void;
  interactive?: boolean;
  onMapTap?: (point: GeoPoint) => void;
  onMapDragEnd?: (point: GeoPoint) => void;
  pin?: GeoPoint | null;
  hint?: string;
  showCoverage?: boolean;
  height?: number;
  /** Businesses with a promoted offer; their pins wear the promoted red. */
  promotedBusinessIds?: readonly string[];
}

export function NativeMapPreview({
  center,
  businesses,
  radiusMeters,
  showUserMarker,
  onSelectMarker,
  interactive,
  onMapTap,
  onMapDragEnd,
  pin,
  hint,
  showCoverage,
  height,
  promotedBusinessIds,
}: NativeMapPreviewProps) {
  const { palette, t } = useApp();
  const promotedIds = new Set(promotedBusinessIds ?? []);
  // Promoted markers draw last so they stay on top inside a pin cluster.
  const orderedBusinesses = [...businesses].sort(
    (a, b) => Number(promotedIds.has(a.businessId)) - Number(promotedIds.has(b.businessId))
  );

  if (!MapView) {
    return (
      <View testID="native-map-unavailable" accessibilityRole="alert" style={[styles.container, styles.unavailable]}>
        <Text style={[typeScale.bodyMedium, { color: palette.ink }]}>
          {t('offers.mapUnavailable')}
        </Text>
      </View>
    );
  }

  return (
    <View testID="native-map" style={[styles.container, height ? { height } : null]}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        onPress={(event) => {
          onMapTap?.({
            lat: event.nativeEvent.coordinate.latitude,
            lng: event.nativeEvent.coordinate.longitude,
          });
        }}
        onRegionChangeComplete={(region) => {
          if (interactive) {
            onMapDragEnd?.({ lat: region.latitude, lng: region.longitude });
          }
        }}
      >
        {showCoverage ? (
          <Circle
            center={{ latitude: center.lat, longitude: center.lng }}
            radius={Math.max(100, radiusMeters)}
            // Transparent fill: the coverage is an outline, so the streets stay visible.
            fillColor="transparent"
            strokeColor={palette.accent}
            strokeWidth={2}
          />
        ) : null}
        {showUserMarker ? (
          <Marker
            testID="native-map-user"
            coordinate={{ latitude: center.lat, longitude: center.lng }}
            pinColor={palette.success}
            title={hint}
          />
        ) : null}
        {orderedBusinesses.map((marker) =>
          promotedIds.has(marker.businessId) ? (
            <Marker
              key={marker.businessId}
              testID={`native-map-marker-${marker.businessId}`}
              coordinate={{ latitude: marker.location.lat, longitude: marker.location.lng }}
              title={marker.name}
              zIndex={1}
              onPress={() => onSelectMarker?.(marker)}
            >
              <View style={styles.promotedPin}>
                <Text style={styles.promotedStar}>★</Text>
              </View>
            </Marker>
          ) : (
            <Marker
              key={marker.businessId}
              testID={`native-map-marker-${marker.businessId}`}
              coordinate={{ latitude: marker.location.lat, longitude: marker.location.lng }}
              title={marker.name}
              pinColor={palette.accent}
              onPress={() => onSelectMarker?.(marker)}
            />
          )
        )}
        {pin ? (
          <Marker
            testID="native-map-pin"
            coordinate={{ latitude: pin.lat, longitude: pin.lng }}
            pinColor={palette.danger}
          />
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.xl,
    flex: 1,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  unavailable: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  promotedPin: {
    alignItems: 'center',
    backgroundColor: REFERENCE_COLORS.promotedRed,
    borderColor: REFERENCE_COLORS.background,
    borderRadius: 18,
    borderWidth: 2,
    elevation: 4,
    height: 36,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    width: 36,
  },
  promotedStar: {
    ...typeScale.titleMedium,
    // The system sans carries the ★ glyph the bundled face lacks.
    color: REFERENCE_COLORS.background,
    fontFamily: 'sans-serif',
    textAlign: 'center',
  },
});
