using System.Text.Json;
using System.Text.Json.Serialization;
using DealsSeeker.Shared.Tags;
using Xunit;

namespace DealsSeeker.UnitTests.Shared;

/// <summary>
/// The tag-suggestion golden set: realistic Argentine-Spanish and English offer
/// descriptions with the tags a user would expect, tracked as precision and
/// recall so every lexicon change is measured instead of guessed
/// (ADD.OFFER.TAGS.SUGGESTIONS.001-R3).
/// </summary>
public class TagSuggestionGoldenSetTests(ITestOutputHelper output)
{
    private sealed record GoldenCase(
        [property: JsonPropertyName("locale")] string Locale,
        [property: JsonPropertyName("description")] string Description,
        [property: JsonPropertyName("selectedTags")] string[] SelectedTags,
        [property: JsonPropertyName("expected")] string[] Expected);

    private static readonly GoldenCase[] Cases = LoadCases();

    private static GoldenCase[] LoadCases()
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Shared", "tag-suggestions-golden-set.json");
        return JsonSerializer.Deserialize<GoldenCase[]>(File.ReadAllText(path)) ?? [];
    }

    [Fact]
    public void GoldenSet_CoversBothLanguagesWithAtLeastOneHundredCases()
    {
        Assert.True(Cases.Length >= 100, $"golden set has {Cases.Length} cases");
        Assert.Contains(Cases, golden => TagLexicon.ResolveLanguageCode(golden.Locale) == "es");
        Assert.Contains(Cases, golden => TagLexicon.ResolveLanguageCode(golden.Locale) == "en");
        Assert.All(Cases, golden =>
        {
            Assert.False(string.IsNullOrWhiteSpace(golden.Description));
            Assert.NotEmpty(golden.SelectedTags);
            Assert.NotEmpty(golden.Expected);
        });
    }

    [Fact]
    public void Suggestions_KeepTheGoldenSetBaseline()
    {
        var overall = new Score();
        foreach (var language in Cases.GroupBy(golden => TagLexicon.ResolveLanguageCode(golden.Locale)))
        {
            var score = new Score();
            foreach (var golden in language)
            {
                var suggestions = TagLexicon.GetSuggestedTags(golden.SelectedTags, golden.Locale);
                score.Add(
                    golden.Expected.Select(TagLexicon.NormalizeTag).ToHashSet(),
                    suggestions.ToHashSet()
                );
            }

            output.WriteLine(
                $"{language.Key}: cases={language.Count()} recall={score.Recall:F3} " +
                $"precision={score.Precision:F3} hit-rate={score.HitRate:F3}"
            );
            overall.Append(score);

            // Floors sit just under the measured baseline: a lexicon change that
            // loses matches fails the suite instead of silently regressing.
            Assert.True(score.Recall >= 0.75, $"{language.Key} recall dropped to {score.Recall:F3}");
            Assert.True(score.Precision >= 0.14, $"{language.Key} precision dropped to {score.Precision:F3}");
            Assert.True(score.HitRate >= 0.9, $"{language.Key} hit rate dropped to {score.HitRate:F3}");
        }

        output.WriteLine(
            $"overall: cases={Cases.Length} recall={overall.Recall:F3} " +
            $"precision={overall.Precision:F3} hit-rate={overall.HitRate:F3}"
        );
    }

    private sealed class Score
    {
        private int _expected;
        private int _suggested;
        private int _matched;
        private int _hits;

        public double Recall => _expected == 0 ? 0 : (double)_matched / _expected;

        public double Precision => _suggested == 0 ? 0 : (double)_matched / _suggested;

        public double HitRate => _cases == 0 ? 0 : (double)_hits / _cases;

        private int _cases;

        public void Add(HashSet<string> expected, HashSet<string> suggested)
        {
            var matched = expected.Count(suggested.Contains);
            _cases++;
            _expected += expected.Count;
            _suggested += suggested.Count;
            _matched += matched;
            _hits += matched > 0 ? 1 : 0;
        }

        public void Append(Score other)
        {
            _cases += other._cases;
            _expected += other._expected;
            _suggested += other._suggested;
            _matched += other._matched;
            _hits += other._hits;
        }
    }
}
