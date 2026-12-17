using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;
using Xunit;

namespace DealsSeeker.IntegrationTests;

public class HealthIntegrationTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    [Fact]
    public async Task LiveEndpoint_ReturnsOk()
    {
        using var client = CreateClient();

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health/live", TestContext.Current.CancellationToken)).StatusCode);
    }

    [Fact]
    public void LivenessRegistration_DoesNotDependOnTheDatastore()
    {
        var registrations = Factory.Services
            .GetRequiredService<IOptions<HealthCheckServiceOptions>>()
            .Value.Registrations;

        Assert.Contains(registrations, registration => registration.Name == "self" && registration.Tags.Contains("live"));
        Assert.DoesNotContain(registrations, registration => registration.Name == "database" && registration.Tags.Contains("live"));
        Assert.Contains(registrations, registration => registration.Name == "database" && registration.Tags.Contains("ready"));
    }

    [Fact]
    public async Task ReadyEndpoint_ReturnsHealthyReport()
    {
        using var client = CreateClient();

        var response = await client.GetAsync("/health/ready", TestContext.Current.CancellationToken);
        var body = await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("Healthy", body, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("self", body, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("database", body, StringComparison.OrdinalIgnoreCase);
    }
}
