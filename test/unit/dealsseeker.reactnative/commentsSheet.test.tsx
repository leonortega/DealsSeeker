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
  const updateComment = jest.fn();
  const removeComment = jest.fn();
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    getComments.mockResolvedValue({ comments: [], hasMore: false, nextCursor: null });
    removeComment.mockResolvedValue({ success: true, message: 'Comment removed.' });
  });

  function renderSheet(guest = false) {
    return render(
      <M3eCommentsSheet
        offer={offer}
        palette={palette}
        t={t}
        currentUserId={guest ? '' : 'u1'}
        isGuest={guest}
        createComment={createComment}
        getComments={getComments}
        updateComment={updateComment}
        removeComment={removeComment}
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
    await act(async () => {
      screen.getByTestId('m3e-comment-field').props.keyboardActions.onSend();
    });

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

  it('lets a guest read comments without showing the composer (OFFERS.GUEST.001-R13)', async () => {
    getComments.mockResolvedValue({
      comments: [{ commentId: 'c1', displayName: 'Ana', body: 'Great deal' }],
      hasMore: false,
      nextCursor: null,
    });

    await renderSheet(true);

    expect(await screen.findByText('Great deal')).toBeTruthy();
    expect(screen.queryByTestId('m3e-comment-field')).toBeNull();
    expect(createComment).not.toHaveBeenCalled();
  });

  it('keeps the body and reports a failure when publishing is rejected', async () => {
    createComment.mockRejectedValue(new Error('offline'));

    await renderSheet();
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    await fireEvent(screen.getByTestId('m3e-comment-field'), 'valueChange', 'Fresh comment');
    await act(async () => {
      screen.getByTestId('m3e-comment-field').props.keyboardActions.onSend();
    });

    expect(await screen.findByText('comments.publishFailed')).toBeTruthy();
    expect(screen.queryByText('comments.published')).toBeNull();
  });

  it('offers Edit and Remove only on the user own comments', async () => {
    getComments.mockResolvedValue({
      comments: [
        { commentId: 'mine', userId: 'u1', displayName: 'Me', body: 'My comment' },
        { commentId: 'theirs', userId: 'u2', displayName: 'Ana', body: 'Other comment' },
      ],
      hasMore: false,
      nextCursor: null,
    });

    await renderSheet();

    expect(await screen.findByTestId('m3e-comment-edit:mine')).toBeTruthy();
    expect(screen.getByTestId('m3e-comment-remove:mine')).toBeTruthy();
    expect(screen.queryByTestId('m3e-comment-edit:theirs')).toBeNull();
    expect(screen.queryByTestId('m3e-comment-remove:theirs')).toBeNull();
  });

  it('replaces the edited comment instead of adding another', async () => {
    const mine = { commentId: 'mine', userId: 'u1', displayName: 'Me', body: 'My comment' };
    getComments.mockResolvedValue({ comments: [mine], hasMore: false, nextCursor: null });
    updateComment.mockResolvedValue({ ...mine, body: 'My better comment' });

    await renderSheet();
    await fireEvent.press(await screen.findByTestId('m3e-comment-edit:mine'));
    const loaded = screen.getByTestId('m3e-comment-field').props.value;
    expect(typeof loaded === 'string' ? loaded : loaded?.value).toBe('My comment');

    await fireEvent(screen.getByTestId('m3e-comment-field'), 'valueChange', 'My better comment');
    await act(async () => {
      screen.getByTestId('m3e-comment-field').props.keyboardActions.onSend();
    });

    await waitFor(() =>
      expect(updateComment).toHaveBeenCalledWith('o1', 'mine', 'My better comment')
    );
    expect(createComment).not.toHaveBeenCalled();
    expect(await screen.findByText('My better comment')).toBeTruthy();
    expect(screen.getAllByText('My better comment')).toHaveLength(1);
  });

  it('drops a removed comment', async () => {
    const mine = { commentId: 'mine', userId: 'u1', displayName: 'Me', body: 'My comment' };
    getComments.mockResolvedValue({ comments: [mine], hasMore: false, nextCursor: null });

    await renderSheet();
    await fireEvent.press(await screen.findByTestId('m3e-comment-remove:mine'));

    await waitFor(() => expect(screen.queryByText('My comment')).toBeNull());
    expect(await screen.findByText('comments.removed')).toBeTruthy();
  });

  it('undoes a publish by removing the published comment (OFFERS.COMMENTS.001-R25)', async () => {
    createComment.mockResolvedValue({
      commentId: 'c2',
      displayName: 'E2E suite',
      body: 'Fresh comment',
    });

    await renderSheet();
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    await fireEvent(screen.getByTestId('m3e-comment-field'), 'valueChange', 'Fresh comment');
    await act(async () => {
      screen.getByTestId('m3e-comment-field').props.keyboardActions.onSend();
    });
    expect(await screen.findByText('comments.published')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-st_comments:i8_0:action'));

    await waitFor(() => expect(removeComment).toHaveBeenCalledWith('o1', 'c2'));
    expect(await screen.findByText('comments.removed')).toBeTruthy();
    expect(screen.queryByText('Fresh comment')).toBeNull();
  });

  it('undoes an edit by restoring the previous body (OFFERS.COMMENTS.001-R25)', async () => {
    const mine = { commentId: 'mine', userId: 'u1', displayName: 'Me', body: 'My comment' };
    getComments.mockResolvedValue({ comments: [mine], hasMore: false, nextCursor: null });
    updateComment
      .mockResolvedValueOnce({ ...mine, body: 'My better comment' })
      .mockResolvedValueOnce(mine);

    await renderSheet();
    await fireEvent.press(await screen.findByTestId('m3e-comment-edit:mine'));
    await fireEvent(screen.getByTestId('m3e-comment-field'), 'valueChange', 'My better comment');
    await act(async () => {
      screen.getByTestId('m3e-comment-field').props.keyboardActions.onSend();
    });
    expect(await screen.findByText('comments.updated')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-st_comments:i8_0:action'));

    await waitFor(() => expect(updateComment).toHaveBeenLastCalledWith('o1', 'mine', 'My comment'));
    expect(await screen.findByText('My comment')).toBeTruthy();
  });

  it('undoes a removal by posting the body again (OFFERS.COMMENTS.001-R25)', async () => {
    const mine = { commentId: 'mine', userId: 'u1', displayName: 'Me', body: 'My comment' };
    getComments.mockResolvedValue({ comments: [mine], hasMore: false, nextCursor: null });
    createComment.mockResolvedValue({ ...mine, commentId: 'restored' });

    await renderSheet();
    await fireEvent.press(await screen.findByTestId('m3e-comment-remove:mine'));
    expect(await screen.findByText('comments.removed')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-st_comments:i8_0:action'));

    await waitFor(() => expect(createComment).toHaveBeenCalledWith('o1', 'My comment'));
    expect(await screen.findByText('comments.restored')).toBeTruthy();
    expect(screen.getByText('My comment')).toBeTruthy();
  });

  it('keeps a comment and reports when removal fails', async () => {
    const mine = { commentId: 'mine', userId: 'u1', displayName: 'Me', body: 'My comment' };
    getComments.mockResolvedValue({ comments: [mine], hasMore: false, nextCursor: null });
    removeComment.mockResolvedValue({ success: false, message: 'Comment not found.' });

    await renderSheet();
    await fireEvent.press(await screen.findByTestId('m3e-comment-remove:mine'));

    expect(await screen.findByText('comments.removeFailed')).toBeTruthy();
    expect(screen.getByText('My comment')).toBeTruthy();
  });
});
