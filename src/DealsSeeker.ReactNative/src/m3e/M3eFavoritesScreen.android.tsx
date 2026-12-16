/**
 * APP.M3E.001 `sh_favorites` / `sh_fav_empty` (H2/H3 · Favorites) for Android.
 *
 * The saved-offers destination draws the designed frames; the frame/data
 * mapping lives in `favoritesBindings` (testable without Compose or a device).
 * This view owns the non-designed pieces: the scrolling standard-card band
 * with its scroll-edge pills (OFFERS.FAVORITES.001-R21, the `of_map`
 * precedent) and, on the empty state, the reference illustrations and texts
 * (OFFERS.FAVORITES.001-R20). Saved offers are removed by selecting a card
 * and invoking the frame's Remove favorite action (R7); directions come from
 * the offer detail in the Offers views (R8).
 */
import { useRef, useState } from 'react';
import { Image as RNImage, View } from 'react-native';
import { onGloballyPositioned } from '@expo/ui/jetpack-compose/modifiers';
import { OfferItemDto } from '../api/types';
import type { Palette } from '../utils/theme';
import type { HelpTopic } from '../utils/helpTopics';
import { M3eFrame, type M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  Image,
  M3eSnackbar,
  M3eText,
  M3E_SHAPE,
  M3E_SPACE,
  Row,
  Surface,
  background,
  fillMaxSize,
  fillMaxWidth,
  height,
  m3eShape,
  padding,
  verticalScroll,
  weight,
} from './kit.android';
import { ListEdgeIndicator, OfferMapCard } from './OfferMapCard.android';
import {
  artUriForMode,
  favBagDarkUri,
  favBagUri,
  favHeartDarkUri,
  favHeartUri,
  mapBackdropUriFor,
  referenceBackdropStyle,
  referenceColorsForMode,
  referencePalette,
} from './referenceDesign';
import {
  favoritesFrame,
  favoritesNoPositionFrame,
  type FavoritesStatusNotice,
} from '../screens/favoritesBindings';
import { stateHeroExtras } from './stateHero';

/** The saved-list band: standard offer cards below the panel header, above the remove action. */
const LIST_BAND = { x: 16, y: 100, width: 380, height: 560 };
/** Trailing scroll space so the last card clears the remove action and status surface. */
const LIST_BOTTOM_PADDING = 110;
/** Skeleton card height while loading, matching the `st_loading_map` placeholder cards. */
const SKELETON_CARD_HEIGHT = 104;

interface ListLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface M3eFavoritesScreenProps {
  offers: OfferItemDto[];
  palette: Palette;
  t: (key: string) => string;
  selectedOfferId: string | null;
  notice?: FavoritesStatusNotice;
  /** True while this visit's saved set loads; skeleton cards stand in for the list (OFFERS.FAVORITES.001-R22). */
  loading?: boolean;
  /** True when this visit's load failed; the error frame stands in for the list (R23). */
  loadFailed?: boolean;
  locationUnavailable?: boolean;
  onBrowseOffers: () => void;
  onRetryLoad: () => void;
  onDirections: (offer: OfferItemDto) => void;
  onOpenDetail: (offer: OfferItemDto) => void;
  onOpenHelp: (topic?: HelpTopic) => void;
  onRetryLocation: () => void;
  onToggleSelection: (offerId: string) => void;
  onRemoveSelected: () => void;
}

export function M3eFavoritesScreen({
  offers,
  palette,
  t,
  selectedOfferId,
  notice,
  loading = false,
  loadFailed = false,
  locationUnavailable = false,
  onBrowseOffers,
  onRetryLoad,
  onDirections,
  onOpenDetail,
  onOpenHelp,
  onRetryLocation,
  onToggleSelection,
  onRemoveSelected,
}: M3eFavoritesScreenProps) {

  const frame = locationUnavailable
    ? favoritesNoPositionFrame({
        actions: {
          browseOffers: onBrowseOffers,
          openHelp: onOpenHelp,
          removeSelected: onRemoveSelected,
          retryLoad: onRetryLoad,
          retryLocation: onRetryLocation,
          toggleSelection: onToggleSelection,
        },
        notice,
        offers,
        selectedOfferId,
        t,
      })
    : favoritesFrame({
        actions: {
          browseOffers: onBrowseOffers,
          openHelp: onOpenHelp,
          removeSelected: onRemoveSelected,
          retryLoad: onRetryLoad,
          retryLocation: onRetryLocation,
          toggleSelection: onToggleSelection,
        },
        loadFailed,
        loading,
        notice,
        offers,
        selectedOfferId,
        t,
      });

  // The saved list scrolls inside its band as standard offer cards, with
  // scroll-edge indicator pills whenever offers continue past the band
  // (OFFERS.FAVORITES.001-R21, the map-list precedent).
  const listViewport = useRef<ListLayout | undefined>(undefined);
  const listContent = useRef<ListLayout | undefined>(undefined);
  const [listEdges, setListEdges] = useState({ above: false, below: false });

  function syncListEdges() {
    const viewport = listViewport.current;
    const content = listContent.current;
    const above = !!viewport && !!content && content.y < viewport.y - 1;
    const below =
      !!viewport &&
      !!content &&
      content.y + content.height - LIST_BOTTOM_PADDING > viewport.y + viewport.height + 1;
    setListEdges((previous) =>
      previous.above === above && previous.below === below ? previous : { above, below }
    );
  }
  const isEmpty = frame.frameId === 'sh_fav_empty';
  const isError = frame.frameId === 'sh_fav_error';
  // The list state shares the empty state's authored backdrop colors, without
  // its illustrations (OFFERS.FAVORITES.001-R21).
  const showBackdrop = isEmpty || isError || frame.frameId === 'sh_favorites';
  // The empty and error states present the approved reference design (APP.M3E.001-R11/R14):
  // authored backdrop and illustrations over the reference palette.
  const surfacePalette: Palette = isEmpty || isError ? referencePalette(palette) : palette;
  const refColors = referenceColorsForMode(surfacePalette.mode);
  const extras: M3eFrameExtra[] = [];
  if (isEmpty) {
    extras.push(
      {
        id: 'sh_fav_empty:hero-heart',
        x: 86,
        y: 104,
        width: 240,
        height: 140,
        render: () => (
          <Image source={{ uri: artUriForMode(palette.mode, favHeartUri, favHeartDarkUri) }} contentScale="fit" modifiers={[fillMaxSize()]} />
        ),
      },
      {
        id: 'sh_fav_empty:heading',
        x: 16,
        y: 252,
        width: 380,
        height: 76,
        render: () => (
          <Column verticalArrangement={{ spacedBy: 8 }}>
            <Box contentAlignment="center" modifiers={[fillMaxWidth()]}>
              <M3eText size={24} bold color={refColors.ink}>
                {t('favorites.emptyTitle')}
              </M3eText>
            </Box>
            <Box contentAlignment="center" modifiers={[fillMaxWidth()]}>
              <M3eText size={14} color={refColors.inkMuted} align="center">
                {t('favorites.emptyHint')}
              </M3eText>
            </Box>
          </Column>
        ),
      },
      {
        id: 'sh_fav_empty:divider',
        x: 16,
        y: 512,
        width: 380,
        height: 24,
        render: () => (
          <Row
            modifiers={[fillMaxWidth(), height(24)]}
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: 12 }}
          >
            <Box modifiers={[weight(1), height(1), background(refColors.line)]} />
            <M3eText size={13} color={refColors.inkMuted}>
              {t('favorites.keepExploring')}
            </M3eText>
            <Box modifiers={[weight(1), height(1), background(refColors.line)]} />
          </Row>
        ),
      },
      {
        id: 'sh_fav_empty:hero-bag',
        x: 96,
        y: 548,
        width: 220,
        height: 128,
        render: () => (
          <Image source={{ uri: artUriForMode(palette.mode, favBagUri, favBagDarkUri) }} contentScale="fit" modifiers={[fillMaxSize()]} />
        ),
      },
      {
        id: 'sh_fav_empty:discover',
        x: 46,
        y: 688,
        width: 320,
        height: 48,
        render: () => (
          <Box contentAlignment="center" modifiers={[fillMaxWidth()]}>
            <M3eText size={15} color={refColors.inkMuted} align="center">
              {t('favorites.discoverHint')}
            </M3eText>
          </Box>
        ),
      }
    );
  }
  if (isError) {
    extras.push(
      ...stateHeroExtras('sh_fav_error', {
        title: t('favorites.loadFailedTitle'),
        hints: [t('favorites.loadFailedHint')],
      }, palette.mode)
    );
  }
  if (frame.frameId === 'sh_favorites') {
    extras.push({
      id: 'sh_favorites:list-band',
      ...LIST_BAND,
      render: () => (
        <Box
          modifiers={[
            fillMaxSize(),
            onGloballyPositioned((layout) => {
              listViewport.current = layout;
              syncListEdges();
            }),
          ]}
        >
          <Column
            modifiers={[
              verticalScroll(),
              padding(0, 0, 0, LIST_BOTTOM_PADDING),
              onGloballyPositioned((layout) => {
                listContent.current = layout;
                syncListEdges();
              }),
            ]}
          >
            {loading && offers.length === 0
              ? // Skeleton placeholders where the saved cards will stand (R22),
                // in place of the empty state, until the load settles.
                [0, 1].map((slot) => (
                  <Box key={slot} modifiers={[padding(0, 0, 0, M3E_SPACE.sm)]}>
                    <Surface
                      color={palette.panelAlt}
                      shape={m3eShape(M3E_SHAPE.card)}
                      modifiers={[fillMaxWidth(), height(SKELETON_CARD_HEIGHT)]}
                    />
                  </Box>
                ))
              : offers.map((offer, index) => (
              <Box key={offer.offerId} modifiers={[padding(0, 0, 0, M3E_SPACE.sm)]}>
                <OfferMapCard
                  offer={offer}
                  index={index}
                  palette={palette}
                  t={t}
                  selected={selectedOfferId === offer.offerId}
                  testIDPrefix="m3e-favorites-row"
                  onPress={() => onToggleSelection(offer.offerId)}
                  trailingIcon="directions"
                  trailingLabel={t('offers.action.directions')}
                  onTrailing={() => onDirections(offer)}
                  secondaryTrailingIcon="visibility"
                  secondaryTrailingLabel={t('offers.action.viewDetail')}
                  onSecondaryTrailing={() => onOpenDetail(offer)}
                />
              </Box>
            ))}
          </Column>
          {listEdges.above ? <ListEdgeIndicator direction="up" palette={palette} testIDPrefix="sh_favorites" /> : null}
          {listEdges.below ? <ListEdgeIndicator direction="down" palette={palette} testIDPrefix="sh_favorites" /> : null}
        </Box>
      ),
    });
  }
  if (frame.frameId === 'sh_fav_empty' && notice) {
    // The empty frame does not draw the status surface, but the removal status
    // with its single undo (OFFERS.FAVORITES.001-R12) is required; it stays
    // available at the designed snackbar position (APP.M3E.001-R9).
    extras.push({
      id: 'sh_fav_empty:notice',
      x: 34,
      y: 758,
      width: 344,
      height: 48,
      zIndex: 2,
      render: () => (
        <M3eSnackbar
          action={notice.actionLabel}
          containerColor={palette.inverseSurface}
          contentColor={palette.inverseOnSurface}
          message={notice.message}
          onAction={notice.onAction}
          testID="m3e-fav-empty-notice"
        />
      ),
    });
  }

  return (
    <View style={{ flex: 1 }} testID="m3e-favorites">
      {showBackdrop ? (
        <RNImage
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          source={{ uri: mapBackdropUriFor(surfacePalette.mode) }}
          resizeMode="stretch"
          style={referenceBackdropStyle}
        />
      ) : null}
      <M3eFrame
        bindings={frame.bindings}
        canvasBackground={showBackdrop ? 'transparent' : undefined}
        extras={extras}
        footer="native"
        frameId={frame.frameId}
        palette={surfacePalette}
        testID={`m3e-screen-${frame.frameId}`}
      />
    </View>
  );
}