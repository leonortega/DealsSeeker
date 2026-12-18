using System.Globalization;
using System.Text;
using Lucene.Net.Tartarus.Snowball;
using Lucene.Net.Tartarus.Snowball.Ext;

namespace DealsSeeker.Shared.Tags;

public static class TagLexicon
{
    /// <summary>Search expands each query token to at most this many related terms (OFFERS.SEARCH.SMART.001-R4).</summary>
    public const int SearchExpansionLimit = 5;
    // Generated from Open Multilingual WordNet subsets by scripts/build-lexicon.py
    // (attribution in WordnetLexiconData.cs). Regenerate rather than editing by hand.
    private static readonly IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> RelatedTermsByLanguage =
        WordnetLexiconData.RelatedTermsByLanguage;

    // The generated entries with the hand-edited overlay applied (Step 3 of the
    // lexicon plan): the overlay adds marketplace vocabulary and drops blocked
    // relations, and the generated file itself is never edited.
    private static readonly IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> MergedTermsByLanguage =
        MergeOverlay(RelatedTermsByLanguage, TagLexiconOverlay.Load());

    // Stems of every dictionary term, per language: a token finds its entry
    // through the Spanish and English Snowball stemmers, so no plural
    // expansion is needed at runtime (ADD.OFFER.TAGS.SUGGESTIONS.001-R3).
    private static readonly IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> StemIndexByLanguage =
        BuildStemIndexes(MergedTermsByLanguage);

    private static string Stem(string value, string language)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return value;
        }

        SnowballProgram stemmer = string.Equals(language, "es", StringComparison.OrdinalIgnoreCase)
            ? new SpanishStemmer()
            : new EnglishStemmer();
        stemmer.SetCurrent(value);
        stemmer.Stem();
        return stemmer.Current;
    }

    /// <summary>Stems every word of a (possibly multiword) term in one language.</summary>
    private static string StemTerm(string term, string language) =>
        string.Join(
            ' ',
            term.Split(' ', StringSplitOptions.RemoveEmptyEntries).Select(word => Stem(word, language))
        );

    private static string[] StemForms(string term)
    {
        var forms = new[] { StemTerm(term, "es"), StemTerm(term, "en") }
            .Where(form => !string.IsNullOrWhiteSpace(form))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
        return forms;
    }

    private static IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> BuildStemIndexes(
        IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> dictionaries)
    {
        var indexes = new Dictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>>(StringComparer.OrdinalIgnoreCase);
        foreach (var (language, entries) in dictionaries)
        {
            var stems = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
            foreach (var (term, related) in entries)
            {
                foreach (var source in related.Prepend(term))
                {
                    foreach (var stem in StemForms(source))
                    {
                        if (!stems.TryGetValue(stem, out var list))
                        {
                            list = [];
                            stems[stem] = list;
                        }

                        foreach (var value in related.Where(value => !list.Contains(value, StringComparer.OrdinalIgnoreCase)))
                        {
                            list.Add(value);
                        }
                    }
                }
            }

            indexes[language] = stems.ToDictionary(
                entry => entry.Key,
                entry => (IReadOnlyList<string>)entry.Value,
                StringComparer.OrdinalIgnoreCase);
        }

        return indexes;
    }

    private static IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> MergeOverlay(
        IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> generated,
        TagLexiconOverlay overlay)
    {
        var merged = new Dictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>>(StringComparer.OrdinalIgnoreCase);
        var languages = generated.Keys
            .Concat(overlay.Related.Keys)
            .Concat(overlay.Blocked.Keys)
            .Distinct(StringComparer.OrdinalIgnoreCase);

        foreach (var language in languages)
        {
            var entries = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
            if (generated.TryGetValue(language, out var generatedEntries))
            {
                foreach (var (term, related) in generatedEntries)
                {
                    entries[term] = [.. related];
                }
            }

            if (overlay.Related.TryGetValue(language, out var extra))
            {
                foreach (var (term, related) in extra)
                {
                    if (!entries.TryGetValue(term, out var list))
                    {
                        list = [];
                        entries[term] = list;
                    }

                    list.AddRange(related);
                }
            }

            if (overlay.Blocked.TryGetValue(language, out var blocked))
            {
                foreach (var (term, related) in blocked)
                {
                    if (entries.TryGetValue(term, out var list))
                    {
                        list.RemoveAll(item => related.Contains(item, StringComparer.OrdinalIgnoreCase));
                    }
                }
            }

            merged[language] = entries.ToDictionary(
                entry => entry.Key,
                entry => (IReadOnlyList<string>)entry.Value.Distinct(StringComparer.OrdinalIgnoreCase).ToArray(),
                StringComparer.OrdinalIgnoreCase);
        }

        return merged;
    }

    public static string ResolveLanguageCode(string? locale)
    {
        if (string.IsNullOrWhiteSpace(locale))
        {
            return "en";
        }

        var normalized = locale.Trim();
        var separatorIndex = normalized.IndexOf('-');
        if (separatorIndex <= 0)
        {
            separatorIndex = normalized.IndexOf('_');
        }

        return (separatorIndex > 0 ? normalized[..separatorIndex] : normalized).ToLowerInvariant();
    }

    public static string NormalizeTag(string value)
    {
        var trimmed = (value ?? string.Empty)
            .Trim()
            .Trim('.', ',', ';', ':', '!', '?', '"', '\'', '(', ')', '[', ']', '{', '}')
            .ToLowerInvariant();

        return RemoveDiacritics(trimmed);
    }

    public static string NormalizeSearchTerm(string value) =>
        string.Concat(NormalizeTag(value).Where(ch => !char.IsWhiteSpace(ch)));

    public static IReadOnlyDictionary<string, IReadOnlyList<string>> ExpandQueryWithRelatedTerms(
        IReadOnlyList<string> queryTokens,
        string? locale,
        int? maxPerToken = null)
    {
        var language = ResolveLanguageCode(locale);
        var dictionary = GetDictionary(language);
        var expanded = new Dictionary<string, IReadOnlyList<string>>(StringComparer.OrdinalIgnoreCase);

        foreach (var token in queryTokens)
        {
            var normalizedToken = NormalizeSearchTerm(token);
            if (normalizedToken.Length == 0)
            {
                expanded[token] = [];
                continue;
            }

            expanded[token] = FindRelatedTerms(normalizedToken, language, dictionary, NormalizeSearchTerm)
                .Where(term => !string.Equals(term, normalizedToken, StringComparison.OrdinalIgnoreCase))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(maxPerToken ?? int.MaxValue)
                .ToArray();
        }

        return expanded;
    }

    public static IReadOnlyList<string> GetSuggestedTags(
        IEnumerable<string> selectedTags,
        string? locale,
        int maxSuggestions = 12)
    {
        var language = ResolveLanguageCode(locale);
        var dictionary = GetDictionary(language);
        var selected = selectedTags
            .Select(NormalizeTag)
            .Where(tag => !string.IsNullOrWhiteSpace(tag))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        if (selected.Length == 0)
        {
            return [];
        }

        var excluded = selected.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var suggestions = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var selectedTag in selected)
        {
            foreach (var variant in ExpandTagVariants(selectedTag, language))
            {
                suggestions.Add(variant);
            }

            foreach (var related in FindRelatedTerms(selectedTag, language, dictionary, NormalizeTag))
            {
                suggestions.Add(related);
            }
        }

        return suggestions
            .Where(suggestion => !excluded.Contains(suggestion))
            .OrderBy(suggestion => suggestion, StringComparer.OrdinalIgnoreCase)
            .Take(Math.Max(0, maxSuggestions))
            .ToArray();
    }

    private static IReadOnlyDictionary<string, IReadOnlyList<string>> GetDictionary(string language) =>
        MergedTermsByLanguage.TryGetValue(language, out var dictionary)
            ? dictionary
            : MergedTermsByLanguage["en"];

    private static IEnumerable<string> FindRelatedTerms(
        string normalizedTerm,
        string language,
        IReadOnlyDictionary<string, IReadOnlyList<string>> dictionary,
        Func<string, string> normalize)
    {
        // Multiword terms first: an exact entry wins over a stemmed one.
        if (dictionary.TryGetValue(normalizedTerm, out var exact))
        {
            foreach (var term in exact)
            {
                yield return term;
            }

            yield break;
        }

        // Stem in both languages, read the app language first and use the
        // other as fallback (the plan's cross-language rule).
        var stems = StemForms(normalizedTerm);
        var fallbackLanguage = string.Equals(language, "es", StringComparison.OrdinalIgnoreCase) ? "en" : "es";
        foreach (var index in new[] { StemIndexFor(language), StemIndexFor(fallbackLanguage) })
        {
            foreach (var stem in stems)
            {
                if (!index.TryGetValue(stem, out var related) || related.Count == 0)
                {
                    continue;
                }

                foreach (var term in related)
                {
                    yield return term;
                }

                yield break;
            }
        }

        // Typo tolerance: one edit away on words longer than five letters.
        foreach (var term in FuzzyMatches(normalizedTerm, dictionary, normalize))
        {
            yield return term;
        }
    }

    private static IReadOnlyDictionary<string, IReadOnlyList<string>> StemIndexFor(string language) =>
        StemIndexByLanguage.TryGetValue(language, out var index) ? index : StemIndexByLanguage["en"];

    private static IEnumerable<string> FuzzyMatches(
        string normalizedTerm,
        IReadOnlyDictionary<string, IReadOnlyList<string>> dictionary,
        Func<string, string> normalize)
    {
        if (normalizedTerm.Length <= 5 || normalizedTerm.Contains(' '))
        {
            yield break;
        }

        var found = 0;
        foreach (var entry in dictionary)
        {
            var key = normalize(entry.Key);
            if (key.Contains(' ') || Math.Abs(key.Length - normalizedTerm.Length) > 1 || found >= 8)
            {
                continue;
            }

            if (EditDistance(key, normalizedTerm) != 1)
            {
                continue;
            }

            foreach (var term in entry.Value)
            {
                found++;
                yield return term;
            }
        }
    }

    private static int EditDistance(string left, string right)
    {
        var previous = new int[right.Length + 1];
        var current = new int[right.Length + 1];
        for (var j = 0; j <= right.Length; j++)
        {
            previous[j] = j;
        }

        for (var i = 1; i <= left.Length; i++)
        {
            current[0] = i;
            for (var j = 1; j <= right.Length; j++)
            {
                var cost = left[i - 1] == right[j - 1] ? 0 : 1;
                current[j] = Math.Min(Math.Min(current[j - 1] + 1, previous[j] + 1), previous[j - 1] + cost);
            }

            (previous, current) = (current, previous);
        }

        return previous[right.Length];
    }

    private static IEnumerable<string> ExpandTagVariants(string value, string language)
    {
        var normalized = NormalizeTag(value);
        if (string.IsNullOrWhiteSpace(normalized))
        {
            yield break;
        }

        var variants = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            normalized,
            ToSingular(normalized, language),
            ToPlural(normalized, language)
        };

        foreach (var variant in variants.Where(variant => !string.IsNullOrWhiteSpace(variant)))
        {
            yield return variant;
        }
    }

    private static string ToSingular(string value, string language)
    {
        if (string.IsNullOrWhiteSpace(value) || value.EndsWith('%'))
        {
            return value;
        }

        if (string.Equals(language, "es", StringComparison.OrdinalIgnoreCase))
        {
            if (value.EndsWith("ces", StringComparison.OrdinalIgnoreCase) && value.Length > 3)
            {
                return value[..^3] + "z";
            }

            if (value.EndsWith('s') && value.Length > 3)
            {
                if (value.EndsWith("es", StringComparison.OrdinalIgnoreCase) &&
                    !IsVowel(value[value.Length - 3]) &&
                    !value.EndsWith("aes", StringComparison.OrdinalIgnoreCase) &&
                    !value.EndsWith("ees", StringComparison.OrdinalIgnoreCase) &&
                    !value.EndsWith("oes", StringComparison.OrdinalIgnoreCase))
                {
                    return value[..^2];
                }

                return value[..^1];
            }

            return value;
        }

        if (value.EndsWith("ies", StringComparison.OrdinalIgnoreCase) && value.Length > 3)
        {
            return value[..^3] + "y";
        }

        if ((value.EndsWith("ches", StringComparison.OrdinalIgnoreCase) ||
            value.EndsWith("shes", StringComparison.OrdinalIgnoreCase) ||
            value.EndsWith("sses", StringComparison.OrdinalIgnoreCase) ||
            value.EndsWith("xes", StringComparison.OrdinalIgnoreCase) ||
            value.EndsWith("zes", StringComparison.OrdinalIgnoreCase)) &&
            value.Length > 2)
        {
            return value[..^2];
        }

        if (value.EndsWith('s') && !value.EndsWith("ss", StringComparison.OrdinalIgnoreCase) && value.Length > 1)
        {
            return value[..^1];
        }

        return value;
    }

    private static string ToPlural(string value, string language)
    {
        if (string.IsNullOrWhiteSpace(value) || value.EndsWith('%'))
        {
            return value;
        }

        if (!string.Equals(ToSingular(value, language), value, StringComparison.OrdinalIgnoreCase))
        {
            return value;
        }

        if (string.Equals(language, "es", StringComparison.OrdinalIgnoreCase))
        {
            if (value.EndsWith('z'))
            {
                return value[..^1] + "ces";
            }

            return IsVowel(value[^1]) ? string.Concat(value, "s") : string.Concat(value, "es");
        }

        if (value.EndsWith('y') && value.Length > 1 && !IsVowel(value[^2]))
        {
            return value[..^1] + "ies";
        }

        if (value.EndsWith('s') ||
            value.EndsWith('x') ||
            value.EndsWith('z') ||
            value.EndsWith("ch", StringComparison.OrdinalIgnoreCase) ||
            value.EndsWith("sh", StringComparison.OrdinalIgnoreCase))
        {
            return string.Concat(value, "es");
        }

        return string.Concat(value, "s");
    }

    private static bool IsVowel(char value)
    {
        var lowered = char.ToLowerInvariant(value);
        return lowered is 'a' or 'e' or 'i' or 'o' or 'u';
    }

    private static string RemoveDiacritics(string value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return string.Empty;
        }

        var decomposed = value.Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);

        foreach (var character in decomposed)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(character);
            if (category != UnicodeCategory.NonSpacingMark)
            {
                builder.Append(character);
            }
        }

        return builder
            .ToString()
            .Normalize(NormalizationForm.FormC);
    }
}
