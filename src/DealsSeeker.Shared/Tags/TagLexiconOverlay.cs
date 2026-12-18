using System.Text.Json;
using System.Text.Json.Serialization;

namespace DealsSeeker.Shared.Tags;

/// <summary>
/// The hand-edited corrections merged over the generated WordNet lexicon:
/// marketplace vocabulary and brands WordNet lacks, plus relations that must
/// never be suggested. The generated data file stays untouched
/// (ADD.OFFER.TAGS.SUGGESTIONS.001-R3).
/// </summary>
public sealed class TagLexiconOverlay
{
    /// <summary>Extra related terms per language, merged into the generated entries.</summary>
    [JsonPropertyName("related")]
    public Dictionary<string, Dictionary<string, List<string>>> Related { get; init; } = [];

    /// <summary>Relations per language that are removed from the generated entries.</summary>
    [JsonPropertyName("blocked")]
    public Dictionary<string, Dictionary<string, List<string>>> Blocked { get; init; } = [];

    public static TagLexiconOverlay Load()
    {
        var assembly = typeof(TagLexiconOverlay).Assembly;
        var resourceName = assembly
            .GetManifestResourceNames()
            .FirstOrDefault(name => name.EndsWith("lexicon.overlay.json", StringComparison.Ordinal));
        if (resourceName is null)
        {
            return new TagLexiconOverlay();
        }

        using var stream = assembly.GetManifestResourceStream(resourceName);
        return stream is null
            ? new TagLexiconOverlay()
            : JsonSerializer.Deserialize<TagLexiconOverlay>(stream) ?? new TagLexiconOverlay();
    }
}
