using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using DealsSeeker.Shared.Contracts.AddOffer;
using DealsSeeker.Shared.Contracts.Common;
using DealsSeeker.Shared.Contracts.Offers;
using DealsSeeker.Shared.Models;
using DealsSeeker.Shared.Tags;

namespace DealsSeeker.Api.Services.Offers;

public sealed class InMemoryOfferService : IOfferService
{
    private const string PlaceholderImageUrl = "/images/offer-placeholder.svg";
    private const double FuzzySimilarityThreshold = 0.72d;

    private readonly ConcurrentDictionary<string, OfferRecord> _offers = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<string, OfferAvailabilityVoteType>> _availabilityVotes = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<string, byte>> _favoritesByUser = new(StringComparer.OrdinalIgnoreCase);
    private readonly object _sync = new();

    public InMemoryOfferService()
    {
        Seed();
    }

    public Task<SearchOffersResponse> SearchAsync(SearchOffersRequest request, string userId, CancellationToken cancellationToken)
    {
        var queryTokens = SplitQuery(request.Query);
        var synonymExpansions = ExpandQueryWithSynonyms(queryTokens, request.Locale);
        var isPreSearch = queryTokens.Count == 0;

        var candidates = _offers.Values
            .Where(o => o.IsActive)
            .Select(o =>
            {
                var distance = DistanceMeters(request.UserLocation, o.Location);
                var isFavorite = IsFavorite(userId, o.OfferId);
                var (terms, termFieldTiers) = BuildSearchTerms(o.Title, o.Description, o.Tags);
                var matches = EvaluateMatch(terms, termFieldTiers, queryTokens, synonymExpansions, out var relevance, out var strategies, out var fieldTier);

                return new
                {
                    Offer = o,
                    Distance = distance,
                    IsFavorite = isFavorite,
                    Matches = matches,
                    Relevance = relevance,
                    Strategies = strategies,
                    FieldTier = fieldTier
                };
            })
            .Where(x => x.Distance <= request.RadiusMeters)
            .Where(x => x.Matches)
            .Where(x => request.IncludeReported || x.Offer.ReportCount == 0)
            .Where(x => request.IncludeUnavailable || x.Offer.NegativeAvailabilityCount <= x.Offer.PositiveAvailabilityCount)
            .Where(x => !request.FavoritesOnly || x.IsFavorite)
            .OrderBy(x => x.Offer.ReportCount > 0 ? 1 : 0)
            .ThenByDescending(x => isPreSearch && x.Offer.IsPromoted)
            .ThenByDescending(x => !isPreSearch ? x.Relevance : 0d)
            .ThenByDescending(x => isPreSearch ? 0 : x.FieldTier)
            .ThenBy(x => x.Distance)
            .ToArray();

        var offerDtos = candidates
            .Select(x => new OfferItemDto(
                x.Offer.OfferId,
                x.Offer.BusinessId,
                x.Offer.BusinessName,
                x.Offer.Description,
                x.Offer.Tags,
                EnsureDisplayImageUrls(x.Offer.ImageUrls)[0],
                EnsureDisplayImageUrls(x.Offer.ImageUrls),
                x.Offer.IsActive,
                x.Offer.IsPromoted,
                x.IsFavorite,
                x.Offer.ReportCount > 0,
                x.Relevance,
                x.Strategies,
                x.Offer.Location,
                x.Distance,
                x.Offer.PositiveAvailabilityCount,
                x.Offer.NegativeAvailabilityCount,
                HasUserVoted(x.Offer.OfferId, userId),
                DisplayTitle(x.Offer.Title, x.Offer.Description)))
            .ToArray();

        var businesses = offerDtos
            .GroupBy(o => o.BusinessId, StringComparer.OrdinalIgnoreCase)
            .Select(group =>
            {
                var first = group.OrderBy(o => o.DistanceMeters).First();
                return new BusinessMarkerDto(
                    first.BusinessId,
                    first.BusinessName,
                    first.Location,
                    first.DistanceMeters);
            })
            .OrderBy(b => b.DistanceMeters)
            .ToArray();

        return Task.FromResult(new SearchOffersResponse(offerDtos, businesses));
    }

    public Task<IReadOnlyList<OfferItemDto>> GetOwnedOffersAsync(string userId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Task.FromResult<IReadOnlyList<OfferItemDto>>([]);
        }

        var offers = _offers.Values
            .Where(offer => string.Equals(offer.CreatedByUserId, userId, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(offer => offer.OfferId, StringComparer.OrdinalIgnoreCase)
            .Select(offer => new OfferItemDto(
                offer.OfferId,
                offer.BusinessId,
                offer.BusinessName,
                offer.Description,
                offer.Tags,
                EnsureDisplayImageUrls(offer.ImageUrls)[0],
                EnsureDisplayImageUrls(offer.ImageUrls),
                offer.IsActive,
                offer.IsPromoted,
                false,
                offer.ReportCount > 0,
                0d,
                ["exact"],
                offer.Location,
                0d,
                offer.PositiveAvailabilityCount,
                offer.NegativeAvailabilityCount,
                false,
                DisplayTitle(offer.Title, offer.Description)))
            .ToArray();

        return Task.FromResult<IReadOnlyList<OfferItemDto>>(offers);
    }

    public Task<AddOfferRequest?> GetOwnedOfferDraftAsync(string offerId, string userId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId) ||
            !_offers.TryGetValue(offerId, out var offer) ||
            !string.Equals(offer.CreatedByUserId, userId, StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult<AddOfferRequest?>(null);
        }

        var draft = new AddOfferRequest(
            offer.Description,
            offer.Tags,
            offer.ImageUrls.Select((imageUrl, index) => new OfferImageDto(
                Source: "gallery",
                MimeType: "image/jpeg",
                SizeBytes: 1,
                Width: null,
                Height: null,
                Order: index,
                FileName: null,
                DataUrl: imageUrl)).ToArray(),
            new OfferLocationDto("manual-confirmed", offer.BusinessName, offer.Location),
            Title: DisplayTitle(offer.Title, offer.Description));

        return Task.FromResult<AddOfferRequest?>(draft);
    }

    public Task<CommandResult> VoteAvailabilityAsync(string offerId, string userId, OfferAvailabilityVoteRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Task.FromResult(new CommandResult(false, "Authenticated user is required."));
        }

        lock (_sync)
        {
            if (!_offers.TryGetValue(offerId, out var existing))
            {
                return Task.FromResult(new CommandResult(false, "Offer not found."));
            }

            var offerVotes = _availabilityVotes.GetOrAdd(
                offerId,
                static _ => new ConcurrentDictionary<string, OfferAvailabilityVoteType>(StringComparer.OrdinalIgnoreCase));

            if (!offerVotes.TryAdd(userId, request.Vote))
            {
                return Task.FromResult(new CommandResult(false, "Availability feedback already submitted for this offer."));
            }

            var updated = request.Vote switch
            {
                OfferAvailabilityVoteType.ThumbsUp => existing with { PositiveAvailabilityCount = existing.PositiveAvailabilityCount + 1 },
                OfferAvailabilityVoteType.ThumbsDown => existing with { NegativeAvailabilityCount = existing.NegativeAvailabilityCount + 1 },
                _ => existing
            };

            _offers[offerId] = updated;
        }

        return Task.FromResult(new CommandResult(true, "Availability feedback registered."));
    }

    public Task<CommandResult> ReportAsync(string offerId, ReportOfferRequest request, CancellationToken cancellationToken)
    {
        if (!_offers.TryGetValue(offerId, out var existing))
        {
            return Task.FromResult(new CommandResult(false, "Offer not found."));
        }

        _offers[offerId] = existing with { ReportCount = existing.ReportCount + 1 };
        return Task.FromResult(new CommandResult(true, "Report registered."));
    }

    public Task<CommandResult> SetFavoriteAsync(string offerId, string userId, SetFavoriteRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Task.FromResult(new CommandResult(false, "Authenticated user is required."));
        }

        if (!_offers.ContainsKey(offerId))
        {
            return Task.FromResult(new CommandResult(false, "Offer not found."));
        }

        var favorites = _favoritesByUser.GetOrAdd(
            userId,
            static _ => new ConcurrentDictionary<string, byte>(StringComparer.OrdinalIgnoreCase));

        if (request.IsFavorite)
        {
            favorites[offerId] = 1;
            return Task.FromResult(new CommandResult(true, "Offer saved to favorites."));
        }

        favorites.TryRemove(offerId, out _);
        return Task.FromResult(new CommandResult(true, "Offer removed from favorites."));
    }

    public Task<OfferItemDto> AddAsync(AddOfferRequest request, string userId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            throw new InvalidOperationException("Authenticated user is required.");
        }

        var location = request.Location?.Position
            ?? throw new InvalidOperationException("Location is required.");

        var offerId = $"off-{Guid.NewGuid():N}"[..12];

        var normalizedTags = request.Tags
            .Select(NormalizeTag)
            .Where(tag => !string.IsNullOrWhiteSpace(tag))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        var imageUrls = (request.Images ?? [])
            .Where(image => !string.IsNullOrWhiteSpace(image.DataUrl))
            .OrderBy(image => image.Order)
            .Select(image => image.DataUrl!)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
        var displayImageUrls = EnsureDisplayImageUrls(imageUrls);

        var record = new OfferRecord(
            offerId,
            $"biz-{offerId[4..8]}",
            request.Location?.Label ?? "User Submitted Business",
            request.Description,
            normalizedTags,
            imageUrls,
            true,
            false,
            location,
            0,
            0,
            0,
            userId,
            Title: DisplayTitle(request.Title, request.Description));

        _offers[offerId] = record;

        return Task.FromResult(new OfferItemDto(
            record.OfferId,
            record.BusinessId,
            record.BusinessName,
            record.Description,
            record.Tags,
            displayImageUrls[0],
            displayImageUrls,
            record.IsActive,
            record.IsPromoted,
            false,
            false,
            0d,
            ["exact"],
            record.Location,
            0,
            record.PositiveAvailabilityCount,
            record.NegativeAvailabilityCount,
            false,
            DisplayTitle(record.Title, record.Description)));
    }

    public Task<OfferItemDto?> UpdateAsync(string offerId, AddOfferRequest request, string userId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Task.FromResult<OfferItemDto?>(null);
        }

        var location = request.Location?.Position
            ?? throw new InvalidOperationException("Location is required.");

        lock (_sync)
        {
            if (!_offers.TryGetValue(offerId, out var existing) ||
                !string.Equals(existing.CreatedByUserId, userId, StringComparison.OrdinalIgnoreCase))
            {
                return Task.FromResult<OfferItemDto?>(null);
            }

            var normalizedTags = request.Tags
                .Select(NormalizeTag)
                .Where(tag => !string.IsNullOrWhiteSpace(tag))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToArray();

            var imageUrls = (request.Images ?? [])
                .Where(image => !string.IsNullOrWhiteSpace(image.DataUrl))
                .OrderBy(image => image.Order)
                .Select(image => image.DataUrl!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToArray();
            var displayImageUrls = EnsureDisplayImageUrls(imageUrls);

            var updated = existing with
            {
                BusinessName = string.IsNullOrWhiteSpace(request.Location?.Label) ? existing.BusinessName : request.Location!.Label!,
                Description = request.Description,
                Title = DisplayTitle(request.Title, request.Description),
                Tags = normalizedTags,
                ImageUrls = imageUrls,
                Location = location
            };

            _offers[offerId] = updated;

            return Task.FromResult<OfferItemDto?>(new OfferItemDto(
                updated.OfferId,
                updated.BusinessId,
                updated.BusinessName,
                updated.Description,
                updated.Tags,
                displayImageUrls[0],
                displayImageUrls,
                updated.IsActive,
                updated.IsPromoted,
                false,
                updated.ReportCount > 0,
                0d,
                ["exact"],
                updated.Location,
                0d,
                updated.PositiveAvailabilityCount,
                updated.NegativeAvailabilityCount,
                false,
                DisplayTitle(updated.Title, updated.Description)));
        }
    }

    public Task<CommandResult> DeleteAsync(string offerId, string userId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Task.FromResult(new CommandResult(false, "Offer not found."));
        }

        lock (_sync)
        {
            if (!_offers.TryGetValue(offerId, out var existing) ||
                !string.Equals(existing.CreatedByUserId, userId, StringComparison.OrdinalIgnoreCase))
            {
                return Task.FromResult(new CommandResult(false, "Offer not found."));
            }

            _offers.TryRemove(offerId, out _);
            _availabilityVotes.TryRemove(offerId, out _);

            foreach (var favorites in _favoritesByUser.Values)
            {
                favorites.TryRemove(offerId, out _);
            }

            return Task.FromResult(new CommandResult(true, "Offer removed."));
        }
    }

    private static IReadOnlyList<string> SplitQuery(string query) =>
        Regex.Split(query ?? string.Empty, "\\s+")
            .Select(NormalizeSearchTerm)
            .Where(word => !string.IsNullOrWhiteSpace(word))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

    private static IReadOnlyDictionary<string, IReadOnlyList<string>> ExpandQueryWithSynonyms(
        IReadOnlyList<string> queryTokens,
        string? locale) =>
        TagLexicon.ExpandQueryWithRelatedTerms(queryTokens, locale, TagLexicon.SearchExpansionLimit);

    // Searchable fields in ascending priority (OFFERS.SEARCH.SMART.001-R9), mirroring the database-backed service.
    private const int DescriptionFieldTier = 1;
    private const int TagFieldTier = 2;
    private const int TitleFieldTier = 3;
    private const int MaxSearchTerms = 48;

    private static (IReadOnlyList<string> Terms, IReadOnlyList<int> Tiers) BuildSearchTerms(
        string? title,
        string description,
        IReadOnlyList<string> tags)
    {
        var fieldByTerm = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

        void AddTerm(string normalizedTerm, int tier)
        {
            if (normalizedTerm.Length > 0 &&
                (!fieldByTerm.TryGetValue(normalizedTerm, out var existing) || tier > existing))
            {
                fieldByTerm[normalizedTerm] = tier;
            }
        }

        foreach (var tag in tags)
        {
            AddTerm(NormalizeSearchTerm(tag), TagFieldTier);
        }

        foreach (Match match in Regex.Matches(description ?? string.Empty, "[\\p{L}\\p{Nd}%]+"))
        {
            AddTerm(NormalizeSearchTerm(match.Value), DescriptionFieldTier);
        }

        foreach (Match match in Regex.Matches(title ?? string.Empty, "[\\p{L}\\p{Nd}%]+"))
        {
            AddTerm(NormalizeSearchTerm(match.Value), TitleFieldTier);
        }

        var ordered = fieldByTerm
            .OrderByDescending(entry => entry.Value)
            .ThenBy(entry => entry.Key, StringComparer.OrdinalIgnoreCase)
            .Take(MaxSearchTerms)
            .ToList();

        return (
            ordered.Select(entry => entry.Key).ToArray(),
            ordered.Select(entry => entry.Value).ToArray());
    }

    private static bool EvaluateMatch(
        IReadOnlyList<string> terms,
        IReadOnlyList<int> termFieldTiers,
        IReadOnlyList<string> queryTokens,
        IReadOnlyDictionary<string, IReadOnlyList<string>> synonymExpansions,
        out double relevanceScore,
        out IReadOnlyList<string> strategies,
        out int bestFieldTier)
    {
        if (queryTokens.Count == 0)
        {
            relevanceScore = 0d;
            strategies = ["exact"];
            bestFieldTier = 0;
            return true;
        }

        var matchedStrategies = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var scoreSum = 0d;
        bestFieldTier = 0;

        foreach (var token in queryTokens)
        {
            var tokenScore = 0d;
            string? tokenStrategy = null;
            var tokenTier = 0;

            for (var i = 0; i < terms.Count; i++)
            {
                if (terms[i].Contains(token, StringComparison.OrdinalIgnoreCase))
                {
                    tokenScore = 1d;
                    tokenStrategy = "exact";
                    tokenTier = Math.Max(tokenTier, termFieldTiers[i]);
                }
            }

            if (synonymExpansions.TryGetValue(token, out var synonyms) && synonyms.Count > 0)
            {
                var synonymTier = 0;
                for (var i = 0; i < terms.Count; i++)
                {
                    if (synonyms.Any(synonym => terms[i].Contains(synonym, StringComparison.OrdinalIgnoreCase)))
                    {
                        synonymTier = Math.Max(synonymTier, termFieldTiers[i]);
                    }
                }

                if (synonymTier > 0 && tokenScore < 0.88d)
                {
                    tokenScore = 0.88d;
                    tokenStrategy = "synonym";
                    tokenTier = synonymTier;
                }
            }

            var bestFuzzy = 0d;
            var fuzzyTier = 0;
            for (var i = 0; i < terms.Count; i++)
            {
                var ratio = SimilarityRatio(token, terms[i]);
                if (ratio > bestFuzzy || (ratio == bestFuzzy && termFieldTiers[i] > fuzzyTier))
                {
                    bestFuzzy = ratio;
                    fuzzyTier = termFieldTiers[i];
                }
            }

            if (bestFuzzy >= FuzzySimilarityThreshold)
            {
                var fuzzyScore = 0.6d + (bestFuzzy * 0.3d);
                if (fuzzyScore > tokenScore)
                {
                    tokenScore = fuzzyScore;
                    tokenStrategy = "fuzzy";
                    tokenTier = fuzzyTier;
                }
            }

            if (tokenStrategy is null)
            {
                relevanceScore = 0d;
                strategies = [];
                bestFieldTier = 0;
                return false;
            }

            matchedStrategies.Add(tokenStrategy);
            scoreSum += tokenScore;
            bestFieldTier = Math.Max(bestFieldTier, tokenTier);
        }

        relevanceScore = Math.Round(scoreSum / queryTokens.Count, 4, MidpointRounding.AwayFromZero);
        strategies = matchedStrategies.OrderBy(x => x, StringComparer.OrdinalIgnoreCase).ToArray();
        return true;
    }

    private static double SimilarityRatio(string left, string right)
    {
        if (left.Length == 0 && right.Length == 0)
        {
            return 1d;
        }

        var maxLength = Math.Max(left.Length, right.Length);
        if (maxLength == 0)
        {
            return 1d;
        }

        var distance = LevenshteinDistance(left, right);
        return 1d - ((double)distance / maxLength);
    }

    private static int LevenshteinDistance(string source, string target)
    {
        var sourceLength = source.Length;
        var targetLength = target.Length;
        var matrix = new int[sourceLength + 1, targetLength + 1];

        for (var i = 0; i <= sourceLength; i++)
        {
            matrix[i, 0] = i;
        }

        for (var j = 0; j <= targetLength; j++)
        {
            matrix[0, j] = j;
        }

        for (var i = 1; i <= sourceLength; i++)
        {
            for (var j = 1; j <= targetLength; j++)
            {
                var cost = source[i - 1] == target[j - 1] ? 0 : 1;
                matrix[i, j] = Math.Min(
                    Math.Min(matrix[i - 1, j] + 1, matrix[i, j - 1] + 1),
                    matrix[i - 1, j - 1] + cost);
            }
        }

        return matrix[sourceLength, targetLength];
    }

    private static double DistanceMeters(GeoPoint from, GeoPoint to)
    {
        const double earthRadiusMeters = 6371000;
        var dLat = DegreesToRadians(to.Lat - from.Lat);
        var dLng = DegreesToRadians(to.Lng - from.Lng);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(DegreesToRadians(from.Lat)) * Math.Cos(DegreesToRadians(to.Lat)) *
                Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return earthRadiusMeters * c;
    }

    private static double DegreesToRadians(double degrees) => degrees * Math.PI / 180;

    private static string DisplayTitle(string? title, string description) =>
        string.IsNullOrWhiteSpace(title) ? description : title.Trim();

    private static string NormalizeTag(string value) => TagLexicon.NormalizeTag(value);

    private static string NormalizeSearchTerm(string value) => TagLexicon.NormalizeSearchTerm(value);

    private static IReadOnlyList<string> EnsureDisplayImageUrls(IReadOnlyList<string> imageUrls) =>
        imageUrls.Count > 0 ? imageUrls : [PlaceholderImageUrl];

    private bool HasUserVoted(string offerId, string userId)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return false;
        }

        return _availabilityVotes.TryGetValue(offerId, out var votesByUser) &&
               votesByUser.ContainsKey(userId);
    }

    private bool IsFavorite(string userId, string offerId)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return false;
        }

        return _favoritesByUser.TryGetValue(userId, out var favorites) &&
               favorites.ContainsKey(offerId);
    }

    private void Seed()
    {
        var seed = new[]
        {
            new OfferRecord(
                "off-100",
                "biz-100",
                "Main Street Cafe",
                "Buy one coffee and get one free",
                ["coffee", "breakfast"],
                [],
                true,
                true,
                new GeoPoint(40.7131, -74.0055),
                0,
                0,
                0,
                null),
            new OfferRecord(
                "off-101",
                "biz-101",
                "Broadway Market",
                "Bakery discount before closing time",
                ["bakery", "discount", "bread"],
                [],
                true,
                false,
                new GeoPoint(40.7165, -74.0035),
                0,
                0,
                0,
                null),
            new OfferRecord(
                "off-102",
                "biz-102",
                "Green Leaf Shop",
                "Fresh tea selection with seasonal promos",
                ["tea", "fresh", "seasonal"],
                [],
                true,
                false,
                new GeoPoint(40.7105, -74.0080),
                0,
                0,
                0,
                null)
        };

        foreach (var offer in seed)
        {
            _offers[offer.OfferId] = offer;
        }
    }

    private sealed record OfferRecord(
        string OfferId,
        string BusinessId,
        string BusinessName,
        string Description,
        IReadOnlyList<string> Tags,
        IReadOnlyList<string> ImageUrls,
        bool IsActive,
        bool IsPromoted,
        GeoPoint Location,
        int PositiveAvailabilityCount,
        int NegativeAvailabilityCount,
        int ReportCount,
        string? CreatedByUserId,
        string Title = "");
}
