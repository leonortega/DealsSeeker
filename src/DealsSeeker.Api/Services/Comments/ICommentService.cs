using DealsSeeker.Shared.Contracts.Common;
using DealsSeeker.Shared.Contracts.Comments;

namespace DealsSeeker.Api.Services.Comments;

/// <summary>
/// A page of comments, with the cursor that continues it.
/// </summary>
public sealed record OfferCommentsPage(
    IReadOnlyList<OfferCommentDto> Comments,
    bool HasMore,
    string? NextCursor);

public interface ICommentService
{
    /// <summary>
    /// Returns a page of the comments published for an offer, ordered from oldest to newest.
    /// </summary>
    /// <param name="cursor">An opaque cursor returned by a previous call, or null to start at the beginning.</param>
    Task<OfferCommentsPage> GetForOfferAsync(
        string offerId,
        int limit,
        string? cursor,
        CancellationToken cancellationToken);

    Task<CommentOutcome> AddAsync(string offerId, string userId, CreateCommentRequest request, CancellationToken cancellationToken);

    /// <summary>
    /// Replaces the body of a comment authored by the caller (OFFERS.COMMENTS.001-R21).
    /// </summary>
    Task<CommentOutcome> UpdateAsync(
        string offerId,
        string commentId,
        string userId,
        CreateCommentRequest request,
        CancellationToken cancellationToken);

    /// <summary>
    /// Removes a comment authored by the caller (OFFERS.COMMENTS.001-R22).
    /// </summary>
    Task<CommandResult> RemoveAsync(
        string offerId,
        string commentId,
        string userId,
        CancellationToken cancellationToken);
}

/// <summary>
/// The outcome of publishing or editing a comment.
/// </summary>
public sealed record CommentOutcome(CommandResult Result, OfferCommentDto? Comment)
{
    public static CommentOutcome Success(OfferCommentDto comment, string message) =>
        new(new CommandResult(true, message), comment);

    public static CommentOutcome Failure(string message) =>
        new(new CommandResult(false, message), null);
}
