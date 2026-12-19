using System.Collections.Concurrent;

namespace DealsSeeker.Api.Services.Auth;

/// <summary>The outcome of recording one more failed sign-in attempt.</summary>
/// <param name="IsWarning">The attempt budget is nearly exhausted.</param>
/// <param name="IsBlocked">The account is now blocked; <paramref name="RetryAfter"/> is the remaining block.</param>
public readonly record struct LoginFailureOutcome(bool IsWarning, bool IsBlocked, TimeSpan RetryAfter);

/// <summary>
/// Counts consecutive failed password sign-ins per account and blocks the
/// account from the fourth failure for fifteen minutes
/// (ACCOUNT.AUTH.LOGIN.001-R17). The third failure is the warning; a
/// successful sign-in clears the count and an expired block resets it.
/// In-memory like the session cache: a restart clears the counts.
/// </summary>
public sealed class LoginAttemptGuard(TimeProvider timeProvider)
{
    public const int WarningThreshold = 3;
    public const int BlockThreshold = 4;
    public static readonly TimeSpan BlockDuration = TimeSpan.FromMinutes(15);

    private sealed class AttemptState
    {
        public int Failures;
        public DateTimeOffset? BlockedUntil;
    }

    private readonly ConcurrentDictionary<string, AttemptState> _attempts = new(StringComparer.OrdinalIgnoreCase);
    private readonly Lock _gate = new();

    public bool TryGetBlockedRetryAfter(string email, out TimeSpan retryAfter)
    {
        lock (_gate)
        {
            retryAfter = default;
            if (!_attempts.TryGetValue(Normalize(email), out var state) || state.BlockedUntil is null)
            {
                return false;
            }

            var remaining = state.BlockedUntil.Value - timeProvider.GetUtcNow();
            if (remaining > TimeSpan.Zero)
            {
                retryAfter = remaining;
                return true;
            }

            // The block has expired: the account starts over.
            _attempts.TryRemove(Normalize(email), out _);
            return false;
        }
    }

    public LoginFailureOutcome RecordFailure(string email)
    {
        lock (_gate)
        {
            var state = _attempts.GetOrAdd(Normalize(email), _ => new AttemptState());
            if (state.BlockedUntil is { } blockedUntil && blockedUntil > timeProvider.GetUtcNow())
            {
                return new LoginFailureOutcome(false, true, blockedUntil - timeProvider.GetUtcNow());
            }

            if (state.BlockedUntil is not null)
            {
                // An expired block resets the count before this failure is counted.
                state.Failures = 0;
                state.BlockedUntil = null;
            }

            state.Failures++;
            if (state.Failures >= BlockThreshold)
            {
                state.BlockedUntil = timeProvider.GetUtcNow() + BlockDuration;
                return new LoginFailureOutcome(false, true, BlockDuration);
            }

            return new LoginFailureOutcome(state.Failures >= WarningThreshold, false, default);
        }
    }

    public void RecordSuccess(string email)
    {
        _attempts.TryRemove(Normalize(email), out _);
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();
}
