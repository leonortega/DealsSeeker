using DealsSeeker.Shared.Contracts.Account;
using DealsSeeker.Shared.Contracts.Common;

namespace DealsSeeker.Api.Services.Auth;

public interface IAuthService
{
    Task<CommandResult> RegisterAsync(RegisterUserRequest request, CancellationToken cancellationToken);

    Task<AuthSessionDto?> LoginAsync(LoginRequest request, CancellationToken cancellationToken);

    /// <summary>
    /// Requests password recovery without revealing whether the address belongs to an account
    /// (ACCOUNT.AUTH.PASSWORD.001).
    /// </summary>
    Task<CommandResult> RequestPasswordResetAsync(PasswordResetRequest request, CancellationToken cancellationToken);

    /// <summary>
    /// Verifies a Google identity token and starts the same session as password sign-in
    /// (ACCOUNT.AUTH.GOOGLE.001).
    /// </summary>
    Task<AuthSessionDto?> LoginWithGoogleAsync(GoogleSignInRequest request, CancellationToken cancellationToken);

    Task<UserProfileDto?> GetProfileByTokenAsync(string accessToken, CancellationToken cancellationToken);

    Task<CommandResult> LogoutAsync(string accessToken, CancellationToken cancellationToken);

    Task<CommandResult> UpdateAvatarAsync(string userId, SetAvatarRequest request, CancellationToken cancellationToken);
}
