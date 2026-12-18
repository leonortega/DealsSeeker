/**
 * The offer detail page: header actions, inline photo gallery, information,
 * cards, comments preview and pinned directions, composed from the M3E kit
 * (OFFERS.DETAIL.ACTIONS.001, OFFERS.PHOTOS.CAROUSEL.001).
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { OfferCommentDto, OfferItemDto } from '../../../src/DealsSeeker.ReactNative/src/api/types';
import { M3eOfferDetail } from '../../../src/DealsSeeker.ReactNative/src/m3e/M3eOfferDetail.android';
import type { Palette } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

const palette: Palette = {
  mode: 'light',
  background: '#fffdf8',
  backgroundRaised: '#f3ead9',
  panel: '#fff9f0',
  panelAlt: '#e6f0e6',
  card: '#ffffff',
  border: '#d7c9b5',
  ink: '#1f3128',
  inkMuted: '#5f6d63',
  accent: '#b85c38',
  accentMuted: '#f2d5c8',
  accentText: '#8a5a00',
  onAccent: '#ffffff',
  onDanger: '#ffffff',
  footerActive: '#5c3525',
  highlight: '#f0b447',
  onHighlight: '#1d3126',
  success: '#2e7d52',
  danger: '#a33a32',
  shadow: 'rgba(40, 28, 18, 0.16)',
  overlay: 'rgba(22, 30, 28, 0.52)',
  backdrop: '#1b2f28',
  inverseSurface: '#392e2b',
  inverseOnSurface: '#ffede7',
};

const offer: OfferItemDto = {
  offerId: 'o1',
  businessId: 'b1',
  businessName: 'Cafe',
  description: 'A long offer description that explains the whole deal in detail',
  tags: ['tacos', 'happy-hour'],
  imageUrl: 'https://example.test/1.jpg',
  imageUrls: ['https://example.test/1.jpg', 'https://example.test/2.jpg'],
  isActive: true,
  isPromoted: false,
  isReported: false,
  isFavorite: false,
  relevanceScore: 1,
  matchStrategies: [],
  distanceMeters: 100,
  hasCurrentUserVoted: false,
  positiveAvailabilityCount: 24,
  negativeAvailabilityCount: 3,
  location: { lat: 40.7, lng: -74 },
};

const comment: OfferCommentDto = {
  commentId: 'c1',
  offerId: 'o1',
  userId: 'u1',
  displayName: 'Maria G.',
  avatarId: 'cat',
  body: 'Great place, highly recommended!',
  createdAtUtc: new Date().toISOString(),
};

async function renderDetail(overrides: Partial<Parameters<typeof M3eOfferDetail>[0]> = {}) {
  const props = {
    offer,
    palette,
    t: (key: string) => key,
    onClose: jest.fn(),
    onFavorite: jest.fn(),
    onVote: jest.fn(),
    onReport: jest.fn(),
    onDirections: jest.fn(),
    onComments: jest.fn(),
    ...overrides,
  };
  const result = await render(<M3eOfferDetail {...props} />);
  return { props, result };
}

describe('M3eOfferDetail', () => {
  it('renders the offer information, cards and pinned directions', async () => {
    const { props } = await renderDetail();
    await screen.findByText('offers.action.directions');

    expect(screen.getByText('A long offer description that explains the whole deal in detail')).toBeTruthy();
    expect(screen.getByText('100 m · Cafe')).toBeTruthy();
    expect(screen.getByText('#tacos')).toBeTruthy();
    expect(screen.getByText('#happy-hour')).toBeTruthy();
    expect(screen.getByText('offers.availableNow')).toBeTruthy();
    expect(screen.getByText('add.description')).toBeTruthy();
    expect(screen.getByText('comments.title')).toBeTruthy();
    expect(screen.getByTestId('m3e-detail-vote-up')).toBeTruthy();
    // The Report label stays on one line (EN "Report", ES "Reportar").
    expect(screen.getByText('offers.action.report').props.maxLines).toBe(1);

    // The image is inert: no coordinates are rendered anywhere.
    expect(screen.queryByText(/40\.7/)).toBeNull();
    expect(screen.queryByText(/-74/)).toBeNull();

    fireEvent.press(screen.getByTestId('m3e-detail-directions'));
    expect(props.onDirections).toHaveBeenCalledWith(offer);
  });

  it('pages the inline gallery without opening a viewer', async () => {
    await renderDetail();
    await screen.findByText('1/2');

    const before = screen.getByText('1/2');
    expect(before).toBeTruthy();
    expect(screen.queryByTestId('m3e-photo-zoom')).toBeNull();
    expect(screen.getByTestId('m3e-detail-photo-current-image').props.source.uri).toBe(
      'https://example.test/1.jpg'
    );

    await act(async () => {
      fireEvent.press(screen.getByTestId('m3e-detail-photo-next'));
    });
    expect(screen.getByText('2/2')).toBeTruthy();
    // The old photo slides out while the new one comes in (APP.MOTION.001-R3).
    expect(screen.getByTestId('m3e-detail-photo-current-image').props.source.uri).toBe(
      'https://example.test/2.jpg'
    );
    expect(screen.getByTestId('m3e-detail-photo-previous-image', { includeHiddenElements: true }).props.source.uri).toBe(
      'https://example.test/1.jpg'
    );
  });

  it('previews the latest comment and opens the comments sheet', async () => {
    const getComments = jest.fn().mockResolvedValue({ comments: [comment] });
    const { props } = await renderDetail({ getComments });

    expect(await screen.findByText('Maria G.')).toBeTruthy();
    expect(screen.getByText('Great place, highly recommended!')).toBeTruthy();
    expect(getComments).toHaveBeenCalledWith('o1', 1);

    fireEvent.press(screen.getByTestId('m3e-detail-comments-all'));
    expect(props.onComments).toHaveBeenCalledWith(offer);
  });

  it('keeps the comments section usable when the preview fails', async () => {
    const getComments = jest.fn().mockRejectedValue(new Error('offline'));
    const { props } = await renderDetail({ getComments });

    await waitFor(() => expect(screen.queryByText('comments.loading')).toBeNull());
    expect(screen.queryByText('Maria G.')).toBeNull();

    fireEvent.press(screen.getByTestId('m3e-detail-comments-all'));
    expect(props.onComments).toHaveBeenCalledWith(offer);
  });

  it('lets a guest read comments but gates favorite, vote and report with a message (OFFERS.GUEST.001-R4/R5/R13)', async () => {
    const getComments = jest.fn().mockResolvedValue({ comments: [comment] });
    const { props } = await renderDetail({ isGuest: true, getComments });

    // Reading comments is allowed for a guest.
    expect(await screen.findByText('Maria G.')).toBeTruthy();
    expect(getComments).toHaveBeenCalledWith('o1', 1);

    fireEvent.press(screen.getByTestId('m3e-detail-favorite'));
    expect(await screen.findByText('offers.guest.favorite')).toBeTruthy();
    expect(props.onFavorite).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId('m3e-detail-vote-up'));
    expect(await screen.findByText('offers.guest.vote')).toBeTruthy();
    expect(props.onVote).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId('m3e-detail-report'));
    expect(await screen.findByText('offers.guest.report')).toBeTruthy();
    expect(props.onReport).not.toHaveBeenCalled();
  });

  it('opens in the shared rising panel with its close action', async () => {
    const { props } = await renderDetail();

    expect(screen.getByText('offers.details')).toBeTruthy();
    expect(screen.getByTestId('m3e-offer-detail-surface')).toBeTruthy();
    fireEvent.press(screen.getByTestId('m3e-offer-detail-close'));
    // The panel runs its exit animation before it reports the close.
    expect(props.onClose).toHaveBeenCalled();
  });
});

