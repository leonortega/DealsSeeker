using Dapper;
using DealsSeeker.Api.Persistence;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Xunit;

namespace DealsSeeker.IntegrationTests;

public class PersistenceIntegrationTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    [Fact]
    public async Task Startup_AppliedEveryMigrationExactlyOnce()
    {
        using var scope = Factory.Services.CreateScope();
        var connectionFactory = scope.ServiceProvider.GetRequiredService<IDbConnectionFactory>();
        await using var lease = await connectionFactory.RentAsync(CancellationToken.None);
        var connection = lease.Connection;

        var count = await connection.ExecuteScalarAsync<long>("SELECT COUNT(1) FROM schema_migrations;");
        var duplicates = await connection.ExecuteScalarAsync<long>(
            "SELECT COUNT(1) FROM (SELECT id FROM schema_migrations GROUP BY id HAVING COUNT(1) > 1) AS duplicated;");
        var tables = await connection.ExecuteScalarAsync<long>(
            """
            SELECT COUNT(1) FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name IN ('users', 'offers', 'offer_comments', 'suggestions', 'reports');
            """);
        var seededOffers = await connection.ExecuteScalarAsync<long>(
            "SELECT COUNT(1) FROM offers WHERE offer_id IN ('off-100', 'off-101', 'off-102');");

        Assert.Equal(ExpectedMigrationCount(), count);
        Assert.Equal(0, duplicates);
        Assert.Equal(5, tables);
        Assert.Equal(3, seededOffers);
    }

    [Fact]
    public async Task ApplyMigrationsAgain_IsIdempotent()
    {
        using var scope = Factory.Services.CreateScope();
        var runner = scope.ServiceProvider.GetRequiredService<IDatabaseMigrationRunner>();

        await runner.ApplyMigrationsAsync(CancellationToken.None);
        await runner.ApplyMigrationsAsync(CancellationToken.None);

        using var verifyScope = Factory.Services.CreateScope();
        var verifyFactory = verifyScope.ServiceProvider.GetRequiredService<IDbConnectionFactory>();
        await using var verifyLease = await verifyFactory.RentAsync(CancellationToken.None);
        var count = await verifyLease.Connection.ExecuteScalarAsync<long>("SELECT COUNT(1) FROM schema_migrations;");
        Assert.Equal(ExpectedMigrationCount(), count);
    }

    [Fact]
    public async Task ConcurrentMigrationRuns_ApplyExactlyOnce()
    {
        // APP.PERSISTENCE.001-R2: two instances starting together must not apply twice.
        using var scopeA = Factory.Services.CreateScope();
        using var scopeB = Factory.Services.CreateScope();
        var runnerA = scopeA.ServiceProvider.GetRequiredService<IDatabaseMigrationRunner>();
        var runnerB = scopeB.ServiceProvider.GetRequiredService<IDatabaseMigrationRunner>();

        await Task.WhenAll(
            runnerA.ApplyMigrationsAsync(CancellationToken.None),
            runnerB.ApplyMigrationsAsync(CancellationToken.None));

        using var verifyScope = Factory.Services.CreateScope();
        var verifyFactory = verifyScope.ServiceProvider.GetRequiredService<IDbConnectionFactory>();
        await using var verifyLease = await verifyFactory.RentAsync(CancellationToken.None);
        var connection = verifyLease.Connection;
        var count = await connection.ExecuteScalarAsync<long>("SELECT COUNT(1) FROM schema_migrations;");
        var seededOffers = await connection.ExecuteScalarAsync<long>(
            "SELECT COUNT(1) FROM offers WHERE offer_id = 'off-100';");

        Assert.Equal(ExpectedMigrationCount(), count);
        Assert.Equal(1, seededOffers);
    }

    private int ExpectedMigrationCount()
    {
        var environment = Factory.Services.GetRequiredService<IHostEnvironment>();
        return Directory.GetFiles(
            Path.Combine(environment.ContentRootPath, "Persistence", "Migrations"), "*.sql").Length;
    }
}
