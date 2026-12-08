import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { M3eCommentsSheet } from '../../../src/DealsSeeker.ReactNative/src/m3e/M3eCommentsSheet.android';

const offer = {
  offerId: 'o1',
  businessName: 'Main Street Cafe',
  description: 'Coffee and snacks',
} as never;

const palette = {
  accent: '#b85c38',
  background: '#ffffff',
  backgroundRaised: '#efe5d8',
  border: '#d7c9b5',
  card: '#fffdf8',
  danger: '#8d2f2f',
  ink: '#1f3128',
  inkMuted: '#5f6d63',
  panel: '#fff9f0',
  panelAlt: '#e6f0e6',
  inverseOnSurface: '#ffffff',
  inverseSurface: '#1f3128',
} as never;

const t = (key: string) => key;

describe('M3eCommentsSheet', () => {
  const getComments = jest.fn();
  const createComment = jest.fn();
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    getComments.mockResolvedValue({ comments: [], hasMore: false, nextCursor: null });
  });

  function renderSheet() {
    return render(
      <M3eCommentsSheet
        offer={offer}
        palette={palette}
        t={t}
        createComment={createComment}
        getComments={getComments}
        onClose={onClose}
      />
    );
  }

  it('shows the comments it loaded', async () => {
    getComments.mockResolvedValue({
      comments: [{ commentId: 'c1', displayName: 'Ana', body: 'Great deal' }],
      hasMore: false,
      nextCursor: null,
    });

    await renderSheet();

    expect(await screen.findByText('Great deal')).toBeTruthy();
  });

  it('lists a published comment without waiting for a second read', async () => {
    createComment.mockResolvedValue({
      commentId: 'c2',
      displayName: 'E2E suite',
      body: 'Fresh comment',
    });

    await renderSheet();
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    await fireEvent(screen.getByTestId('m3e-comment-field'), 'valueChange', 'Fresh comment');
    await fireEvent.press(screen.getByTestId('m3e-st_comments:i7_0'));

    await waitFor(() =>
      expect(createComment).toHaveBeenCalledWith('o1', 'Fresh comment')
    );
    // The published comment joins the list at the end (comments read oldest first),
    // and the list is not re-read: a pending read issued before the write could
    // answer with the pre-publish set and hide the new comment again.
    expect(await screen.findByText('Fresh comment')).toBeTruthy();
    expect(getComments).toHaveBeenCalledTimes(1);
    expect(screen.getByText('0/120')).toBeTruthy();
    expect(screen.getByText('comments.published')).toBeTruthy();
  });

  it('keeps the body and reports a failure when publishing is rejected', async () => {
    createComment.mockRejectedValue(new Error('offline'));

    await renderSheet();
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    await fireEvent(screen.getByTestId('m3e-comment-field'), 'valueChange', 'Fresh comment');
    await act(async () => {
      fireEvent.press(screen.getByTestId('m3e-st_comments:i7_0'));
    });

    expect(await screen.findByText('comments.publishFailed')).toBeTruthy();
    expect(screen.queryByText('comments.published')).toBeNull();
  });
});
