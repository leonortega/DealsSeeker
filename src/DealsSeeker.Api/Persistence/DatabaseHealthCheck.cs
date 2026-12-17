using Dapper;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace DealsSeeker.Api.Persistence;

/// <summary>
/// Readiness probe for the configured datastore: rents a pooled connection, runs a trivial
/// query and releases the lease (APP.HEALTH.001). The response never carries connection details.
/// </summary>
public sealed class DatabaseHealthCheck(IDbConnectionFactory connectionFactory) : IHealthCheck
{
    private static readonly TimeSpan ProbeTimeout = TimeSpan.FromSeconds(5);

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(ProbeTimeout);

        try
        {
            await using var lease = await connectionFactory.RentAsync(timeout.Token);
            await lease.Connection.ExecuteScalarAsync<int>(
                new CommandDefinition("SELECT 1;", cancellationToken: timeout.Token));

            return HealthCheckResult.Healthy("The datastore answered a probe query.");
        }
        catch (Exception exception)
        {
            return HealthCheckResult.Unhealthy(
                "The datastore did not answer the probe query.",
                exception);
        }
    }
}
