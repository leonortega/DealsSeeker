using DealsSeeker.Shared.Avatars;
using Xunit;

namespace DealsSeeker.UnitTests.Shared;

public class AvatarCatalogTests
{
    [Fact]
    public void Options_ContainsUniqueFaceEmojis_IncludingDefault()
    {
        Assert.True(AvatarCatalog.Options.Count > 100);
        Assert.Equal(AvatarCatalog.DefaultAvatarId, AvatarCatalog.Options[0].AvatarId);
        Assert.Equal(
            AvatarCatalog.Options.Count,
            AvatarCatalog.Options.Select(option => option.AvatarId).Distinct(StringComparer.OrdinalIgnoreCase).Count());
        Assert.All(AvatarCatalog.Options, option => Assert.Equal(option.AvatarId, option.Emoji));
    }

    [Theory]
    [InlineData(null, false)]
    [InlineData("", false)]
    [InlineData("   ", false)]
    [InlineData("🙂", true)]
    [InlineData("  🙂  ", true)]
    [InlineData("🐱", true)]
    [InlineData("smile", false)]
    [InlineData("unknown", false)]
    public void IsValid_HandlesWhitespaceAndUnknown(string? avatarId, bool expected)
    {
        Assert.Equal(expected, AvatarCatalog.IsValid(avatarId));
    }

    [Theory]
    [InlineData("🙂", "🙂")]
    [InlineData("  🐱  ", "🐱")]
    [InlineData("smile", "🙂")]
    [InlineData("CAT", "🐱")]
    [InlineData("rocket", AvatarCatalog.DefaultAvatarId)]
    [InlineData(null, AvatarCatalog.DefaultAvatarId)]
    [InlineData("   ", AvatarCatalog.DefaultAvatarId)]
    [InlineData("nope", AvatarCatalog.DefaultAvatarId)]
    public void Normalize_ReturnsTrimmedValidIdLegacyOrDefault(string? avatarId, string expected)
    {
        Assert.Equal(expected, AvatarCatalog.Normalize(avatarId));
    }
}
