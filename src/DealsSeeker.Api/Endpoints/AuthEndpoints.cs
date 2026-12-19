using DealsSeeker.Api.Responses;
using DealsSeeker.Api.Security;
using DealsSeeker.Api.Services.Auth;
using DealsSeeker.Api.Validation;
using DealsSeeker.Shared.Contracts.Account;

namespace DealsSeeker.Api.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/auth");

        group.MapPost("/register", async (
                RegisterUserRequest request,
                IAuthService auth,
                ILoggerFactory loggerFactory,
                CancellationToken cancellationToken) =>
            {
                loggerFactory.CreateLogger("DealsSeeker.Auth")
                    .LogInformation("Register request received for email {Email}", request.Email);

                var result = await auth.RegisterAsync(request, cancellationToken);
                return result.Success ? Results.Ok(result) : Results.BadRequest(result);
            })
            .WithValidation<RegisterUserRequest>()
            .WithName("RegisterUser")
            .WithSummary("ACCOUNT.AUTH.REGISTER.001: Create a new user account.");

        group.MapPost("/login", async (LoginRequest request, IAuthService auth, LoginAttemptGuard attempts, CancellationToken cancellationToken) =>
            {
                // ACCOUNT.AUTH.LOGIN.001-R17: a blocked account is refused before
                // any credential check, whatever password is presented.
                if (attempts.TryGetBlockedRetryAfter(request.Email, out var blockedFor))
                {
                    return BlockedResult(blockedFor);
                }

                var session = await auth.LoginAsync(request, cancellationToken);
                if (session is not null)
                {
                    attempts.RecordSuccess(request.Email);
                    return Results.Ok(session);
                }

                var outcome = attempts.RecordFailure(request.Email);
                if (outcome.IsBlocked)
                {
                    return BlockedResult(outcome.RetryAfter);
                }

                if (outcome.IsWarning)
                {
                    return Results.Problem(
                        title: "Invalid credentials.",
                        detail: "One attempt remains before the account is blocked for 15 minutes.",
                        statusCode: StatusCodes.Status401Unauthorized,
                        extensions: new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
                        {
                            ["code"] = "LOGIN_ATTEMPT_WARNING",
                            ["attemptsRemaining"] = 1
                        });
                }

                return Results.Unauthorized();
            })
            .WithValidation<LoginRequest>()
            .WithName("LoginUser")
            .WithSummary("ACCOUNT.AUTH.LOGIN.001: Authenticate user and start session.");

        group.MapPost("/google", async (GoogleSignInRequest request, IAuthService auth, CancellationToken cancellationToken) =>
            {
                var session = await auth.LoginWithGoogleAsync(request, cancellationToken);
                return session is null ? Results.Unauthorized() : Results.Ok(session);
            })
            .WithValidation<GoogleSignInRequest>()
            .WithName("LoginWithGoogle")
            .WithSummary("ACCOUNT.AUTH.GOOGLE.001: Verify a Google identity token and start the session.");

        group.MapPost("/password/forgot", async (
                PasswordResetRequest request,
                IAuthService auth,
                CancellationToken cancellationToken) =>
            {
                var result = await auth.RequestPasswordResetAsync(request, cancellationToken);
                // The same accepted reply is returned whether or not the address has an account
                // (ACCOUNT.AUTH.PASSWORD.001-R3/R5).
                return result.Success ? Results.Accepted(value: result) : Results.BadRequest(result);
            })
            .WithValidation<PasswordResetRequest>()
            .WithName("RequestPasswordReset")
            .WithSummary("ACCOUNT.AUTH.PASSWORD.001: Request password recovery without revealing account existence.");

        group.MapPost("/logout", async (
                ICurrentUser currentUser,
                IAuthService auth,
                ISessionCache sessionCache,
                CancellationToken cancellationToken) =>
            {
                var accessToken = currentUser.AccessToken;
                if (string.IsNullOrWhiteSpace(accessToken))
                {
                    return Results.Unauthorized();
                }

                var result = await auth.LogoutAsync(accessToken, cancellationToken);

                // The session is revoked in the cache immediately, so it stops working before the
                // cache entry would have expired.
                sessionCache.Revoke(accessToken);

                return result.Success ? Results.Ok(result) : Results.Unauthorized();
            })
            .RequireAuthorization()
            .WithName("LogoutUser")
            .WithSummary("ACCOUNT.PROFILE.001: End authenticated session.");

        return app;
    }

    private static IResult BlockedResult(TimeSpan retryAfter) =>
        ApiResults.RateLimited(
            retryAfter,
            code: "ACCOUNT_BLOCKED",
            title: "Account blocked.",
            detail: "Too many failed sign-in attempts. The account is blocked for 15 minutes; recover the password to regain access sooner.");
}
