using DealsSeeker.Api.Services.Auth;
using DealsSeeker.Api.Services.Locations;
using DealsSeeker.Shared.Contracts.AddOffer;
using DealsSeeker.Shared.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace DealsSeeker.IntegrationTests;

/// <summary>
/// Boots the real API pipeline against an isolated PostgreSQL database
/// (see <see cref="PostgresTestDatabase"/>).
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    private readonly PostgresTestDatabase _database;

    public string ConnectionString => _database.ConnectionString;

    public string DatabaseName => _database.DatabaseName;

    public ApiFactory()
    {
        _database = new PostgresTestDatabase();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:ConnectionString"] = ConnectionString,
                ["LoggingPersistence:EnableDatabaseSink"] = "false",
                ["Photon:BaseUrl"] = "https://photon.komoot.io/api"
            });
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _database.Dispose();
        }
    }
}

/// <summary>Replaces the external map providers with a deterministic stub.</summary>
public sealed class LocationApiFactory : ApiFactory
{
    public StubLocationLookup Lookup { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<ILocationLookupService>();
            services.AddSingleton<ILocationLookupService>(Lookup);
        });
    }
}

/// <summary>Replaces the identity provider check with a deterministic stub (ACCOUNT.AUTH.GOOGLE.001).</summary>
public sealed class GoogleApiFactory : ApiFactory
{
    public StubGoogleTokenVerifier Verifier { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IGoogleTokenVerifier>();
            services.AddSingleton<IGoogleTokenVerifier>(Verifier);
        });
    }
}

public sealed class StubGoogleTokenVerifier : IGoogleTokenVerifier
{
    public GoogleIdentity? Identity { get; set; }

    public Task<GoogleIdentity?> VerifyAsync(string idToken, CancellationToken cancellationToken) =>
        Task.FromResult(idToken == "rejected" ? null : Identity);
}

public sealed class StubLocationLookup : ILocationLookupService
{
    public IReadOnlyList<LocationSearchResultDto> SearchResults { get; set; } = [];

    public LocationSearchResultDto? ReverseResult { get; set; }

    public bool ThrowOnSearch { get; set; }

    public int SearchCalls { get; private set; }

    public int ReverseCalls { get; private set; }

    public void Reset()
    {
        SearchResults = [];
        ReverseResult = null;
        ThrowOnSearch = false;
        SearchCalls = 0;
        ReverseCalls = 0;
    }

    public Task<IReadOnlyList<LocationSearchResultDto>> SearchAsync(string query, string? language, CancellationToken cancellationToken)
    {
        SearchCalls++;
        if (ThrowOnSearch)
        {
            throw new LocationProviderUnavailableException("all providers failed");
        }

        return Task.FromResult(SearchResults);
    }

    public Task<LocationSearchResultDto?> ReverseAsync(GeoPoint point, string? language, CancellationToken cancellationToken)
    {
        ReverseCalls++;
        return Task.FromResult(ReverseResult);
    }
}
