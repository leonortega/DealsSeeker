import { useEffect, useRef, useState } from 'react';
import { Keyboard, Linking, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { usePreventRemove } from 'expo-router';
import { isRequestAborted } from '../api/client';
import { apiConfig } from '../api/config';
import type { AddOfferRequest, GeoPoint, OfferImageDto, OfferLocationDto } from '../api/types';
import { useAbortableRequest } from '../hooks/useAbortableRequest';
import { useApp } from '../hooks/useApp';
import { useAppStatus } from '../hooks/useAppStatus';
import { useStatusNotice, type StatusAction } from '../hooks/useStatusNotice';
import { registerBackHandler } from '../utils/backHandlers';
import { useReduceMotion } from '../hooks/useReduceMotion';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { motion } from '../theme';
import { HelpSheet } from '../components/HelpSheet';
import { M3eAddOfferScreen, type AddOfferSearchState } from '../m3e/M3eAddOfferScreen.android';
import { addOfferBindings, addOfferFrameId, addOfferMissingParts } from './addOfferBindings';
import { resolveAddOfferAdaptiveFrame } from './adaptiveFrames';
import { announceStatus } from '../utils/announce';
import type { StatusTone } from '../utils/statusNotice';
import { extractCompletedWord, extractWords } from '../utils/format';
import {
  clearAddOfferDraft,
  loadAddOfferDraft,
  saveAddOfferDraft,
  type AddOfferDraftSnapshot,
} from '../utils/storage';
import { getSuggestedTags, maxDraftTags, normalizeTag } from '../utils/tagLexicon';

interface DraftImage {
  previewUri: string | null;
  metadata: OfferImageDto;
}

interface LocationSearchResult {
  label: string;
  position: { lat: number; lng: number };
}

const maxPhotos = 4;
const minAutoTagLength = 3;
const maxTagLength = 40;
const descriptionMaxLength = 500;
const locationQueryMaxLength = 120;
const stepOrder = ['photo', 'place', 'details'] as const;
type AddOfferStep = (typeof stepOrder)[number];

const fallbackMapCenter: GeoPoint = { lat: 0, lng: 0 };

function resolveImagePreviewUri(image: OfferImageDto) {
  const candidate = image.dataUrl?.trim();
  if (!candidate) {
    return null;
  }

  if (/^(data|https?):/iu.test(candidate)) {
    return candidate;
  }

  if (candidate.startsWith('/')) {
    return `${apiConfig.baseUrl}${candidate}`;
  }

  return candidate;
}

function formatSubmitError(error: unknown, fallbackMessage: string) {
  const detail = error instanceof Error ? error.message.trim() : '';
  if (!detail) {
    return fallbackMessage;
  }

  if (detail === fallbackMessage || detail.startsWith(fallbackMessage)) {
    return detail;
  }

  return `${fallbackMessage} ${detail}`;
}

function buildDraftImage(asset: ImagePicker.ImagePickerAsset, order: number): DraftImage | null {
  if (!asset.base64) {
    return null;
  }

  const mimeType = asset.mimeType || 'image/jpeg';
  const dataUrl = `data:${mimeType};base64,${asset.base64}`;
  return {
    previewUri: asset.uri ?? null,
    metadata: {
      source: 'gallery',
      mimeType,
      sizeBytes: asset.fileSize ?? 0,
      width: asset.width || null,
      height: asset.height || null,
      order,
      fileName: asset.fileName ?? null,
      dataUrl,
    },
  };
}

function getLocationSearchResultKey(result: LocationSearchResult) {
  return `${result.label.trim()}-${result.position.lat}-${result.position.lng}`;
}

function dedupeLocationSearchResults(results: LocationSearchResult[]) {
  const seen = new Set<string>();

  return results.filter((result) => {
    const key = getLocationSearchResultKey(result);
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function hasRecoverableDraftContent(draft: AddOfferDraftSnapshot) {
  return (
    draft.images.length > 0 ||
    draft.description.trim().length > 0 ||
    draft.tags.length > 0 ||
    Boolean(draft.locationConfirmed) ||
    (draft.location !== null && draft.location.source !== 'auto')
  );
}

/** The tags whose text a restored draft's description still contains. */
function tagsFoundInText(description: string, tags: string[]) {
  const text = normalizeTag(description);
  return text ? tags.filter((tag) => tag.length > 0 && text.includes(normalizeTag(tag))) : [];
}

function sameErrors(left: Record<string, string>, right: Record<string, string>) {
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) {
    return false;
  }
  return keys.every((key) => left[key] === right[key]);
}

export function AddOfferScreen({ onDismissGuard }: { onDismissGuard?: (guard: () => boolean) => void } = {}) {
  const { api, closeOverlay, openTab, overlayRoute, palette, preferences, t } = useApp();
  const { isPending } = useAppStatus();
  const { width, height } = useWindowDimensions();
  const [images, setImages] = useState<DraftImage[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  // The subset of `tags` the description produced, presented as its own group
  // (ADD.OFFER.DESCRIPTION.TAGS.001-R18).
  const [detectedTags, setDetectedTags] = useState<string[]>([]);
  const [suggestionTags, setSuggestionTags] = useState<string[]>([]);
  const [seedTags, setSeedTags] = useState<string[]>([]);
  const [dismissedTags, setDismissedTags] = useState<string[]>([]);
  const [location, setLocation] = useState<OfferLocationDto | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationResults, setLocationResults] = useState<LocationSearchResult[]>([]);
  const [mapCenter, setMapCenter] = useState<GeoPoint | null>(null);
  const [suggestionsSuppressed, setSuggestionsSuppressed] = useState(true);
  const [activeStep, setActiveStep] = useState<AddOfferStep>('photo');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  // Android M3E states: the denied-camera recovery and the "check these details"
  // frame (APP.M3E.001 `ad_add_photo` / `ad_add_validation`).
  const [cameraDenied, setCameraDenied] = useState(false);
  const [validationVisible, setValidationVisible] = useState(false);
  const [resumeDraft, setResumeDraft] = useState<AddOfferDraftSnapshot | null>(null);
  const [hydrated, setHydrated] = useState(false);
  // The first item a rejected submission points at (ADD.OFFER.UX.001-R11).
  const [focusTarget, setFocusTarget] = useState<'photo' | 'title' | 'description' | 'tags' | 'location' | null>(null);
  const [discardDialog, setDiscardDialog] = useState<'cancel' | 'draft' | null>(null);
  // Set once the user confirmed discarding, so the route may be removed
  // (ADD.OFFER.EXIT.001-R8).
  const [leaveApproved, setLeaveApproved] = useState(false);
  const { pending, pendingLabel, status, statusAction, statusTone, reportPending, reportStatus: reportNotice } =
    useStatusNotice();
  // The values the offer had when its draft loaded, so an update can be undone
  // by resubmitting them (ADD.OFFER.LAYOUT.001-R22).
  const publishedSnapshot = useRef<{ snapshot: AddOfferDraftSnapshot; payload: AddOfferRequest } | null>(null);
  const reduceMotion = useReduceMotion();
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [searchCompleted, setSearchCompleted] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const locationSearchRequest = useAbortableRequest();
  const locationSearchSequence = useRef(0);
  const pinSequence = useRef(0);
  const dismissApproved = useRef(false);
  const tagLimitNotified = useRef(false);
  const touchedFields = useRef<Record<string, boolean>>({});
  const tRef = useRef(t);
  tRef.current = t;

  const isVisible = overlayRoute?.name === 'add-offer';
  const editingOfferId = overlayRoute?.name === 'add-offer' ? overlayRoute.offerId : undefined;
  const hasDraftContent =
    images.length > 0 ||
    title.trim().length > 0 ||
    description.trim().length > 0 ||
    tags.length > 0 ||
    (location !== null && location.source !== 'auto');
  const searchFeedbackVisible = isVisible && !suggestionsSuppressed && locationQuery.trim().length >= 3;
  const isSearching = searchFeedbackVisible && !suggestionsSuppressed && isPending('locations-search');
  // One visible search state for the place step (ADD.OFFER.LOCATION.001-R3).
  const searchState: AddOfferSearchState = !searchFeedbackVisible
    ? 'idle'
    : isSearching
      ? 'searching'
      : searchFailed
        ? 'failed'
        : locationResults.length > 0
          ? 'results'
          : searchCompleted
            ? 'empty'
            : 'idle';
  const tagSuggestions = getSuggestedTags(seedTags, preferences.language).filter(
    (tag) =>
      normalizeTag(tag).length >= minAutoTagLength &&
      !tags.includes(tag) &&
      !dismissedTags.includes(tag)
  );
  const activeStepIndex = stepOrder.indexOf(activeStep);

  function currentSnapshot(): AddOfferDraftSnapshot {
    return {
      title,
      description,
      tags,
      images: images.map((image) => image.metadata),
      location,
      locationQuery,
      locationConfirmed,
      mapCenter,
    };
  }

  function applySnapshot(snapshot: AddOfferDraftSnapshot) {
    setTitle(snapshot.title ?? '');
    setDescription(snapshot.description);
    setTags(snapshot.tags);
    // A restored draft still presents the tags its text contains in the
    // selected group (ADD.OFFER.DESCRIPTION.TAGS.001-R18).
    setDetectedTags(tagsFoundInText(snapshot.description, snapshot.tags));
    setSuggestionTags([]);
    setSeedTags(snapshot.tags);
    setDismissedTags([]);
    setImages(
      snapshot.images.map((image, index) => ({
        previewUri: resolveImagePreviewUri(image),
        metadata: { ...image, order: index },
      }))
    );
    setLocation(snapshot.location);
    setLocationQuery(snapshot.locationQuery ?? snapshot.location?.label ?? '');
    setLocationConfirmed(Boolean(snapshot.locationConfirmed));
    setMapCenter(snapshot.mapCenter ?? snapshot.location?.position ?? null);
    setLocationResults([]);
    setSuggestionsSuppressed(true);
    setActiveStep('photo');
  }

  function resetFields() {
    setImages([]);
    setSelectedImageIndex(0);
    setTitle('');
    setDescription('');
    setTags([]);
    setDetectedTags([]);
    setSuggestionTags([]);
    setSeedTags([]);
    setDismissedTags([]);
    setLocation(null);
    setLocationQuery('');
    setLocationConfirmed(false);
    setLocationResults([]);
    setSuggestionsSuppressed(true);
    setMapCenter(null);
    setFieldErrors({});
    touchedFields.current = {};
    setFocusTarget(null);
    setActiveStep('photo');
  }

  function reportStatus(message: string | null, tone: StatusTone = 'neutral', action: StatusAction | null = null) {
    reportNotice(message, tone, action);
    announceStatus(message);
  }

  // One GPS fetch shared by the opening auto-population and the Place step's
  // Use my location action (ADD.OFFER.LOCATION.001-R28): permission, current
  // position, and a single reverse geocode for its label.
  async function fetchCurrentLocation(): Promise<{ label: string; position: GeoPoint } | null> {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        return null;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.LocationAccuracy.Balanced,
      });
      const reverse = await api.reverseLocation(
        position.coords.latitude,
        position.coords.longitude,
        preferences.language
      );
      return {
        label: reverse?.label || t('offers.currentLocation'),
        position: { lat: position.coords.latitude, lng: position.coords.longitude },
      };
    } catch {
      return null;
    }
  }

  async function useMyLocation() {
    touchedFields.current.location = true;
    reportPending(t('add.locatingLocation'));
    const fetched = await fetchCurrentLocation();
    if (!fetched) {
      reportStatus(t('add.currentLocationUnavailable'), 'error');
      return;
    }
    setLocation({ source: 'manual-confirmed', label: fetched.label, position: fetched.position });
    setLocationConfirmed(true);
    setLocationQuery(fetched.label);
    setMapCenter(fetched.position);
    setSuggestionsSuppressed(true);
    reportStatus(t('add.currentLocationAuto'));
  }

  useEffect(() => {
    if (!isVisible || editingOfferId) {
      setHydrated(true);
      return;
    }

    let active = true;
    setHydrated(false);
    void loadAddOfferDraft()
      .then((snapshot) => {
        if (!active) {
          return;
        }
        if (snapshot && hasRecoverableDraftContent(snapshot)) {
          setResumeDraft(snapshot);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (active) {
          setHydrated(true);
        }
      });

    return () => {
      active = false;
    };
  }, [isVisible, editingOfferId]);

  useEffect(() => {
    if (!isVisible || editingOfferId || !hydrated || resumeDraft || submitted || !hasDraftContent) {
      return;
    }
    void saveAddOfferDraft(currentSnapshot());
  }, [
    isVisible,
    editingOfferId,
    hydrated,
    resumeDraft,
    submitted,
    hasDraftContent,
    title,
    description,
    tags,
    images,
    location,
    locationQuery,
    locationConfirmed,
    mapCenter,
  ]);

  useEffect(() => {
    if (!isVisible) {
      return;
    }
    setFieldErrors((current) => {
      const next = { ...current };
      const invalid: Record<string, boolean> = {
        photo: images.length === 0,
        title: !title.trim(),
        description: !description.trim(),
        tags: tags.length === 0,
        location: !location,
      };
      const messages: Record<string, string> = {
        photo: tRef.current('add.photoRequired'),
        title: tRef.current('add.validationTitle'),
        description: tRef.current('add.validationDescription'),
        tags: tRef.current('add.validationTags'),
        location: tRef.current('add.validationLocation'),
      };
      for (const field of Object.keys(invalid)) {
        if (!touchedFields.current[field] && !(field in current)) {
          continue;
        }
        if (invalid[field]) {
          next[field] = messages[field];
        } else {
          delete next[field];
        }
      }
      return sameErrors(next, current) ? current : next;
    });
  }, [isVisible, images, title, description, tags, location]);

  // System Back is answered in JS through the predictive-back registry (the
  // platform never pops this route directly while the shell intercepts), and
  // the draft guard additionally arms on any programmatic removal
  // (ADD.OFFER.EXIT.001-R8): the confirmation stands until the user chooses,
  // and a created offer (or an approved discard) leaves freely.
  usePreventRemove(isVisible && hasDraftContent && !submitted && !leaveApproved, () => {
    setDiscardDialog((current) => current ?? 'cancel');
  });

  useEffect(() => {
    if (isVisible) {
      dismissApproved.current = false;
      setLeaveApproved(false);
    }
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible || !onDismissGuard) {
      return;
    }

    onDismissGuard(() => {
      if (dismissApproved.current || !hasDraftContent) {
        return true;
      }
      handleCancel();
      return false;
    });
  }, [hasDraftContent, isVisible, onDismissGuard, t]);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    async function loadDraft() {
      reportStatus(null);
      setActiveStep('photo');
      setFieldErrors({});
      touchedFields.current = {};
      setSubmitted(false);
      setLoadFailed(false);

      if (editingOfferId) {
        try {
          const draft = await api.getMyOfferDraft(editingOfferId);
          if (!draft) {
            setLoadFailed(true);
            reportStatus(t('add.loadFailed'), 'error');
            return;
          }

          const draftTags = (draft.tags ?? [])
            .map((tag) => normalizeTag(tag).slice(0, maxTagLength))
            .filter(Boolean)
            .slice(0, maxDraftTags);
          setTitle(draft.title ?? '');
          setDescription(draft.description ?? '');
          setTags(draftTags);
          // A restored draft still presents the tags its text contains in the
          // selected group (ADD.OFFER.DESCRIPTION.TAGS.001-R18).
          setDetectedTags(tagsFoundInText(draft.description ?? '', draftTags));
          setSuggestionTags([]);
          setSeedTags(draftTags);
          setDismissedTags([]);
          setImages(
            (draft.images ?? []).map((image, index) => ({
              previewUri: resolveImagePreviewUri(image),
              metadata: {
                ...image,
                order: index,
              },
            }))
          );
          setLocation(draft.location ?? null);
          setLocationQuery(draft.location?.label ?? '');
          setLocationConfirmed(Boolean(draft.location));
          setSuggestionsSuppressed(true);
          setMapCenter(draft.location?.position ?? fallbackMapCenter);
          publishedSnapshot.current = {
            snapshot: {
              title: draft.title ?? '',
              description: draft.description ?? '',
              tags: draftTags,
              images: (draft.images ?? []).map((image, index) => ({ ...image, order: index })),
              location: draft.location ?? null,
              locationQuery: draft.location?.label ?? '',
              locationConfirmed: Boolean(draft.location),
              mapCenter: draft.location?.position ?? fallbackMapCenter,
            },
            payload: {
              title: (draft.title ?? '').trim(),
              description: (draft.description ?? '').trim(),
              tags: draftTags,
              images: (draft.images ?? []).map((image, index) => ({ ...image, order: index })),
              location: draft.location ?? null,
            },
          };
        } catch {
          setLoadFailed(true);
          reportStatus(t('add.loadFailed'), 'error');
        }

        return;
      }

      publishedSnapshot.current = null;
      setImages([]);
      setTitle('');
      setDescription('');
      setTags([]);
      setDetectedTags([]);
      setSuggestionTags([]);
      setSeedTags([]);
      setDismissedTags([]);
      setLocation(null);
      setLocationQuery('');
      setLocationConfirmed(false);
      setLocationResults([]);
      setSuggestionsSuppressed(true);
      setMapCenter(null);

      // The locating indication stands until the loaded/unavailable outcome
      // replaces it (ADD.OFFER.LOCATION.001-R27). The auto-populated location
      // is presented as-is and submittable (R29), exactly like a chosen one.
      reportPending(t('add.locatingLocation'));
      const fetched = await fetchCurrentLocation();
      if (!fetched) {
        setMapCenter(fallbackMapCenter);
        reportStatus(t('add.currentLocationUnavailable'), 'error');
        return;
      }
      setLocation({
        source: 'auto',
        label: fetched.label,
        position: fetched.position,
      });
      setLocationConfirmed(true);
      setLocationQuery(fetched.label);
      setMapCenter(fetched.position);
      reportStatus(t('add.currentLocationAuto'));
    }

    void loadDraft();
  }, [isVisible, editingOfferId, loadAttempt]);

  useEffect(() => {
    if (!isVisible || suggestionsSuppressed) {
      setSearchCompleted(false);
      setSearchFailed(false);
      return;
    }

    const trimmedQuery = locationQuery.trim();
    if (trimmedQuery.length < 3) {
      setLocationResults([]);
      setSearchCompleted(false);
      setSearchFailed(false);
      return;
    }

    const sequence = locationSearchSequence.current + 1;
    locationSearchSequence.current = sequence;

    const timeoutId = setTimeout(() => {
      const signal = locationSearchRequest.begin();

      void (async () => {
        try {
          const results = await api.searchLocations(trimmedQuery, preferences.language, { signal });
          if (sequence !== locationSearchSequence.current) {
            return;
          }

          const uniqueResults = dedupeLocationSearchResults(results);
          setLocationResults(uniqueResults);
          setSearchCompleted(uniqueResults.length === 0);
          setSearchFailed(false);
        } catch (error) {
          if (isRequestAborted(error) || sequence !== locationSearchSequence.current) {
            return;
          }

          setLocationResults([]);
          setSearchCompleted(false);
          setSearchFailed(true);
          announceStatus(t('add.locationSearchFailed'));
        }
      })();
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      locationSearchRequest.abort();
    };
  }, [isVisible, locationConfirmed, locationQuery, suggestionsSuppressed, searchAttempt]);

  useEffect(() => {
    if (tags.length < maxDraftTags) {
      tagLimitNotified.current = false;
      return;
    }

    if (!tagLimitNotified.current) {
      tagLimitNotified.current = true;
      reportStatus(t('add.tagsLimit'));
    }
  }, [tags.length, t]);

  function handleCancel() {
    if (discardDialog) {
      return;
    }

    if (!hasDraftContent) {
      closeOverlay();
      return;
    }

    setDiscardDialog('cancel');
  }

  // System Back acts as Cancel while this view is visible (ADD.OFFER.EXIT.001-R8):
  // the shell registry runs this handler before its own fallback because it is
  // registered after the shell's.
  useEffect(() => {
    if (!isVisible) {
      return;
    }

    return registerBackHandler(() => {
      handleCancel();
      return true;
    });
  }, [isVisible, discardDialog, hasDraftContent]);

  function confirmDiscard() {
    const target = discardDialog;
    setDiscardDialog(null);

    if (target === 'cancel') {
      dismissApproved.current = true;
      setLeaveApproved(true);
      void clearAddOfferDraft();
      closeOverlay();
      return;
    }

    if (target === 'draft') {
      void clearAddOfferDraft();
      resetFields();
      setResumeDraft(null);
      reportStatus(null);
    }
  }

  function resumeRetainedDraft() {
    if (!resumeDraft) {
      return;
    }
    applySnapshot(resumeDraft);
    touchedFields.current = {};
    setFieldErrors({});
    setResumeDraft(null);
    reportStatus(t('add.draftRestored'), 'success');
  }

  function discardRetainedDraft() {
    if (!resumeDraft || discardDialog) {
      return;
    }
    setDiscardDialog('draft');
  }

  function handleRetryLoad() {
    setLoadFailed(false);
    setLoadAttempt((current) => current + 1);
  }

  function handleRetrySearch() {
    setSearchFailed(false);
    setSearchAttempt((current) => current + 1);
  }

  function selectLocation(result: LocationSearchResult) {
    touchedFields.current.location = true;
    // A fixed-canvas step cannot scroll above the keyboard, so the search closes
    // with the choice and the location actions become reachable (APP.M3E.001-R2).
    Keyboard.dismiss();
    setLocation({
      source: 'search',
      label: result.label,
      position: result.position,
    });
    setLocationQuery(result.label);
    setLocationConfirmed(true);
    setLocationResults([]);
    setSuggestionsSuppressed(true);
    setMapCenter(result.position);
    reportStatus(t('add.locationSelected'));
  }

  // The address row's pencil: editing means searching again from the input.
  function editLocation() {
    setFocusTarget('location');
    setSuggestionsSuppressed(false);
  }

  function changeLocationQuery(value: string) {
    touchedFields.current.location = true;
    setFocusTarget(null);
    setLocationQuery(value);
    setSuggestionsSuppressed(false);
  }

  function handleMapDragEnd(point: GeoPoint) {
    const current = location?.position;
    if (
      current &&
      Math.abs(current.lat - point.lat) < 0.000001 &&
      Math.abs(current.lng - point.lng) < 0.000001
    ) {
      return;
    }

    void handleMapTap(point);
  }

  async function handleMapTap(point: GeoPoint) {
    touchedFields.current.location = true;
    const sequence = pinSequence.current + 1;
    pinSequence.current = sequence;

    const fallbackLabel = t('add.pinnedLocation');
    const position = { lat: point.lat, lng: point.lng };

    setLocationConfirmed(true);
    setLocation({ source: 'map', label: fallbackLabel, position });
    setLocationQuery(fallbackLabel);
    setLocationResults([]);
    setSuggestionsSuppressed(true);
    reportStatus(t('add.mapPinSelected'));

    try {
      const reverse = await api.reverseLocation(position.lat, position.lng, preferences.language);
      if (sequence !== pinSequence.current) {
        return;
      }

      const label = reverse?.label?.trim() || '';
      setLocation({ source: 'map', label: label || fallbackLabel, position });
      setLocationQuery(label || fallbackLabel);
    } catch {
      if (sequence !== pinSequence.current) {
        return;
      }

      reportStatus(t('add.mapPinAddressUnavailable'), 'error');
    }
  }

  function addTag(value: string, source: 'description' | 'manual' | 'suggestion' = 'description') {
    touchedFields.current.tags = true;
    const normalized = normalizeTag(value).slice(0, maxTagLength);
    if (!normalized || (source !== 'manual' && dismissedTags.includes(normalized)) || tags.includes(normalized)) {
      return;
    }

    if (tags.length >= maxDraftTags) {
      if (source === 'suggestion') {
        return;
      }

      const evicted = [...suggestionTags].reverse().find((tag) => tags.includes(tag));
      if (!evicted) {
        return;
      }

      setTags((current) => [...current.filter((tag) => tag !== evicted), normalized]);
      setSuggestionTags((current) => current.filter((tag) => tag !== evicted));
    } else {
      setTags((current) =>
        current.includes(normalized) || current.length >= maxDraftTags ? current : [...current, normalized]
      );
      if (source === 'suggestion') {
        setSuggestionTags((current) => (current.includes(normalized) ? current : [...current, normalized]));
      }
    }

    if (source !== 'suggestion') {
      setSeedTags((current) => (current.includes(normalized) ? current : [...current, normalized]));
    }
    if (source === 'description') {
      setDetectedTags((current) => (current.includes(normalized) ? current : [...current, normalized]));
    }
    if (source === 'manual') {
      setDismissedTags((current) => current.filter((item) => item !== normalized));
    }
  }

  function removeTag(tag: string) {
    touchedFields.current.tags = true;
    setTags((current) => current.filter((item) => item !== tag));
    setDetectedTags((current) => current.filter((item) => item !== tag));
    setSuggestionTags((current) => current.filter((item) => item !== tag));
    setSeedTags((current) => current.filter((item) => item !== tag));
    setDismissedTags((current) => (current.includes(tag) ? current : [...current, tag]));
  }

  function getFinalWordTag() {
    const lastWord = extractWords(description).at(-1);
    if (!lastWord) {
      return null;
    }

    const normalized = normalizeTag(lastWord).slice(0, maxTagLength);
    if (normalized.length < minAutoTagLength || dismissedTags.includes(normalized)) {
      return null;
    }

    return normalized;
  }

  function commitFinalWordTag() {
    const finalTag = getFinalWordTag();
    if (finalTag) {
      addTag(finalTag);
    }
  }

  function changeDescription(value: string) {
    const next = value.slice(0, descriptionMaxLength);
    touchedFields.current.description = true;
    setFocusTarget(null);
    setDescription(next);
    if (!next.trim()) {
      setTags([]);
      setDetectedTags([]);
      setSuggestionTags([]);
      setSeedTags([]);
      setDismissedTags([]);
      return;
    }

    const completedWord = extractCompletedWord(next);
    if (completedWord) {
      const normalized = normalizeTag(completedWord);
      if (normalized.length >= minAutoTagLength) {
        addTag(normalized);
      }
      return;
    }

    const lastWord = extractWords(next).at(-1);
    if (lastWord && /[^\p{L}\p{Nd}]$/u.test(lastWord)) {
      const normalized = normalizeTag(lastWord);
      if (normalized.length >= minAutoTagLength) {
        addTag(normalized);
      }
    }
  }

  function blurDescription() {
    commitFinalWordTag();
  }

  async function pickFromCamera() {
    if (images.length >= maxPhotos) {
      reportStatus(t('add.maxPhotos'), 'error');
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      // The gallery path stays open; Android shows the denied state (ADD.OFFER.IMAGE.001-R2).
      setCameraDenied(true);
      reportStatus(t('add.cameraDenied'), 'error');
      return;
    }
    setCameraDenied(false);

    const result = await ImagePicker.launchCameraAsync({
      base64: true,
      mediaTypes: ['images'],
      quality: 0.5,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    const built = buildDraftImage(result.assets[0], images.length);
    if (!built) {
      reportStatus(t('add.imageError'), 'error');
      return;
    }

    touchedFields.current.photo = true;
    setImages((current) => [...current, built]);
    setSelectedImageIndex(images.length);
    if (images.length + 1 >= maxPhotos) {
      reportStatus(t('add.maxPhotos'));
    }
  }

  async function pickFromGallery() {
    if (images.length >= maxPhotos) {
      reportStatus(t('add.maxPhotos'), 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      base64: true,
      mediaTypes: ['images'],
      orderedSelection: true,
      quality: 0.5,
      selectionLimit: maxPhotos - images.length,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    const nextImages = result.assets
      .map((asset, index) => buildDraftImage(asset, images.length + index))
      .filter(Boolean) as DraftImage[];

    if (nextImages.length === 0) {
      reportStatus(t('add.imageError'), 'error');
      return;
    }

    touchedFields.current.photo = true;
    setImages((current) => [...current, ...nextImages]);
    setSelectedImageIndex(images.length);
    if (images.length + nextImages.length >= maxPhotos) {
      reportStatus(t('add.maxPhotos'));
    }
  }

  function moveImage(delta: number) {
    setImages((current) => {
      const index = selectedImageIndex;
      const target = index + delta;
      if (index < 0 || index >= current.length || target < 0 || target >= current.length) {
        return current;
      }

      const next = current.slice();
      [next[index], next[target]] = [next[target], next[index]];
      setSelectedImageIndex(target);
      return next.map((image, order) => ({
        ...image,
        metadata: { ...image.metadata, order },
      }));
    });
  }

  function removeCurrentImage() {
    touchedFields.current.photo = true;
    setImages((current) => {
      const next = current.filter((_, index) => index !== selectedImageIndex);
      const nextIndex = Math.max(0, Math.min(selectedImageIndex, next.length - 1));
      setSelectedImageIndex(nextIndex);
      return next.map((image, order) => ({
        ...image,
        metadata: { ...image.metadata, order },
      }));
    });
  }

  function removeImageAt(index: number) {
    touchedFields.current.photo = true;
    const nextCount = images.length - 1;
    setImages((current) =>
      current
        .filter((_, itemIndex) => itemIndex !== index)
        .map((image, order) => ({ ...image, metadata: { ...image.metadata, order } }))
    );
    setSelectedImageIndex((current) =>
      nextCount <= 0 ? 0 : Math.min(current > index ? current - 1 : current, nextCount - 1)
    );
  }

  function reorderImages(from: number, to: number) {
    touchedFields.current.photo = true;
    setImages((current) => {
      if (from < 0 || from >= current.length || to < 0 || to >= current.length) {
        return current;
      }
      const next = current.slice();
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next.map((image, order) => ({ ...image, metadata: { ...image.metadata, order } }));
    });
    setSelectedImageIndex(to);
  }

  function validate(currentTags: string[] = tags) {
    const errors: Record<string, string> = {};
    if (images.length === 0) {
      errors.photo = t('add.photoRequired');
    }
    if (!title.trim()) {
      errors.title = t('add.validationTitle');
    }
    if (!description.trim()) {
      errors.description = t('add.validationDescription');
    }
    if (currentTags.length === 0) {
      errors.tags = t('add.validationTags');
    }
    if (!location) {
      errors.location = t('add.validationLocation');
    }

    touchedFields.current = { photo: true, title: true, description: true, tags: true, location: true };
    setFieldErrors(errors);
    const firstInvalid =
      activeStep === 'photo'
        ? 'photo'
        : activeStep === 'place'
          ? 'location'
          : errors.title
            ? 'title'
            : errors.description
              ? 'description'
              : 'tags';
    const firstMessage = errors[firstInvalid];
    setFocusTarget(firstMessage ? firstInvalid : null);
    if (firstMessage) {
      announceStatus(firstMessage);
    }
    return Object.keys(errors).length === 0;
  }

  async function submit() {
    const finalTag = getFinalWordTag();
    const submittedTags =
      finalTag && !tags.includes(finalTag) && tags.length < maxDraftTags ? [...tags, finalTag] : tags;
    if (!validate(submittedTags)) {
      // The design explains the missing content in its own frame (add_add_validation).
      setValidationVisible(true);
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      tags: submittedTags,
      images: images.map((image, order) => ({
        ...image.metadata,
        order,
      })),
      location,
    };

    if (editingOfferId) {
      try {
        await api.updateOffer(editingOfferId, payload);
      } catch (error) {
        reportStatus(formatSubmitError(error, t('add.updateFailed')), 'error');
        return;
      }

      void clearAddOfferDraft();
      const previous = publishedSnapshot.current;
      reportStatus(
        t('add.updated'),
        'success',
        previous
          ? {
              label: t('common.undo'),
              onPress: () => {
                void (async () => {
                  try {
                    await api.updateOffer(editingOfferId, previous.payload);
                  } catch {
                    reportStatus(t('add.updateFailed'), 'error');
                    return;
                  }
                  applySnapshot(previous.snapshot);
                  setSubmitted(false);
                  reportStatus(t('add.updatedUndone'));
                })();
              },
            }
          : null
      );
      setSubmitted(true);
      return;
    }

    let createdOfferId: string | undefined;
    try {
      const created = await api.createOffer(payload);
      createdOfferId = created.offerId;
    } catch (error) {
      reportStatus(formatSubmitError(error, t('add.createFailed')), 'error');
      return;
    }

    void clearAddOfferDraft();
    reportStatus(
      t('add.created'),
      'success',
      createdOfferId
        ? {
            label: t('common.undo'),
            onPress: () => {
              void (async () => {
                const result = await api.deleteOffer(createdOfferId);
                if (!result.success) {
                  reportStatus(t('add.createFailed'), 'error');
                  return;
                }
                setSubmitted(false);
                reportStatus(t('add.createdUndone'));
              })();
            },
          }
        : null
    );
    setSubmitted(true);
  }

  function goBackStep() {
    if (activeStepIndex === 0) {
      handleCancel();
      return;
    }
    setActiveStep((current) => stepOrder[Math.max(0, stepOrder.indexOf(current) - 1)]);
  }

  function goNextStep() {
    Keyboard.dismiss();
    setActiveStep((current) =>
      stepOrder[Math.min(stepOrder.length - 1, stepOrder.indexOf(current) + 1)]
    );
  }

  if (!isVisible) {
    return null;
  }

  // APP.M3E.001 A1-A11: the Android Add Offer view draws the approved frames;
  // the frame/data mapping lives in `addOfferBindings` (testable without Compose).
  const missing = addOfferMissingParts(t, {
    hasImage: images.length > 0,
    hasTitle: Boolean(title.trim()),
    hasDescription: Boolean(description.trim()),
    hasTag: tags.length > 0,
    hasLocation: Boolean(location),
  });
  const baseFrameId = addOfferFrameId({
    step: activeStep,
    editing: Boolean(editingOfferId),
    created: submitted,
    validationVisible: validationVisible && missing.length > 0,
    imageCount: images.length,
    cameraDenied,
    loadFailed,
  });
  // APP.M3E.001 D3: the wide viewport has its own place-step presentation.
  const frameId =
    resolveAddOfferAdaptiveFrame({ width, height, step: activeStep }) ?? baseFrameId;
  const bindings = addOfferBindings({
    t,
    frameId,
    step: activeStep,
    stepIndex: activeStepIndex,
    stepCount: stepOrder.length,
    images: images.map((image, index) => ({
      uri: image.previewUri ?? null,
      label: `${t('add.step.photo')} ${index + 1} ${t('add.ofWord')} ${maxPhotos}${
        index === selectedImageIndex ? `, ${t('add.selected')}` : ''
      }`,
    })),
    selectedImageIndex,
    maxPhotos,
    cameraDenied,
    locationQuery,
    locationLabel: location?.label ?? null,
    locationConfirmed,
    hasLocation: Boolean(location),
    photoError: Boolean(fieldErrors.photo),
    tagError: fieldErrors.tags ?? null,
    // The location message replaces the label only while it must be acted on:
    // nothing is pinned yet, or a rejected submission points at this field.
    locationError: Boolean(fieldErrors.location) && (!location || focusTarget === 'location'),
    focusTarget,
    description,
    descriptionMaxLength,
    tagCount: tags.length,
    suggestions: tagSuggestions,
    detectedTags,
    editing: Boolean(editingOfferId),
    loadFailed,
    missing,
    actions: {
      takePhoto: () => void pickFromCamera(),
      chooseFromGallery: () => void pickFromGallery(),
      cancel: handleCancel,
      next: goNextStep,
      back: goBackStep,
      moveLeft: () => moveImage(-1),
      moveRight: () => moveImage(1),
      removeImage: removeCurrentImage,
      selectImage: setSelectedImageIndex,
      changeLocationQuery,
      useMyLocation: () => void useMyLocation(),
      editLocation,
      publish: () => void submit(),
      fixDetails: () => {
        // "Fix details" returns to the step of the first missing part, whose own
        // field then carries the message and takes focus (ADD.OFFER.UX.001-R2/R11).
        const first = missing[0]?.key;
        setValidationVisible(false);
        setActiveStep(first === 'photo' ? 'photo' : first === 'location' ? 'place' : 'details');
      },
      saveChanges: () => void submit(),
      viewOffer: () => {
        closeOverlay();
        openTab('offers');
      },
      done: () => {
        closeOverlay();
        if (editingOfferId) {
          openTab('account');
        }
      },
      retryLoad: handleRetryLoad,
      addTag: (tag) => addTag(tag, 'suggestion'),
      removeTag,
      openSettings: () => void Linking.openSettings(),
    },
  });

  // The completion frame and the failed-load frame state the outcome themselves,
  // so the transient status band stays out of their way (APP.M3E.001-R9). A
  // pending indication (the locating notice) stands in the same band until
  // its outcome replaces it, as in Favorites.
  const visibleStatus = submitted || loadFailed ? (statusAction ? status : null) : pending ? pendingLabel : status;

  return (
    <>
      {/* A step change cross-fades instead of cutting (APP.M3E.001-R13);
          reduced motion presents without animation. */}
      <Animated.View
        key={frameId}
        entering={reduceMotion ? undefined : FadeIn.duration(motion.duration.fade).easing(Easing.bezier(...motion.easing.emphasized))}
        style={{ flex: 1 }}
      >
      <M3eAddOfferScreen
        bindings={bindings}
        description={description}
        descriptionError={Boolean(fieldErrors.description)}
        title={title}
        titleError={Boolean(fieldErrors.title)}
        onTitleChange={(value) => {
          touchedFields.current.title = true;
          setTitle(value.slice(0, 80));
        }}
        onEditLocation={editLocation}
        descriptionMaxLength={descriptionMaxLength}
        dialog={discardDialog ? 'discard' : resumeDraft ? 'resume' : null}
        focusTarget={focusTarget}
        frameId={frameId}
        location={location}
        locationResults={locationResults}
        mapCenter={mapCenter}
        onAddSuggestion={(tag) => addTag(tag, 'suggestion')}
        onChooseFromGallery={() => void pickFromGallery()}
        onCommitTag={(value) => addTag(value, 'manual')}
        onDescriptionBlur={blurDescription}
        onDescriptionChange={changeDescription}
        onDialogConfirm={() => {
          if (discardDialog) {
            confirmDiscard();
            return;
          }
          resumeRetainedDraft();
        }}
        onDialogDismiss={() => {
          if (discardDialog) {
            setDiscardDialog(null);
            return;
          }
          discardRetainedDraft();
        }}
        onMapDragEnd={(point) => void handleMapDragEnd(point)}
        onMapTap={(point) => void handleMapTap(point)}
        onOpenHelp={() => setHelpVisible(true)}
        onRemoveTag={removeTag}
        onRetrySearch={handleRetrySearch}
        onSelectLocation={selectLocation}
        onTakePhoto={() => void pickFromCamera()}
        palette={palette}
        photoUri={images[0]?.previewUri ?? null}
        photoImages={images.map((image, index) => ({
          uri: image.previewUri ?? image.metadata.dataUrl ?? '',
          label: `${t('add.step.photo')} ${index + 1} ${t('add.ofWord')} ${maxPhotos}`,
        }))}
        selectedImageIndex={selectedImageIndex}
        suggestions={tagSuggestions}
        maxPhotos={maxPhotos}
        onSelectImage={setSelectedImageIndex}
        onRemoveImageAt={removeImageAt}
        onReorderImages={reorderImages}
        searchState={searchState}
        status={visibleStatus}
        statusIsError={statusTone === 'error'}
        statusActionLabel={statusAction?.label}
        onStatusAction={statusAction?.onPress}
        tagError={fieldErrors.tags ?? null}
        tags={tags}
        t={t}
      />
      </Animated.View>
      <HelpSheet onClose={() => setHelpVisible(false)} topic="help.contribute" visible={helpVisible} />
    </>
  );
}
