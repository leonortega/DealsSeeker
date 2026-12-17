using Serilog.Events;

namespace DealsSeeker.Api.Options;

public sealed class LoggingPersistenceOptions
{
    public const string SectionName = "LoggingPersistence";

    /// <summary>
    /// Whether log events are persisted to the database. Disabled by default: log persistence
    /// competes with business data for the database write lock unless it is isolated.
    /// </summary>
    public bool EnableDatabaseSink { get; init; }

    /// <summary>
    /// Connection string for the log sink. Defaults to the business database: PostgreSQL admits
    /// concurrent writers, so log writes live in the <c>logs</c> table of the same datastore
    /// (still off the request thread, via the sink's background writer).
    /// </summary>
    public string ConnectionString { get; init; } =
        "Host=localhost;Port=5432;Database=dealseeker;Username=dealseeker;Password=dealseeker";

    public string MinimumLevel { get; init; } = nameof(LogEventLevel.Information);

    /// <summary>Maximum number of events written per database round trip.</summary>
    public int BatchSize { get; init; } = 500;

    /// <summary>Maximum time an event waits in the buffer before the batch is flushed.</summary>
    public int FlushIntervalMs { get; init; } = 200;

    /// <summary>How long log rows are retained before being pruned.</summary>
    public int RetentionDays { get; init; } = 14;

    /// <summary>How often the retention sweep runs.</summary>
    public int PruneIntervalMinutes { get; init; } = 60;

    public LogEventLevel ResolveMinimumLevel()
    {
        return Enum.TryParse<LogEventLevel>(MinimumLevel, ignoreCase: true, out var level)
            ? level
            : LogEventLevel.Information;
    }
}
