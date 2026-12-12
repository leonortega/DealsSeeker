using System.Net;
using System.Net.Http.Json;
using DealsSeeker.Api.Services.Auth;
using DealsSeeker.Shared.Contracts.Account;
using Xunit;

namespace DealsSeeker.IntegrationTests;

/// <summary>ACCOUNT.AUTH.PASSWORD.001: recovery requests never reveal account existence.</summary>
public class PasswordResetIntegrationTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task RequestPasswordReset_IsNeutralForKnownAndUnknownAddresses()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);

        var known = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/password/forgot",
            new PasswordResetRequest(session.Email)), Token);
        var unknown = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/password/forgot",
            new PasswordResetRequest("nobody@example.com")), Token);

        Assert.Equal(HttpStatusCode.Accepted, known.StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, unknown.StatusCode);
        Assert.Equal(
            await known.Content.ReadAsStringAsync(Token),
            await unknown.Content.ReadAsStringAsync(Token));
    }

    [Fact]
    public async Task RequestPasswordReset_RejectsMalformedAddress()
    {
        using var client = CreateClient();

        var response = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/password/forgot",
            new PasswordResetRequest("not-an-email")), Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task RequestPasswordReset_DoesNotStartOrChangeASession()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);

        await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/password/forgot",
            new PasswordResetRequest(session.Email)), Token);

        var profile = await client.SendAsync(Get("/api/account/me", session.AccessToken), Token);
        Assert.Equal(HttpStatusCode.OK, profile.StatusCode);
    }
}

/// <summary>ACCOUNT.AUTH.GOOGLE.001: a verified token starts the same session as password sign-in.</summary>
public class GoogleSignInIntegrationTests : IntegrationTestBase, IClassFixture<GoogleApiFactory>
{
    private readonly GoogleApiFactory _factory;

    public GoogleSignInIntegrationTests(GoogleApiFactory factory) : base(factory)
    {
        _factory = factory;
        _factory.Verifier.Identity = null;
    }

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private Task<HttpResponseMessage> SignInWithGoogleAsync(HttpClient client) =>
        client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/google",
            new GoogleSignInRequest("verified-token")), Token);

    [Fact]
    public async Task Google_SignIn_CreatesAccountAndStartsSession()
    {
        using var client = CreateClient();
        var email = $"google-{Guid.NewGuid():N}@example.com";
        _factory.Verifier.Identity = new GoogleIdentity("google-1", email, "Ada");

        var response = await SignInWithGoogleAsync(client);
        var session = await response.Content.ReadFromJsonAsync<AuthSessionDto>(Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(session);
        Assert.Equal(email, session.Email);
        Assert.StartsWith("usr-", session.UserId);

        var profile = await client.SendAsync(Get("/api/account/me", session.AccessToken), Token);
        Assert.Equal(HttpStatusCode.OK, profile.StatusCode);
    }

    [Fact]
    public async Task Google_SignIn_ReusesTheAccountForTheSameSubject()
    {
        using var client = CreateClient();
        var email = $"google-{Guid.NewGuid():N}@example.com";
        _factory.Verifier.Identity = new GoogleIdentity("google-repeat", email, "Ada");

        var first = await SignInWithGoogleAsync(client);
        var second = await SignInWithGoogleAsync(client);
        var firstSession = await first.Content.ReadFromJsonAsync<AuthSessionDto>(Token);
        var secondSession = await second.Content.ReadFromJsonAsync<AuthSessionDto>(Token);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        Assert.Equal(firstSession!.UserId, secondSession!.UserId);
        Assert.NotEqual(firstSession.AccessToken, secondSession.AccessToken);
    }

    [Fact]
    public async Task Google_SignIn_RejectedToken_ReturnsUnauthorized()
    {
        using var client = CreateClient();
        _factory.Verifier.Identity = new GoogleIdentity("google-1", "ada@example.com", "Ada");

        var response = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/google",
            new GoogleSignInRequest("rejected")), Token);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Google_CreatedAccount_CannotSignInWithAPassword()
    {
        using var client = CreateClient();
        var email = $"google-{Guid.NewGuid():N}@example.com";
        _factory.Verifier.Identity = new GoogleIdentity("google-password", email, "Ada");

        await SignInWithGoogleAsync(client);
        var login = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/login",
            new LoginRequest(email, "password1")), Token);

        Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);
    }

    [Fact]
    public async Task Google_SignIn_WithoutToken_ReturnsBadRequest()
    {
        using var client = CreateClient();

        var response = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/auth/google",
            new GoogleSignInRequest(" ")), Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
