namespace DealsSeeker.Shared.Contracts.Account;

/// <summary>
/// Google identity token exchanged for an application session (ACCOUNT.AUTH.GOOGLE.001). The token
/// is verified with the identity provider before any account is resolved or created.
/// </summary>
public sealed record GoogleSignInRequest(string IdToken);
