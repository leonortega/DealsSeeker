using DealsSeeker.Shared.Models;

namespace DealsSeeker.Shared.Contracts.Offers;

public sealed record SearchOffersRequest(
    string Query,
    GeoPoint UserLocation,
    int RadiusMeters = 1000,
    string? Locale = null,
    bool FavoritesOnly = false,
    int Page = 1,
    int PageSize = 20,
    bool IncludeReported = true,
    bool IncludeUnavailable = true);
