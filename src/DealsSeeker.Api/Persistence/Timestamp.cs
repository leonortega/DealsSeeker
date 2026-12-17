using System.Globalization;

namespace DealsSeeker.Api.Persistence;

/// <summary>
/// The canonical timestamp format used for every persisted timestamp.
/// </summary>
/// <remarks>
/// <para>
/// All timestamps are written as ISO-8601 in UTC with a fixed <c>+00:00</c> offset. Because the
/// representation has a constant width and a constant offset, lexicographic ordering of the stored
/// text is the same as chronological ordering, which keeps the timestamp columns usable by the
/// indexes without converting them to another type on every write.
/// </para>
/// <para>
/// Centralising the format removes the risk of two writes producing text of different shapes, which
/// would silently break a range comparison.
/// </para>
/// </remarks>
public static class Timestamp
{
    private const string Format = "yyyy-MM-ddTHH:mm:ss.fffffffzzz";

    /// <summary>The current instant, for typed timestamp parameters and columns.</summary>
    public static DateTimeOffset Now() => DateTimeOffset.UtcNow;

    /// <summary>
    /// Interprets a database-read UTC timestamp as an instant. Npgsql materializes
    /// <c>timestamptz</c> as <see cref="DateTime"/> with <see cref="DateTimeKind.Utc"/>.
    /// </summary>
    public static DateTimeOffset ToInstant(DateTime value) =>
        value.Kind == DateTimeKind.Local
            ? new DateTimeOffset(value.ToUniversalTime(), TimeSpan.Zero)
            : new DateTimeOffset(DateTime.SpecifyKind(value, DateTimeKind.Utc), TimeSpan.Zero);

    /// <summary>Formats a timestamp for storage, always in UTC.</summary>
    public static string FormatUtc(DateTimeOffset value) =>
        value.ToUniversalTime().ToString(Format, CultureInfo.InvariantCulture);

    /// <summary>Parses a stored timestamp.</summary>
    public static bool TryParse(string? value, out DateTimeOffset parsed)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            parsed = default;
            return false;
        }

        return DateTimeOffset.TryParse(
            value,
            CultureInfo.InvariantCulture,
            DateTimeStyles.RoundtripKind | DateTimeStyles.AssumeUniversal,
            out parsed);
    }
}
