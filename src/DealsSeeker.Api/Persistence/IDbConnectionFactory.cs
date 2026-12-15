namespace DealsSeeker.Api.Persistence;

public interface IDbConnectionFactory
{
    /// <summary>
    /// Rents an open connection from the pool. Disposing the returned lease returns the
    /// connection to the pool.
    /// </summary>
    Task<DbConnectionLease> RentAsync(CancellationToken cancellationToken);
}
