namespace DealsSeeker.Shared.Contracts.Account;

/// <summary>
/// Password recovery request (ACCOUNT.AUTH.PASSWORD.001). The response never reveals whether the
/// address belongs to an account.
/// </summary>
public sealed record PasswordResetRequest(string Email);
