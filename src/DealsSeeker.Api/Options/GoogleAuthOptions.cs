namespace DealsSeeker.Api.Options;

/// <summary>
/// Google sign-in configuration (ACCOUNT.AUTH.GOOGLE.001). The client identifiers are the audiences
/// a token must be issued for; while the list is empty the Google entry point stays disabled.
/// </summary>
public sealed class GoogleAuthOptions
{
    public const string SectionName = "Auth:Google";

    /// <summary>OAuth client identifiers allowed as the token audience.</summary>
    public string[] ClientIds { get; init; } = [];

    /// <summary>Identity provider token-info endpoint used to verify a token.</summary>
    public string TokenInfoUrl { get; init; } = "https://oauth2.googleapis.com/tokeninfo";
}
