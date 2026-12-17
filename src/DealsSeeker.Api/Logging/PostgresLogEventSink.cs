using System.Text.Json;
using System.Threading.Channels;
using Dapper;
using DealsSeeker.Api.Options;
using Npgsql;
using Serilog.Core;
using Serilog.Events;

namespace DealsSeeker.Api.Logging;

/// <summary>
/// Persists log events to the PostgreSQL <c>logs</c> table without blocking the request thread.
/// </summary>
/// <remarks>
/// <para>
/// The sink buffers events in a bounded channel and a single background writer drains the buffer
/// in batches, writing each batch with one multi-row insert. The request thread therefore
/// performs no database I/O at all (APP.LOGGING.001, APP.PERSISTENCE.001-R7).
/// </para>
/// <para>
/// PostgreSQL admits concurrent writers, so the sink shares the business datastore; isolation
/// from request latency comes from the background writer, not from a separate file.
/// </para>
/// </remarks>
public sealed class PostgresLogEventSink : ILogEventSink, IDisposable
{
    private const string InsertSql =
        """
        INSERT INTO logs (
            timestamp_utc,
            level,
            message_template,
            rendered_message,
            exception,
            properties_json,
            source_context,
            trace_id,
            span_id
        ) VALUES (
            @TimestampUtc,
            @Level,
            @MessageTemplate,
            @RenderedMessage,
            @Exception,
            @PropertiesJson::jsonb,
            @SourceContext,
            @TraceId,
            @SpanId
        )
        """;

    private readonly Channel<LogEvent> _channel;
    private readonly CancellationTokenSource _shutdown = new();
    private readonly Task _writerTask;
    private readonly string _connectionString;
    private readonly int _batchSize;
    private readonly TimeSpan _flushInterval;
    private readonly int _retentionDays;
    private readonly TimeSpan _pruneInterval;
    private readonly ILogger<PostgresLogEventSink> _logger;
    private long _droppedCount;

    public PostgresLogEventSink(
        string connectionString,
        LoggingPersistenceOptions options,
        ILogger<PostgresLogEventSink> logger)
    {
        _connectionString = connectionString;
        _batchSize = Math.Max(1, options.BatchSize);
        _flushInterval = TimeSpan.FromMilliseconds(Math.Max(10, options.FlushIntervalMs));
        _retentionDays = Math.Max(1, options.RetentionDays);
        _pruneInterval = TimeSpan.FromMinutes(Math.Max(1, options.PruneIntervalMinutes));
        _logger = logger;

        _channel = Channel.CreateBounded<LogEvent>(new BoundedChannelOptions(Math.Max(_batchSize * 4, 1024))
        {
            FullMode = BoundedChannelFullMode.DropOldest,
            SingleReader = true,
            SingleWriter = false
        });

        _writerTask = Task.Run(() => WriteLoopAsync(_shutdown.Token));
    }

    /// <summary>Number of events discarded because the buffer was full.</summary>
    public long DroppedCount => Interlocked.Read(ref _droppedCount);

    public void Emit(LogEvent logEvent)
    {
        if (!_channel.Writer.TryWrite(logEvent))
        {
            Interlocked.Increment(ref _droppedCount);
        }
    }

    private async Task WriteLoopAsync(CancellationToken cancellationToken)
    {
        var buffer = new List<LogEvent>(_batchSize);
        NpgsqlConnection? connection = null;
        var nextPruneAt = DateTime.UtcNow + _pruneInterval;

        try
        {
            while (!cancellationToken.IsCancellationRequested)
            {
                try
                {
                    buffer.Clear();
                    if (!await _channel.Reader.WaitToReadAsync(cancellationToken).ConfigureAwait(false))
                    {
                        break;
                    }

                    if (!_channel.Reader.TryRead(out var first))
                    {
                        continue;
                    }

                    buffer.Add(first);

                    // Give the batch a short window to fill before writing it.
                    using var batchWindow = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                    batchWindow.CancelAfter(_flushInterval);
                    while (buffer.Count < _batchSize)
                    {
                        try
                        {
                            if (!await _channel.Reader.WaitToReadAsync(batchWindow.Token).ConfigureAwait(false))
                            {
                                break;
                            }
                        }
                        catch (OperationCanceledException)
                        {
                            break;
                        }

                        if (!_channel.Reader.TryRead(out var next))
                        {
                            break;
                        }

                        buffer.Add(next);
                    }

                    connection = await WriteBatchAsync(connection, buffer, cancellationToken).ConfigureAwait(false);

                    if (DateTime.UtcNow >= nextPruneAt)
                    {
                        nextPruneAt = DateTime.UtcNow + _pruneInterval;
                        await PruneAsync(connection, cancellationToken).ConfigureAwait(false);
                    }
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    // A failing log sink must never take the API down or kill the writer:
                    // disposing a broken connection can itself throw, so guard it.
                    _logger.LogWarning(ex, "Failed to persist a batch of log events to the log database.");
                    SafeDispose(connection);
                    connection = null;
                }
            }

            // Final flush of whatever is still buffered.
            while (_channel.Reader.TryRead(out var pending))
            {
                buffer.Clear();
                buffer.Add(pending);
                connection = await WriteBatchAsync(connection, buffer, CancellationToken.None).ConfigureAwait(false);
            }
        }
        finally
        {
            SafeDispose(connection);
        }
    }

    private static void SafeDispose(NpgsqlConnection? connection)
    {
        try
        {
            connection?.Dispose();
        }
        catch
        {
            // The writer must survive a broken-connection dispose; the next batch reopens.
        }
    }

    private async Task<NpgsqlConnection> WriteBatchAsync(
        NpgsqlConnection? connection,
        IReadOnlyCollection<LogEvent> events,
        CancellationToken cancellationToken)
    {
        if (events.Count == 0)
        {
            return connection ?? await OpenConnectionAsync(cancellationToken).ConfigureAwait(false);
        }

        connection ??= await OpenConnectionAsync(cancellationToken).ConfigureAwait(false);

        var rows = events.Select(ToRow).ToArray();
        try
        {
            await connection.ExecuteAsync(InsertSql, rows).ConfigureAwait(false);
            return connection;
        }
        catch (Exception) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch
        {
            // One transient failure (e.g. a reset pooled/server connection) must not lose the
            // batch: reopen and retry exactly once. A second failure propagates to the writer
            // loop, which drops the batch and keeps the sink alive for later events.
            SafeDispose(connection);
            var reopened = await OpenConnectionAsync(cancellationToken).ConfigureAwait(false);
            await reopened.ExecuteAsync(InsertSql, rows).ConfigureAwait(false);
            return reopened;
        }
    }

    private async Task<NpgsqlConnection> OpenConnectionAsync(CancellationToken cancellationToken)
    {
        var connection = new NpgsqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        // The migration owns the logs table and its indexes; this only covers a sink that
        // flushes before startup migrations have run. Creating indexes here would take
        // SHARE locks that stall concurrent writers for no benefit.
        await connection.ExecuteAsync(
            """
            CREATE TABLE IF NOT EXISTS logs (
                log_id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                timestamp_utc TIMESTAMPTZ NOT NULL,
                level TEXT NOT NULL,
                message_template TEXT NOT NULL,
                rendered_message TEXT NOT NULL,
                exception TEXT NULL,
                properties_json JSONB NULL,
                source_context TEXT NULL,
                trace_id TEXT NULL,
                span_id TEXT NULL
            );
            """).ConfigureAwait(false);

        return connection;
    }

    private async Task PruneAsync(NpgsqlConnection connection, CancellationToken cancellationToken)
    {
        var cutoff = DateTimeOffset.UtcNow.AddDays(-_retentionDays);
        var deleted = await connection.ExecuteAsync(
            "DELETE FROM logs WHERE timestamp_utc < @Cutoff;",
            new { Cutoff = cutoff }).ConfigureAwait(false);

        if (deleted > 0)
        {
            _logger.LogInformation("Pruned {DeletedCount} expired log rows.", deleted);
        }
    }

    private static LogRow ToRow(LogEvent logEvent)
    {
        return new LogRow(
            TimestampUtc: logEvent.Timestamp.ToUniversalTime(),
            Level: logEvent.Level.ToString(),
            MessageTemplate: logEvent.MessageTemplate.Text,
            RenderedMessage: logEvent.RenderMessage(),
            Exception: logEvent.Exception?.ToString(),
            PropertiesJson: SerializeProperties(logEvent),
            SourceContext: GetProperty(logEvent, "SourceContext"),
            TraceId: GetProperty(logEvent, "TraceId"),
            SpanId: GetProperty(logEvent, "SpanId"));
    }

    private static string SerializeProperties(LogEvent logEvent)
    {
        var payload = logEvent.Properties.ToDictionary(
            x => x.Key,
            x => x.Value.ToString());
        return JsonSerializer.Serialize(payload);
    }

    private static string? GetProperty(LogEvent logEvent, string name)
    {
        if (!logEvent.Properties.TryGetValue(name, out var value))
        {
            return null;
        }

        var rendered = value.ToString();
        if (rendered.Length >= 2 && rendered[0] == '"' && rendered[^1] == '"')
        {
            return rendered[1..^1];
        }

        return rendered;
    }

    private bool _disposed;

    public void Dispose()
    {
        // Serilog's provider disposal and the DI singleton registration can both dispose
        // this sink; the second call must be a no-op.
        if (_disposed)
        {
            return;
        }

        _disposed = true;
        _shutdown.Cancel();
        try
        {
            _writerTask.Wait(TimeSpan.FromSeconds(5));
        }
        catch (AggregateException)
        {
            // The writer was cancelled; nothing else to do.
        }

        _shutdown.Dispose();
    }

    private sealed record LogRow(
        DateTimeOffset TimestampUtc,
        string Level,
        string MessageTemplate,
        string RenderedMessage,
        string? Exception,
        string PropertiesJson,
        string? SourceContext,
        string? TraceId,
        string? SpanId);
}
