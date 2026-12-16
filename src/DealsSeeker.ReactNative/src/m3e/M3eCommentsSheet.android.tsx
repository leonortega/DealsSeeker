/**
 * APP.M3E.001 `st_comments` (O5 · Comments) for Android. The surface is the
 * shared rising panel (M3eRisingSheet: grabber, title, close, entrance and exit
 * animation, drag-to-dismiss) holding the comment list whose rows lead with the
 * author avatar, and a composer (growing rounded input, left counter)
 * pinned above the keyboard (OFFERS.COMMENTS.001,
 * OFFERS.COMMENTS.PAGINATION.001, APP.TEXTCOUNTER.001). The sheet presents
 * the authored backdrop behind its canvas like every other reference view.
 */
import { padding as paddingModifier, weight } from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useEffect, useState } from 'react';
import { OfferCommentDto, OfferItemDto } from '../api/types';
import type { StatusAction } from '../hooks/useStatusNotice';
import { avatarEmoji } from '../utils/avatars';
import { relativeTime } from '../utils/relativeTime';
import { M3eRisingSheet } from './M3eRisingSheet.android';
import { artUriForMode, mapBackdropUriFor, stateCommentsDarkUri, stateCommentsUri } from './referenceDesign';
import { StateHeroImage, StateSkeletonRows } from './stateHero';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra, type M3eFramePalette } from './frame.android';
import {
  Box,
  Column,
  Image,
  M3eAvatar,
  M3eButton,
  M3eCommentComposer,
  M3eListItem,
  M3eText,
  M3E_SPACE,
  Row,
  fillMaxSize,
  fillMaxWidth,
  verticalScroll,
} from './kit.android';

const COMMENTS_PAGE_SIZE = 20;
const COMMENT_MAX_LENGTH = 120;
/** The list band starts below the top app bar and ends at the content bottom. */
const LIST_TOP = 80;

export interface M3eCommentsSheetProps {
  offer: OfferItemDto;
  palette: M3eFramePalette;
  t: (key: string) => string;
  /** Locale used for the author's "time ago" label (R5). */
  language: string;
  /** The signed-in user; only their own comments offer Edit and Remove (R20). */
  currentUserId: string;
  /** Guests read comments but cannot publish (OFFERS.GUEST.001-R5/R13). */
  isGuest?: boolean;
  getComments: (offerId: string, limit?: number, after?: string | null) => Promise<{
    comments: OfferCommentDto[];
    hasMore?: boolean;
    nextCursor?: string | null;
  }>;
  createComment: (offerId: string, body: string) => Promise<OfferCommentDto>;
  updateComment: (offerId: string, commentId: string, body: string) => Promise<OfferCommentDto>;
  removeComment: (offerId: string, commentId: string) => Promise<{ success: boolean; message: string }>;
  onClose: () => void;
}

export function M3eCommentsSheet({
  offer,
  palette,
  t,
  language,
  currentUserId,
  isGuest = false,
  getComments,
  createComment,
  updateComment,
  removeComment,
  onClose,
}: M3eCommentsSheetProps) {
  const [comments, setComments] = useState<OfferCommentDto[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [body, setBody] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [statusAction, setStatusAction] = useState<StatusAction | null>(null);

  function showStatus(message: string, action: StatusAction | null = null) {
    setStatus(message);
    setStatusAction(action);
  }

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

    // While editing, sending replaces that comment instead of adding another
    // (OFFERS.COMMENTS.001-R21).
    if (editingId) {
      const targetId = editingId;
      const previousBody = comments.find((comment) => comment.commentId === targetId)?.body ?? '';
      try {
        const updated = await updateComment(offer.offerId, targetId, text);
        setComments((previous) =>
          previous.map((comment) => (comment.commentId === updated.commentId ? updated : comment))
        );
        setEditingId(null);
        setBody('');
        showStatus(t('comments.updated'), {
          label: t('common.undo'),
          onPress: () => {
            void (async () => {
              try {
                const restored = await updateComment(offer.offerId, targetId, previousBody);
                setComments((previous) =>
                  previous.map((comment) => (comment.commentId === restored.commentId ? restored : comment))
                );
                showStatus(t('comments.updated'));
              } catch {
                showStatus(t('comments.updateFailed'));
              }
            })();
          },
        });
      } catch {
        showStatus(t('comments.updateFailed'));
      }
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
      showStatus(t('comments.published'), {
        label: t('common.undo'),
        onPress: () => {
          void (async () => {
            try {
              const result = await removeComment(offer.offerId, created.commentId);
              if (!result.success) {
                showStatus(t('comments.removeFailed'));
                return;
              }
              setComments((previous) => previous.filter((item) => item.commentId !== created.commentId));
              showStatus(t('comments.removed'));
            } catch {
              showStatus(t('comments.removeFailed'));
            }
          })();
        },
      });
    } catch {
      showStatus(t('comments.publishFailed'));
    }
  }

  /** Selecting Edit on the comment already being edited cancels the edit. */
  function beginEdit(comment: OfferCommentDto) {
    if (editingId === comment.commentId) {
      setEditingId(null);
      setBody('');
      return;
    }
    setEditingId(comment.commentId);
    setBody(comment.body);
  }

  async function remove(comment: OfferCommentDto) {
    const removedIndex = comments.findIndex((item) => item.commentId === comment.commentId);
    try {
      const result = await removeComment(offer.offerId, comment.commentId);
      if (!result.success) {
        // The comment stays visible so the action can be retried (R22).
        showStatus(t('comments.removeFailed'));
        return;
      }
      setComments((previous) => previous.filter((item) => item.commentId !== comment.commentId));
      if (editingId === comment.commentId) {
        setEditingId(null);
        setBody('');
      }
      showStatus(t('comments.removed'), {
        label: t('common.undo'),
        onPress: () => {
          void (async () => {
            try {
              const restored = await createComment(offer.offerId, comment.body);
              setComments((previous) => {
                const next = [...previous];
                next.splice(Math.min(removedIndex, next.length), 0, restored);
                return next;
              });
              showStatus(t('comments.restored'));
            } catch {
              showStatus(t('comments.publishFailed'));
            }
          })();
        },
      });
    } catch {
      showStatus(t('comments.removeFailed'));
    }
  }

  const bindings: Record<string, M3eFrameBinding> = {
    // The designed heading stands in for the panel's top app bar, so it is hidden
    // and the title is drawn on the bar by the shared rising panel instead.
    'st_comments:i1_0': { hidden: true },
    // The designed rows stand in for the live list the app draws instead.
    'st_comments:i2_0': { hidden: true },
    'st_comments:i2_1': { hidden: true },
    'st_comments:i3_0': { hidden: true },
    'st_comments:i4_0': { hidden: true },
    'st_comments:i5_0': { hidden: true },
    'st_comments:i6_0': { hidden: true },
    'st_comments:i7_0': { hidden: true },
    'st_comments:i8_0': status
      ? { label: status, supporting: statusAction?.label, onPress: statusAction?.onPress }
      : { hidden: true },
    'st_comments:i9_0': { hidden: true },
  };

  const extras: M3eFrameExtra[] = [
    {
      // The authored backdrop (APP.M3E.001-R14): the semicircles sit inside the
      // frame canvas, behind the rows, so the sheet surface cannot hide them.
      id: 'st_comments:backdrop',
      x: 0,
      y: 0,
      width: 412,
      height: 812,
      render: () => (
        <Image source={{ uri: mapBackdropUriFor(palette.mode) }} contentScale="crop" modifiers={[fillMaxSize()]} />
      ),
    },
    {
      id: 'st_comments:rows',
      // The band runs from below the bar to the frame's content bottom, which
      // is what keeps the empty state and the scroll area above the composer.
      height: 812 - LIST_TOP,
      width: 380,
      x: 16,
      y: LIST_TOP,
      render: () => {
        // Loading previews the list as skeleton rows, never a blank band (R24).
        if (loading) {
          return (
            <Box modifiers={[fillMaxSize(), paddingModifier(0, M3E_SPACE.md, 0, M3E_SPACE.md)]}>
              <StateSkeletonRows color={palette.panelAlt} rows={3} rowHeight={72} />
            </Box>
          );
        }
        if (comments.length === 0 && failed) {
          return (
            <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
              <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 12 }}>
                <StateHeroImage uri={artUriForMode(palette.mode, stateCommentsUri, stateCommentsDarkUri)} imageHeight={120} />
                <M3eText color={palette.inkMuted} size={16} align="center">
                  {t('comments.loadFailed')}
                </M3eText>
                <M3eButton
                  label={t('offers.retry')}
                  onClick={() => {
                    setLoading(true);
                    void load(null);
                  }}
                  testID="m3e-comments-retry"
                  width="auto"
                />
              </Column>
            </Box>
          );
        }
        if (comments.length === 0) {
          return (
            <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
              <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 12 }}>
                <StateHeroImage uri={artUriForMode(palette.mode, stateCommentsUri, stateCommentsDarkUri)} imageHeight={120} />
                <M3eText color={palette.inkMuted} size={16} align="center">
                  {t('comments.empty')}
                </M3eText>
              </Column>
            </Box>
          );
        }
        return (
          <Column modifiers={[verticalScroll()]}>
            {comments.map((comment) => (
              <Row
                key={comment.commentId}
                modifiers={[fillMaxWidth(), paddingModifier(0, M3E_SPACE.md, 0, M3E_SPACE.md)]}
                verticalAlignment="top"
              >
                <M3eAvatar avatar={avatarEmoji(comment.avatarId)} diameter={34} />
                <Column
                  modifiers={[weight(1), paddingModifier(M3E_SPACE.md, 0, 0, 0)]}
                  verticalArrangement={{ spacedBy: 2 }}
                >
                  <Row
                    horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}
                    verticalAlignment="center"
                  >
                    <M3eText bold color={palette.ink} maxLines={1} size={14}>
                      {comment.displayName}
                    </M3eText>
                    <M3eText color={palette.inkMuted} maxLines={1} size={12}>
                      {relativeTime(comment.createdAtUtc, language, t)}
                    </M3eText>
                  </Row>
                  <M3eText color={palette.ink} size={15}>
                    {comment.body}
                  </M3eText>
                  {comment.userId === currentUserId ? (
                    // Own comments carry the two owner actions (R20).
                    <Row modifiers={[fillMaxWidth()]}>
                      <M3eButton
                        label={t('common.edit')}
                        onClick={() => beginEdit(comment)}
                        testID={`m3e-comment-edit:${comment.commentId}`}
                        variant="text"
                        width="auto"
                      />
                      <M3eButton
                        label={t('common.remove')}
                        onClick={() => void remove(comment)}
                        testID={`m3e-comment-remove:${comment.commentId}`}
                        variant="text"
                        width="auto"
                      />
                    </Row>
                  ) : null}
                </Column>
              </Row>
            ))}
            {hasMore ? (
              <M3eButton
                label={t('comments.loadMore')}
                onClick={() => void load(cursor)}
                variant="text"
              />
            ) : null}
            {failed ? (
              <Column>
                <M3eListItem
                  icon="warning"
                  supporting={t('comments.loadFailed')}
                  title={t('offers.offlineTitle')}
                />
                <M3eButton
                  label={t('offers.retry')}
                  onClick={() => {
                    setLoading(true);
                    void load(null);
                  }}
                  testID="m3e-comments-retry"
                  variant="text"
                  width="auto"
                />
              </Column>
            ) : null}
          </Column>
        );
      },
    },
  ];

  return (
    <M3eRisingSheet
      title={t('comments.title')}
      closeLabel={t('common.close')}
      palette={palette}
      testIDPrefix="m3e-comments"
      onClose={onClose}
      footer={
        // Guests read comments without a composer (OFFERS.GUEST.001-R13); for
        // authenticated users the composer is the panel's footer, so the keyboard
        // leaves it flush above itself (OFFERS.COMMENTS.001-R18).
        isGuest ? undefined : (
          <M3eCommentComposer
            body={body}
            maxLength={COMMENT_MAX_LENGTH}
            onChange={setBody}
            onPublish={() => void publish()}
            palette={palette}
            placeholder={t('comments.placeholder')}
          />
        )
      }
    >
      <M3eFrame
        bindings={bindings}
        canvasBackground="transparent"
        extras={extras}
        footer="frame"
        frameId="st_comments"
        palette={palette}
      />
    </M3eRisingSheet>
  );
}
