using DealsSeeker.Api.Services.Auth;
using Xunit;

namespace DealsSeeker.UnitTests.Services;

public class LoginAttemptGuardTests
{
    private sealed class FakeTimeProvider(DateTimeOffset now) : TimeProvider
    {
        private DateTimeOffset _now = now;

        public override DateTimeOffset GetUtcNow() => _now;

        public void Advance(TimeSpan duration) => _now += duration;
    }

    private static (LoginAttemptGuard Guard, FakeTimeProvider Clock) Create()
    {
        var clock = new FakeTimeProvider(new DateTimeOffset(2026, 1, 1, 12, 0, 0, TimeSpan.Zero));
        return (new LoginAttemptGuard(clock), clock);
    }

    [Fact]
    public void ThirdFailureWarnsAndFourthBlocksForFifteenMinutes()
    {
        var (guard, _) = Create();

        Assert.False(guard.RecordFailure("user@example.com").IsWarning);
        Assert.False(guard.RecordFailure("user@example.com").IsWarning);

        var warning = guard.RecordFailure("user@example.com");
        Assert.True(warning.IsWarning);
        Assert.False(warning.IsBlocked);

        var blocked = guard.RecordFailure("user@example.com");
        Assert.True(blocked.IsBlocked);
        Assert.Equal(TimeSpan.FromMinutes(15), blocked.RetryAfter);
    }

    [Fact]
    public void BlockedAccountStaysBlockedUntilItExpires_ThenTheCountResets()
    {
        var (guard, clock) = Create();
        for (var i = 0; i < 4; i++)
        {
            guard.RecordFailure("user@example.com");
        }

        Assert.True(guard.TryGetBlockedRetryAfter("user@example.com", out var remaining));
        Assert.Equal(TimeSpan.FromMinutes(15), remaining);

        clock.Advance(TimeSpan.FromMinutes(10));
        Assert.True(guard.TryGetBlockedRetryAfter("user@example.com", out remaining));
        Assert.Equal(TimeSpan.FromMinutes(5), remaining);

        clock.Advance(TimeSpan.FromMinutes(5));
        Assert.False(guard.TryGetBlockedRetryAfter("user@example.com", out _));

        // After expiry the next failure starts again from the first attempt.
        var outcome = guard.RecordFailure("user@example.com");
        Assert.False(outcome.IsWarning);
        Assert.False(outcome.IsBlocked);
    }

    [Fact]
    public void SuccessClearsTheFailureCount()
    {
        var (guard, _) = Create();

        guard.RecordFailure("user@example.com");
        guard.RecordFailure("user@example.com");
        guard.RecordSuccess("user@example.com");

        Assert.False(guard.RecordFailure("user@example.com").IsWarning);
        Assert.False(guard.RecordFailure("user@example.com").IsWarning);
        Assert.True(guard.RecordFailure("user@example.com").IsWarning);
    }

    [Fact]
    public void AttemptsAreCountedPerAccountCaseInsensitively()
    {
        var (guard, _) = Create();

        guard.RecordFailure("User@Example.com");
        guard.RecordFailure("user@example.com");
        guard.RecordFailure(" USER@example.com ");

        Assert.True(guard.RecordFailure("user@example.com").IsBlocked);
        Assert.False(guard.TryGetBlockedRetryAfter("other@example.com", out _));
    }
}
