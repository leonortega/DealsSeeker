namespace DealsSeeker.Api.Services.Auth;

/// <summary>Identity the provider vouched for; only a verified token produces one.</summary>
public sealed record GoogleIdentity(string Subject, string Email, string DisplayName);

/// <summary>
/// Verifies a Google identity token with the provider (ACCOUNT.AUTH.GOOGLE.001-R3). Client-provided
/// claims are never trusted without this check.
/// </summary>
public interface IGoogleTokenVerifier
{
    Task<GoogleIdentity?> VerifyAsync(string idToken, CancellationToken cancellationToken);
}
