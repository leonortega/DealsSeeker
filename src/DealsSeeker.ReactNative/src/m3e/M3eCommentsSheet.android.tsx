/**
 * APP.M3E.001 `st_comments` (O5 · Comments) for Android: the native bottom sheet
 * shared with reports. Paged comments, one publish action, a live character counter
 * and a keyboard-safe action (OFFERS.COMMENTS.001, OFFERS.COMMENTS.PAGINATION.001,
 * APP.TEXTCOUNTER.001).
 */
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet } from 'react-native';
import { OfferCommentDto, OfferItemDto } from '../api/types';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra, type M3eFramePalette } from './frame.android';
import { Column, M3eListItem, M3eTextField, verticalScroll } from './kit.android';

const COMMENTS_PAGE_SIZE = 20;
const COMMENT_MAX_LENGTH = 120;

export interface M3eCommentsSheetProps {
  offer: OfferItemDto;
  palette: M3eFramePalette;
  t: (key: string) => string;
  getComments: (offerId: string, limit?: number, after?: string | null) => Promise<{
    comments: OfferCommentDto[];
    hasMore?: boolean;
    nextCursor?: string | null;
  }>;
  createComment: (offerId: string, body: string) => Promise<OfferCommentDto>;
  onClose: () => void;
}

export function M3eCommentsSheet({
  offer,
  palette,
  t,
  getComments,
  createComment,
  onClose,
}: M3eCommentsSheetProps) {
  const [comments, setComments] = useState<OfferCommentDto[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(
    async (after?: string | null) => {
      try {
        const response = await getComments(offer.offerId, COMMENTS_PAGE_SIZE, after);
        setComments((previous) => (after ? [...previous, ...response.comments] : response.comments));
        setCursor(response.nextCursor ?? null);
        setHasMore(Boolean(response.hasMore));
        setFailed(false);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    },
    [getComments, offer.offerId]
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  async function publish() {
    const text = body.trim();
    if (!text) {
      return;
    }
    try {
      const created = await createComment(offer.offerId, text);
      // The published comment joins the list directly (comments are read oldest
      // first, so a new one goes last). Re-reading here could coalesce with a
      // read that started before the write and answer with the pre-publish set,
      // leaving the just-published comment invisible (OFFERS.COMMENTS.001).
      setComments((previous) => [...previous, created]);
      setBody('');
      setStatus(t('comments.published'));
    } catch {
      setStatus(t('comments.publishFailed'));
    }
  }

  const bindings: Record<string, M3eFrameBinding> = {
    'st_comments:i1_0': { label: t('comments.title') },
    // The designed rows stand in for the paged list; the sheet keeps every comment
    // reachable through the scrollable row band below them.
    'st_comments:i2_0': { hidden: true },
    'st_comments:i2_1': { hidden: true },
    'st_comments:i3_0': {
      hidden: !hasMore || loading,
      onPress: () => void load(cursor),
    },
    'st_comments:i4_0': { hidden: true },
    'st_comments:i5_0': { hidden: true },
    'st_comments:i6_0': { label: `${body.length}/${COMMENT_MAX_LENGTH}` },
    'st_comments:i7_0': {
      disabled: body.trim().length === 0,
      onPress: () => void publish(),
    },
    'st_comments:i8_0': status ? { label: status } : { hidden: true },
  };

  const extras: M3eFrameExtra[] = [
    {
      id: 'st_comments:rows',
      height: 158,
      width: 380,
      x: 16,
      y: 420,
      render: () => (
        <Column modifiers={[verticalScroll()]}>
          {comments.map((comment) => (
            <M3eListItem
              key={comment.commentId}
              icon="chat"
              supporting={comment.body}
              title={comment.displayName}
            />
          ))}
          {!loading && comments.length === 0 ? (
            <M3eListItem icon="chat" supporting={t('comments.empty')} title={t('comments.empty')} />
          ) : null}
          {failed ? (
            <M3eListItem
              icon="warning"
              supporting={t('comments.loadFailed')}
              title={t('offers.offlineTitle')}
            />
          ) : null}
        </Column>
      ),
    },
    {
      id: 'st_comments:field',
      height: 112,
      width: 380,
      x: 16,
      y: 646,
      render: () => (
        <M3eTextField
          label={t('comments.placeholder')}
          onValueChange={(value) => setBody(value.slice(0, COMMENT_MAX_LENGTH))}
          testID="m3e-comment-field"
          value={body}
        />
      ),
    },
  ];

  return (
    // The sheet is the frame's canvas, so the keyboard has to shrink the canvas:
    // the frame then compresses and keeps Publish above the keyboard (APP.M3E.001-R2).
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      testID="m3e-comments-sheet"
    >
      <M3eFrame
        bindings={bindings}
        canvasBackground="transparent"
        extras={extras}
        footer="frame"
        frameId="st_comments"
        palette={palette}
      />
      {/* Everything above the design's sheet (372 of 892dp) is the scrim: it closes. */}
      <Pressable
        accessibilityLabel={t('common.close')}
        accessibilityRole="button"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { height: `${(372 / 892) * 100}%` }]}
        testID="m3e-comments-scrim"
      />
    </KeyboardAvoidingView>
  );
}
