import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typeScale } from '../theme';
import { REFERENCE_COLORS } from '../m3e/referenceDesign';
import MapView, { Circle, Marker } from 'react-native-maps';
import { BusinessMarkerDto, GeoPoint } from '../api/types';
import { useApp } from '../hooks/useApp';

const promotedPinSource = require('../../assets/brand/promoted-pin.png');

/** Dark map surface (APP.THEME.001-R23): charcoal base, dark green parks, light labels. */
const DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#212326' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#b9bdc4' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#17191c' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2c2f33' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#232a26' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1e3a2a' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#7fae94' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#34383d' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#24262a' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9aa0a8' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3d3a33' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2f3237' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#16202a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#6f87a0' }] },
];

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
        // The map follows the resolved app appearance (the settings value),
        // never the Android system appearance directly (APP.THEME.001-R25);
        // without this the map defaults to the system interface style.
        userInterfaceStyle={palette.mode}
        customMapStyle={palette.mode === 'dark' ? DARK_MAP_STYLE : undefined}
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
            pinColor="#4285f4"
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
              pinColor={REFERENCE_COLORS.promotedRed}
              image={promotedPinSource}
              zIndex={1}
              onPress={() => onSelectMarker?.(marker)}
            />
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
});
