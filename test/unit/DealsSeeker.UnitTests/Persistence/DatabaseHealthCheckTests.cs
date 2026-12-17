using System.Data.Common;
using DealsSeeker.Api.Persistence;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Xunit;

namespace DealsSeeker.UnitTests.Persistence;

public sealed class DatabaseHealthCheckTests
{
    [Fact]
    public async Task UnreachableDatastore_ReturnsUnhealthy()
    {
        var check = new DatabaseHealthCheck(new ThrowingConnectionFactory());

        var result = await check.CheckHealthAsync(new HealthCheckContext(), CancellationToken.None);

        Assert.Equal(HealthStatus.Unhealthy, result.Status);
    }

    [Fact]
    public async Task CanceledProbe_ReturnsUnhealthy()
    {
        using var canceled = new CancellationTokenSource();
        await canceled.CancelAsync();
        var check = new DatabaseHealthCheck(new HangingConnectionFactory());

        var result = await check.CheckHealthAsync(new HealthCheckContext(), canceled.Token);

        Assert.Equal(HealthStatus.Unhealthy, result.Status);
    }

    private sealed class ThrowingConnectionFactory : IDbConnectionFactory
    {
        public Task<DbConnectionLease> RentAsync(CancellationToken cancellationToken) =>
            Task.FromException<DbConnectionLease>(new InvalidOperationException("connection refused"));
    }

    private sealed class HangingConnectionFactory : IDbConnectionFactory
    {
        public async Task<DbConnectionLease> RentAsync(CancellationToken cancellationToken)
        {
            await Task.Delay(Timeout.Infinite, cancellationToken);
            throw new InvalidOperationException("unreachable");
        }
    }
}
