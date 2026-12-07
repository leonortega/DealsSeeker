import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Avatar,
  Button,
  HelperText,
  Surface,
  Text,
  TextInput,
} from 'react-native-paper';
import { OfferCommentDto, OfferItemDto } from '../api/types';
import { useApp } from '../hooks/useApp';
import { avatarEmoji } from '../utils/avatars';
import { restoreFocus } from '../utils/focusReturn';
import { platformTouchFloor } from '../utils/layout';
import { NativeBottomSheet } from './NativeBottomSheet';

const bodyMaxLength = 120;

interface OfferCommentsModalProps {
  offer: OfferItemDto | null;
  visible: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<unknown>;
}

function formatCommentDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString();
}

function CommentRow({ comment }: { comment: OfferCommentDto }) {
  const { palette } = useApp();
  return (
    <Surface
      elevation={0}
      style={[
        styles.comment,
        {
          backgroundColor: palette.panelAlt,
          borderColor: palette.border,
        },
      ]}
    >
      <Avatar.Text label={avatarEmoji(comment.avatarId)} size={40} style={styles.avatar} />
      <View style={styles.commentBody}>
        <Text variant="labelLarge">{comment.displayName}</Text>
        <Text style={{ color: palette.inkMuted }} variant="bodySmall">
          {formatCommentDate(comment.createdAtUtc)}
        </Text>
        <Text variant="bodyMedium">{comment.body}</Text>
      </View>
    </Surface>
  );
}

export function OfferCommentsModal({ offer, visible, onClose, returnFocusRef }: OfferCommentsModalProps) {
  const { api, palette, t } = useApp();
  const [comments, setComments] = useState<OfferCommentDto[]>([]);
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'error' | 'info'>('error');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const apiRef = useRef(api);
  const tRef = useRef(t);
  apiRef.current = api;
  tRef.current = t;

  const offerId = offer?.offerId ?? null;

  useEffect(() => {
    if (!visible || !offerId) {
      return;
    }

    let cancelled = false;
    setBody('');
    setStatus(null);
    setStatusTone('error');
    setLoading(true);
    setNextCursor(null);
    setHasMore(false);

    void (async () => {
      try {
        const response = await apiRef.current.getOfferComments(offerId);
        if (!cancelled) {
          setComments(response?.comments ?? []);
          setHasMore(Boolean(response?.hasMore));
          setNextCursor(response?.nextCursor ?? null);
        }
      } catch {
        if (!cancelled) {
          setStatusTone('error');
          setStatus(tRef.current('comments.loadFailed'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, offerId]);

  function close() {
    onClose();
    restoreFocus(returnFocusRef);
  }

  async function loadMore() {
    if (!offerId || !nextCursor || loadingMore) {
      return;
    }

    setLoadingMore(true);
    try {
      const response = await apiRef.current.getOfferComments(offerId, undefined, nextCursor);
      setComments((current) => [...current, ...(response?.comments ?? [])]);
      setHasMore(Boolean(response?.hasMore));
      setNextCursor(response?.nextCursor ?? null);
    } catch {
      setStatusTone('error');
      setStatus(tRef.current('comments.loadFailed'));
    } finally {
      setLoadingMore(false);
    }
  }

  async function publish() {
    if (!offerId) {
      return;
    }

    const trimmed = body.trim();
    if (trimmed.length === 0) {
      setStatusTone('error');
      setStatus(tRef.current('comments.bodyRequired'));
      return;
    }

    setStatus(null);
    try {
      const created = await apiRef.current.createOfferComment(offerId, { body: trimmed });
      setComments((current) => [...current, created]);
      setBody('');
      setStatusTone('info');
      setStatus(tRef.current('comments.published'));
    } catch {
      setStatusTone('error');
      setStatus(tRef.current('comments.publishFailed'));
    }
  }

  if (!offer) {
    return null;
  }

  return (
    <NativeBottomSheet visible={visible} onClose={close}>
      <Surface
        accessibilityViewIsModal
        elevation={0}
        style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}
      >
        <View style={styles.header}>
          <Text numberOfLines={2} style={styles.title} variant="headlineSmall">
            {t('comments.title')}
          </Text>
        </View>

        <Text style={{ color: palette.inkMuted }} variant="titleSmall">
          {offer.businessName}
        </Text>

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={palette.accent} />
            <Text style={styles.empty} variant="bodyMedium">
              {t('comments.loading')}
            </Text>
          </View>
        ) : null}

        {comments.length === 0 && !loading ? (
          <Text style={styles.empty} variant="bodyMedium">
            {t('comments.empty')}
          </Text>
        ) : null}

        <FlatList
          data={comments}
          keyExtractor={(comment) => comment.commentId}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={
            hasMore ? (
              <Button
                accessibilityLabel={t('comments.loadMore')}
                accessibilityRole="button"
                icon="chevron-down"
                loading={loadingMore}
                mode="text"
                onPress={() => void loadMore()}
                style={[styles.loadMoreButton, { borderColor: palette.border }]}
              >
                {t('comments.loadMore')}
              </Button>
            ) : undefined
          }
          renderItem={({ item }: { item: OfferCommentDto }) => <CommentRow comment={item} />}
        />

        <TextInput
          label={t('comments.placeholder')}
          maxLength={bodyMaxLength}
          multiline
          onChangeText={(value) => setBody(value.slice(0, bodyMaxLength))}
          placeholder={t('comments.placeholder')}
          placeholderTextColor={palette.inkMuted}
          style={styles.input}
          testID="comments-input"
          value={body}
        />
        <HelperText style={styles.counter} testID="comments-counter" type="info">
          {`${body.length}/${bodyMaxLength}`}
        </HelperText>

        {status ? (
          <HelperText accessibilityLiveRegion="polite" testID="comments-status" type={statusTone === 'error' ? 'error' : 'info'}>
            {status}
          </HelperText>
        ) : null}

        <Button
          accessibilityLabel={t('comments.publish')}
          accessibilityRole="button"
          icon="send"
          testID="comments-publish-button"
          mode="contained"
          onPress={() => void publish()}
          style={[styles.publishButton, { backgroundColor: palette.accent }]}
        >
          {t('comments.publish')}
        </Button>
      </Surface>
    </NativeBottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    flex: 1,
    gap: 12,
    padding: 20,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    marginRight: 12,
  },
  empty: {
    paddingVertical: 8,
  },
  loadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 10,
    paddingVertical: 4,
  },
  loadMoreButton: {
    borderRadius: 12,
    borderWidth: 1,
    minHeight: platformTouchFloor,
  },
  comment: {
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  avatar: {
    alignSelf: 'center',
  },
  commentBody: {
    flex: 1,
    gap: 2,
  },
  input: {
    borderRadius: 16,
    minHeight: 112,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  counter: {
    textAlign: 'right',
  },
  publishButton: {
    borderRadius: 16,
    minHeight: platformTouchFloor,
  },
});
