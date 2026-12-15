using System.Data.Common;

namespace DealsSeeker.Api.Persistence;

/// <summary>
/// A pooled connection lease. Disposing the lease closes the connection, which returns it
/// to the pool instead of tearing down the physical session.
/// </summary>
public sealed class DbConnectionLease(DbConnection connection) : IAsyncDisposable
{
    private DbConnection? _connection = connection;

    /// <summary>The live connection. Throws once the lease has been disposed.</summary>
    public DbConnection Connection =>
        _connection ?? throw new ObjectDisposedException(nameof(DbConnectionLease));

    public async ValueTask DisposeAsync()
    {
        var rented = _connection;
        _connection = null;
        if (rented is not null)
        {
            await rented.DisposeAsync().ConfigureAwait(false);
        }
    }
}
