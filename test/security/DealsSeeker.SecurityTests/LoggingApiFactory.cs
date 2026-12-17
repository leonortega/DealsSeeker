using DealsSeeker.IntegrationTests;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace DealsSeeker.SecurityTests;

/// <summary>
/// Enables the asynchronous database log sink so tests can assert what was
/// recorded for security-relevant events. Logs live in the <c>logs</c> table of the
/// factory's disposable PostgreSQL database (the same datastore as business data).
/// </summary>
public sealed class LoggingApiFactory : ApiFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
            new Dictionary<string, string?>
            {
                ["LoggingPersistence:EnableDatabaseSink"] = "true",
                ["LoggingPersistence:ConnectionString"] = ConnectionString
            }));
    }
}
