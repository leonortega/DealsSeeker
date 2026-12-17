using System.Data.Common;
using Dapper;

namespace DealsSeeker.Api.Persistence;

/// <summary>
/// Applies pending SQL migrations in filename order, exactly once.
/// </summary>
/// <remarks>
/// Each migration runs in a transaction that first takes a PostgreSQL advisory lock, so two
/// instances starting concurrently cannot both observe a migration as pending and apply it
/// twice (APP.PERSISTENCE.001-R2).
/// </remarks>
public sealed class PostgresMigrationRunner(
    IDbConnectionFactory connectionFactory,
    IHostEnvironment environment,
    ILogger<PostgresMigrationRunner> logger) : IDatabaseMigrationRunner
{
    private const long MigrationAdvisoryLockKey = 728_194_637;

    public async Task ApplyMigrationsAsync(CancellationToken cancellationToken)
    {
        await using var lease = await connectionFactory.RentAsync(cancellationToken);
        var connection = lease.Connection;

        await connection.ExecuteAsync(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                id TEXT PRIMARY KEY,
                applied_at_utc TIMESTAMPTZ NOT NULL
            );
            """);

        var migrationDirectory = ResolveMigrationDirectory();
        if (migrationDirectory is null)
        {
            logger.LogWarning(
                "Migration directory not found. Checked: {ContentRootPath}, {AppBasePath}, {RepoPath}",
                Path.Combine(environment.ContentRootPath, "Persistence", "Migrations"),
                Path.Combine(AppContext.BaseDirectory, "Persistence", "Migrations"),
                Path.Combine(environment.ContentRootPath, "src", "DealsSeeker.Api", "Persistence", "Migrations"));
            return;
        }

        var migrationFiles = Directory.GetFiles(migrationDirectory, "*.sql")
            .OrderBy(Path.GetFileName, StringComparer.OrdinalIgnoreCase)
            .ToArray();

        foreach (var migrationFile in migrationFiles)
        {
            var migrationId = Path.GetFileName(migrationFile);
            var sql = await File.ReadAllTextAsync(migrationFile, cancellationToken);

            await using var transaction = connection.BeginTransaction();
            try
            {
                await connection.ExecuteAsync(
                    "SELECT pg_advisory_xact_lock(@LockKey);",
                    new { LockKey = MigrationAdvisoryLockKey },
                    transaction);

                // Re-check under the advisory lock: another instance may have applied it meanwhile.
                if (await IsAppliedAsync(connection, migrationId, transaction))
                {
                    await transaction.RollbackAsync(cancellationToken);
                    continue;
                }

                await connection.ExecuteAsync(sql, transaction: transaction);
                await connection.ExecuteAsync(
                    "INSERT INTO schema_migrations (id, applied_at_utc) VALUES (@Id, @AppliedAtUtc);",
                    new { Id = migrationId, AppliedAtUtc = DateTimeOffset.UtcNow },
                    transaction);

                await transaction.CommitAsync(cancellationToken);
                logger.LogInformation("Applied database migration {MigrationId}", migrationId);
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }
    }

    private static async Task<bool> IsAppliedAsync(
        DbConnection connection,
        string migrationId,
        System.Data.IDbTransaction transaction)
    {
        var applied = await connection.ExecuteScalarAsync<long>(
            "SELECT COUNT(1) FROM schema_migrations WHERE id = @Id;",
            new { Id = migrationId },
            transaction);

        return applied > 0;
    }

    private string? ResolveMigrationDirectory()
    {
        var candidates = new[]
        {
            Path.Combine(environment.ContentRootPath, "Persistence", "Migrations"),
            Path.Combine(AppContext.BaseDirectory, "Persistence", "Migrations"),
            Path.Combine(environment.ContentRootPath, "src", "DealsSeeker.Api", "Persistence", "Migrations")
        };

        return candidates.FirstOrDefault(Directory.Exists);
    }
}
