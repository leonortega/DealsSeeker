using System.Text;
using Dapper;
using DealsSeeker.Api.Persistence;
using DealsSeeker.Api.Validation;
using DealsSeeker.Shared.Avatars;
using DealsSeeker.Shared.Contracts.Comments;
using DealsSeeker.Shared.Contracts.Common;

namespace DealsSeeker.Api.Services.Comments;

public sealed class DapperCommentService(IDbConnectionFactory connectionFactory) : ICommentService
{
    public async Task<OfferCommentsPage> GetForOfferAsync(
        string offerId,
        int limit,
        string? cursor,
        CancellationToken cancellationToken)
    {
        var effectiveLimit = Math.Clamp(limit, 1, RequestLimits.MaxCommentLimit);
        var hasValidCursor = TryDecodeCursor(cursor, out var position);
        if (!hasValidCursor)
        {
            throw new ArgumentException("The comments cursor could not be understood.", nameof(cursor));
        }

        await using var lease = await connectionFactory.RentAsync(cancellationToken);
        var connection = lease.Connection;

        DateTimeOffset? cursorCreatedAtUtc = null;
        if (position is not null && Timestamp.TryParse(position.CreatedAtUtc, out var parsedCursor))
        {
            // Npgsql only writes zero-offset instants to timestamptz.
            cursorCreatedAtUtc = parsedCursor.ToUniversalTime();
        }

        var rows = (await connection.QueryAsync<CommentRow>(
            """
            SELECT
                c.comment_id AS CommentId,
                c.offer_id AS OfferId,
                c.user_id AS UserId,
                u.display_name AS DisplayName,
                u.avatar_id AS AvatarId,
                c.body AS Body,
                c.created_at_utc AS CreatedAtUtc
            FROM offer_comments c
            INNER JOIN users u ON u.user_id = c.user_id
            WHERE c.offer_id = @OfferId
              AND (
                    @CursorCreatedAtUtc IS NULL
                    OR (c.created_at_utc, c.comment_id) > (@CursorCreatedAtUtc, @CursorCommentId)
                  )
            ORDER BY c.created_at_utc ASC, c.comment_id ASC
            LIMIT @Limit;
            """,
            new
            {
                OfferId = offerId,
                CursorCreatedAtUtc = cursorCreatedAtUtc,
                CursorCommentId = position?.CommentId,
                Limit = effectiveLimit + 1
            })).AsList();

        var hasMore = rows.Count > effectiveLimit;
        if (hasMore)
        {
            rows.RemoveAt(rows.Count - 1);
        }

        var comments = rows.Select(Map).ToList();
        var nextCursor = hasMore && rows.Count > 0
            ? CommentCursor.Encode(Timestamp.FormatUtc(Timestamp.ToInstant(rows[^1].CreatedAtUtc)), rows[^1].CommentId)
            : null;

        return new OfferCommentsPage(comments, hasMore, nextCursor);
    }

    public async Task<CommentOutcome> AddAsync(
        string offerId,
        string userId,
        CreateCommentRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return CommentOutcome.Failure("Authenticated user is required.");
        }

        if (!TryNormalizeBody(request, out var body, out var bodyError))
        {
            return CommentOutcome.Failure(bodyError);
        }

        await using var lease = await connectionFactory.RentAsync(cancellationToken);
        var connection = lease.Connection;

        var commentId = $"cmt-{Guid.NewGuid():N}"[..12];
        var createdAtUtc = Timestamp.Now();

        // The offer existence check is folded into the insert, so publishing a comment costs one statement.
        var inserted = await connection.ExecuteAsync(
            """
            INSERT INTO offer_comments (comment_id, offer_id, user_id, body, created_at_utc)
            SELECT @CommentId, @OfferId, @UserId, @Body, @CreatedAtUtc
            WHERE EXISTS (SELECT 1 FROM offers WHERE offer_id = @OfferId);
            """,
            new
            {
                CommentId = commentId,
                OfferId = offerId,
                UserId = userId,
                Body = body,
                CreatedAtUtc = createdAtUtc
            });

        if (inserted == 0)
        {
            return CommentOutcome.Failure("Offer not found.");
        }

        var author = await connection.QuerySingleOrDefaultAsync<AuthorRow>(
            """
            SELECT display_name AS DisplayName, avatar_id AS AvatarId
            FROM users
            WHERE user_id = @UserId
            LIMIT 1;
            """,
            new { UserId = userId });

        var comment = new OfferCommentDto(
            commentId,
            offerId,
            userId,
            author?.DisplayName ?? userId,
            AvatarCatalog.Normalize(author?.AvatarId),
            body,
            Timestamp.FormatUtc(createdAtUtc));

        return CommentOutcome.Success(comment, "Comment published.");
    }

    public async Task<CommentOutcome> UpdateAsync(
        string offerId,
        string commentId,
        string userId,
        CreateCommentRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return CommentOutcome.Failure("Authenticated user is required.");
        }

        if (!TryNormalizeBody(request, out var body, out var bodyError))
        {
            return CommentOutcome.Failure(bodyError);
        }

        await using var lease = await connectionFactory.RentAsync(cancellationToken);
        var connection = lease.Connection;

        // The owner check is part of the write, so a comment by another user is
        // indistinguishable from one that does not exist (OFFERS.COMMENTS.001-R21).
        var updated = await connection.ExecuteAsync(
            """
            UPDATE offer_comments
            SET body = @Body
            WHERE comment_id = @CommentId
              AND offer_id = @OfferId
              AND user_id = @UserId;
            """,
            new { CommentId = commentId, OfferId = offerId, UserId = userId, Body = body });

        if (updated == 0)
        {
            return CommentOutcome.Failure("Comment not found.");
        }

        var row = await connection.QuerySingleAsync<CommentRow>(
            """
            SELECT
                c.comment_id AS CommentId,
                c.offer_id AS OfferId,
                c.user_id AS UserId,
                u.display_name AS DisplayName,
                u.avatar_id AS AvatarId,
                c.body AS Body,
                c.created_at_utc AS CreatedAtUtc
            FROM offer_comments c
            INNER JOIN users u ON u.user_id = c.user_id
            WHERE c.comment_id = @CommentId
            LIMIT 1;
            """,
            new { CommentId = commentId });

        return CommentOutcome.Success(Map(row), "Comment updated.");
    }

    public async Task<CommandResult> RemoveAsync(
        string offerId,
        string commentId,
        string userId,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(commentId))
        {
            return new CommandResult(false, "Comment not found.");
        }

        await using var lease = await connectionFactory.RentAsync(cancellationToken);
        var connection = lease.Connection;

        var removed = await connection.ExecuteAsync(
            """
            DELETE FROM offer_comments
            WHERE comment_id = @CommentId
              AND offer_id = @OfferId
              AND user_id = @UserId;
            """,
            new { CommentId = commentId, OfferId = offerId, UserId = userId });

        return removed > 0
            ? new CommandResult(true, "Comment removed.")
            : new CommandResult(false, "Comment not found.");
    }

    /// <summary>
    /// Trims the body and applies the shared non-empty and length rules, so that
    /// publishing and editing accept exactly the same bodies (R15).
    /// </summary>
    private static bool TryNormalizeBody(CreateCommentRequest request, out string body, out string error)
    {
        body = request.Body?.Trim() ?? string.Empty;
        if (body.Length == 0)
        {
            error = "Comment body is required.";
            return false;
        }

        if (body.Length > RequestLimits.MaxCommentBodyLength)
        {
            error = $"Comment body must be at most {RequestLimits.MaxCommentBodyLength} characters.";
            return false;
        }

        error = string.Empty;
        return true;
    }

    private static OfferCommentDto Map(CommentRow row) => new(
        row.CommentId,
        row.OfferId,
        row.UserId,
        row.DisplayName,
        AvatarCatalog.Normalize(row.AvatarId),
        row.Body,
        Timestamp.FormatUtc(Timestamp.ToInstant(row.CreatedAtUtc)));

    /// <summary>
    /// Decodes a cursor. An unrecognisable cursor is rejected rather than silently ignored.
    /// </summary>
    /// <returns>True when the cursor is valid (or absent); false when it cannot be understood.</returns>
    internal static bool TryDecodeCursor(string? cursor, out CursorPosition? position)
    {
        position = null;

        if (string.IsNullOrWhiteSpace(cursor))
        {
            return true;
        }

        if (!CommentCursor.IsValid(cursor))
        {
            return false;
        }

        var payload = Encoding.UTF8.GetString(Convert.FromBase64String(cursor));
        var separator = payload.IndexOf('|', StringComparison.Ordinal);
        position = new CursorPosition(payload[..separator], payload[(separator + 1)..]);
        return true;
    }

    internal sealed record CursorPosition(string CreatedAtUtc, string CommentId);

    // timestamptz columns materialize as DateTime (UTC) through Npgsql/Dapper.
    private sealed record CommentRow(
        string CommentId,
        string OfferId,
        string UserId,
        string DisplayName,
        string? AvatarId,
        string Body,
        DateTime CreatedAtUtc);

    private sealed record AuthorRow(string DisplayName, string? AvatarId);
}
