using System.Text.Json;
using DealsSeeker.Api.Options;
using Microsoft.Extensions.Options;

namespace DealsSeeker.Api.Services.Auth;

/// <summary>
/// Verifies a Google identity token through the provider's token-info endpoint and checks that the
/// token was issued for this application and that its email is verified
/// (ACCOUNT.AUTH.GOOGLE.001-R3).
/// </summary>
public sealed class GoogleTokenVerifier(
    HttpClient httpClient,
    IOptions<GoogleAuthOptions> options,
    ILogger<GoogleTokenVerifier> logger) : IGoogleTokenVerifier
{
    private readonly GoogleAuthOptions _options = options.Value;

    public async Task<GoogleIdentity?> VerifyAsync(string idToken, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(idToken) || _options.ClientIds.Length == 0)
        {
            return null;
        }

        try
        {
            var url = $"{_options.TokenInfoUrl}?id_token={Uri.EscapeDataString(idToken)}";
            using var response = await httpClient.GetAsync(url, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning(
                    "Google token verification was rejected with status {StatusCode}.",
                    (int)response.StatusCode);
                return null;
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
            var payload = document.RootElement;

            if (!IsKnownAudience(ReadString(payload, "aud")) ||
                !string.Equals(ReadString(payload, "email_verified"), "true", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            var email = ReadString(payload, "email");
            var subject = ReadString(payload, "sub");
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(subject))
            {
                return null;
            }

            var displayName = ReadString(payload, "name");
            if (string.IsNullOrWhiteSpace(displayName))
            {
                displayName = email.Split('@')[0];
            }

            return new GoogleIdentity(subject, email, displayName);
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or TaskCanceledException)
        {
            logger.LogWarning(ex, "Google token verification failed.");
            return null;
        }
    }

    private bool IsKnownAudience(string? audience) =>
        audience is not null && _options.ClientIds.Contains(audience, StringComparer.Ordinal);

    private static string? ReadString(JsonElement payload, string name) =>
        payload.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;
}
