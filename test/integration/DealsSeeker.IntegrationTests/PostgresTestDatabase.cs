using Npgsql;

namespace DealsSeeker.IntegrationTests;

/// <summary>
/// Provisions one disposable PostgreSQL database per test factory from an external server
/// supplied through <c>DEALSEEKER_TEST_POSTGRES_CONNECTION_STRING</c> (a connection string to
/// any existing database, e.g. <c>Host=localhost;Port=5432;Database=postgres;Username=postgres;Password=...</c>).
/// The connecting role must be able to create databases and the PostGIS/pg_trgm extensions
/// (a superuser locally). The database is dropped on dispose.
/// </summary>
public sealed class PostgresTestDatabase : IDisposable
{
    public const string EnvVarName = "DEALSEEKER_TEST_POSTGRES_CONNECTION_STRING";

    private readonly string _maintenanceConnectionString;

    public string DatabaseName { get; }

    public string ConnectionString { get; }

    public PostgresTestDatabase()
    {
        var serverConnectionString = Environment.GetEnvironmentVariable(EnvVarName);
        if (string.IsNullOrWhiteSpace(serverConnectionString))
        {
            throw new InvalidOperationException(
                $"Integration tests require an external PostgreSQL server. Set {EnvVarName} to a " +
                "connection string for an existing database whose role can create databases and extensions, e.g. " +
                "\"Host=localhost;Port=5432;Database=postgres;Username=postgres;Password=dealseeker\".");
        }

        DatabaseName = $"dealseeker_it_{Guid.NewGuid():N}";
        _maintenanceConnectionString = WithDatabase(serverConnectionString, "postgres");
        ConnectionString = WithDatabase(serverConnectionString, DatabaseName);

        ExecuteAdminAsync(async connection =>
        {
            await using var create = new NpgsqlCommand(
                $"CREATE DATABASE \"{DatabaseName}\"", connection);
            await create.ExecuteNonQueryAsync();
        }).GetAwaiter().GetResult();

        ExecuteOnNewDatabaseAsync(async connection =>
        {
            await using var extensions = new NpgsqlCommand(
                "CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS pg_trgm;", connection);
            await extensions.ExecuteNonQueryAsync();
        }).GetAwaiter().GetResult();
    }

    public void Dispose()
    {
        try
        {
            ExecuteAdminAsync(async connection =>
            {
                await using var drop = new NpgsqlCommand(
                    $"DROP DATABASE IF EXISTS \"{DatabaseName}\" WITH (FORCE)", connection);
                await drop.ExecuteNonQueryAsync();
            }).GetAwaiter().GetResult();
        }
        catch
        {
            // The pooled API host is disposed before this; a leaked disposable test
            // database must not mask the original test outcome.
        }
    }

    private async Task ExecuteAdminAsync(Func<NpgsqlConnection, Task> action)
    {
        await using var connection = new NpgsqlConnection(_maintenanceConnectionString);
        await connection.OpenAsync();
        await action(connection);
    }

    private async Task ExecuteOnNewDatabaseAsync(Func<NpgsqlConnection, Task> action)
    {
        await using var connection = new NpgsqlConnection(ConnectionString);
        await connection.OpenAsync();
        await action(connection);
    }

    private static string WithDatabase(string connectionString, string database)
    {
        var builder = new NpgsqlConnectionStringBuilder(connectionString) { Database = database };
        return builder.ConnectionString;
    }
}
