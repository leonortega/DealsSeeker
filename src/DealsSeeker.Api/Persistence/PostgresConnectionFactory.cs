using DealsSeeker.Api.Options;
using Microsoft.Extensions.Options;
using Npgsql;

namespace DealsSeeker.Api.Persistence;

/// <summary>
/// Creates pooled PostgreSQL connections through <see cref="NpgsqlDataSource"/>, which owns
/// pooling and physical session management. Unlike the previous file-backed store, PostgreSQL
/// admits concurrent writers, so no custom pool or per-connection tuning is needed.
/// </summary>
public sealed class PostgresConnectionFactory : IDbConnectionFactory, IDisposable
{
    private readonly NpgsqlDataSource _dataSource;

    public PostgresConnectionFactory(IOptions<DatabaseOptions> options)
    {
        _dataSource = new NpgsqlDataSourceBuilder(options.Value.ConnectionString).Build();
    }

    public async Task<DbConnectionLease> RentAsync(CancellationToken cancellationToken)
    {
        var connection = await _dataSource.OpenConnectionAsync(cancellationToken).ConfigureAwait(false);
        return new DbConnectionLease(connection);
    }

    public void Dispose() => _dataSource.Dispose();
}
