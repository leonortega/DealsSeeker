using System.Net;
using System.Net.Http.Json;
using DealsSeeker.Shared.Contracts.AddOffer;
using DealsSeeker.Shared.Contracts.Common;
using DealsSeeker.Shared.Contracts.Offers;
using DealsSeeker.Shared.Models;
using Xunit;

namespace DealsSeeker.IntegrationTests;

public class OffersIntegrationTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    private static readonly GeoPoint NearCafe = new(40.7131, -74.0055);

    private static SearchOffersRequest Search(
        string query = "",
        bool favoritesOnly = false,
        bool includeReported = true,
        bool includeUnavailable = true) =>
        new(
            query,
            NearCafe,
            1000,
            "en",
            favoritesOnly,
            IncludeReported: includeReported,
            IncludeUnavailable: includeUnavailable);

    private static AddOfferRequest NewOffer(string description = "Cheap coffee nearby") => new(
        description,
        ["coffee", "sale"],
        [new OfferImageDto("gallery", "image/jpeg", 1, null, null, 0, null, "data:image/jpeg;base64,abc")],
        new OfferLocationDto("manual-confirmed", "My Cafe", new GeoPoint(40.7132, -74.0056)));

    [Fact]
    public async Task Search_WithoutToken_ReadsOffersForGuests()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);
        var created = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", NewOffer("Guest discovery coffee"), session.AccessToken),
            TestContext.Current.CancellationToken);
        Assert.True(created.IsSuccessStatusCode, await created.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search()), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(result);
        Assert.Contains(result!.Offers, offer => offer.Description == "Guest discovery coffee");
        Assert.All(result.Offers, offer => Assert.False(offer.IsFavorite));
    }

    [Fact]
    public async Task Search_WithoutToken_FavoritesOnlyReturnsNothing()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);
        await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", NewOffer("Guest favorites only"), session.AccessToken),
            TestContext.Current.CancellationToken);

        var response = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers/search", Search(favoritesOnly: true)),
            TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Empty(result!.Offers);
        Assert.Empty(result.Businesses);
    }

    [Fact]
    public async Task Search_WithSeededData_ReturnsOffersAndBusinessMarkers()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search(), session.AccessToken), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(result!.Offers, offer => offer.OfferId == "off-100");
        Assert.NotEmpty(result.Businesses);
    }

    [Fact]
    public async Task Search_FuzzyTypo_MatchesCoffeeOfferWithFuzzyStrategy()
    {
        // OFFERS.SEARCH.SMART.001-R2/R6: the misspelling reaches the coffee offer through
        // fuzzy matching on top of the database-side narrowing, with its strategy kept.
        // ("cofee" is not a substring of "coffee", so the matcher reports "fuzzy".)
        using var client = CreateClient();

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search("cofee")), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(result!.Offers, offer => offer.OfferId == "off-100" && offer.MatchStrategies.Contains("fuzzy"));
    }

    private static AddOfferRequest OfferWithTitle(string title, string description, GeoPoint location) => new(
        description,
        ["furniture"],
        [new OfferImageDto("gallery", "image/jpeg", 1, null, null, 0, null, "data:image/jpeg;base64,abc")],
        new OfferLocationDto("manual-confirmed", "My Shop", location),
        Title: title);

    [Fact]
    public async Task Search_TitleOnlyTerm_MatchesOffer()
    {
        // OFFERS.SEARCH.SMART.001-R2: the title is searchable content even when the
        // description and tags never contain the query term.
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "title-match@example.com");

        var created = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", OfferWithTitle("Modern sofa for living room", "Comfortable seating in great shape", NearCafe), session.AccessToken),
            TestContext.Current.CancellationToken);
        var createdOffer = await created.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.NotNull(createdOffer);

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search("sofa")), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(result!.Offers, offer => offer.OfferId == createdOffer!.OfferId);
    }

    [Fact]
    public async Task Search_TitleMatchOutranksDescriptionMatchAtEqualRelevance()
    {
        // OFFERS.SEARCH.SMART.001-R9: at equal (exact) relevance the title match ranks
        // first even when the description-only match is closer.
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "title-rank@example.com");

        var titleMatch = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", OfferWithTitle("Modern sofa for living room", "Comfortable seating in great shape", new GeoPoint(40.7141, -74.0055)), session.AccessToken),
            TestContext.Current.CancellationToken);
        var titleOffer = await titleMatch.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, titleMatch.StatusCode);

        var descriptionMatch = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", OfferWithTitle("Wooden bench", "Selling a sofa in great shape", NearCafe), session.AccessToken),
            TestContext.Current.CancellationToken);
        var descriptionOffer = await descriptionMatch.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, descriptionMatch.StatusCode);

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search("sofa")), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var titleIndex = Array.FindIndex(result!.Offers.ToArray(), offer => offer.OfferId == titleOffer!.OfferId);
        var descriptionIndex = Array.FindIndex(result.Offers.ToArray(), offer => offer.OfferId == descriptionOffer!.OfferId);
        Assert.True(titleIndex >= 0, "title-matching offer missing from results");
        Assert.True(descriptionIndex >= 0, "description-matching offer missing from results");
        Assert.True(titleIndex < descriptionIndex, $"expected title match (#{titleIndex}) before description match (#{descriptionIndex})");
    }

    [Fact]
    public async Task Search_CrossLanguageSynonym_MatchesEnglishOfferFromSpanishQuery()
    {
        // "sofá" (es) and "couch" (en) share a WordNet synset (via OMW subset lexicon).
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "cross-lang@example.com");

        var created = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", OfferWithTitle("Comfy couch", "A couch for movie nights", NearCafe), session.AccessToken),
            TestContext.Current.CancellationToken);
        var createdOffer = await created.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.NotNull(createdOffer);

        var spanishSearch = Search("sofa") with { Locale = "es" };
        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", spanishSearch), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(result!.Offers, offer => offer.OfferId == createdOffer!.OfferId);
    }

    [Theory]
    [InlineData("coffee", "off-100")]
    [InlineData("bakery", "off-101")]
    [InlineData("tea", "off-102")]
    public async Task Search_MatchesSmartQueryTerms(string query, string expectedOfferId)
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search(query), session.AccessToken), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Contains(result!.Offers, offer => offer.OfferId == expectedOfferId);
    }

    [Fact]
    public async Task Search_InvalidPageSize_ReturnsValidationProblem()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);

        var response = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/search",
            Search() with { PageSize = 0 },
            session.AccessToken), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("pageSize", await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken), StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Search_IncludesReportedAndUnavailableOffersByDefault()
    {
        using var client = CreateClient();

        var response = await client.SendAsync(Json(HttpMethod.Post, "/api/offers/search", Search()), TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(result);
        // Defaults stay inclusive (OFFERS.SEARCH.VISIBILITY.001-R1): the seeded
        // catalogue comes back whether or not an offer carries feedback.
        Assert.Contains(result!.Offers, offer => offer.OfferId == "off-100");
        Assert.Contains(result.Offers, offer => offer.OfferId == "off-101");
    }

    [Fact]
    public async Task Search_ExcludingReportedOffersDropsThemFromOffersAndMarkers()
    {
        // Uses its own offers: sibling tests report the seeded offers in this shared
        // database, so asserting on seed IDs here would be order-dependent.
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "reported-exclusion@example.com");

        var reported = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", NewOffer("Reported exclusion target"), session.AccessToken),
            TestContext.Current.CancellationToken);
        var reportedOffer = await reported.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, reported.StatusCode);
        Assert.NotNull(reportedOffer);

        var control = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers", NewOffer("Reported exclusion control"), session.AccessToken),
            TestContext.Current.CancellationToken);
        var controlOffer = await control.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, control.StatusCode);
        Assert.NotNull(controlOffer);

        var report = await client.SendAsync(Json(
            HttpMethod.Post,
            $"/api/offers/{reportedOffer!.OfferId}/report",
            new ReportOfferRequest("spam")), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, report.StatusCode);

        var response = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers/search", Search("Reported exclusion", includeReported: false)),
            TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.DoesNotContain(result!.Offers, offer => offer.OfferId == reportedOffer.OfferId);
        Assert.DoesNotContain(result.Businesses, business => business.BusinessId == reportedOffer.BusinessId);
        Assert.Contains(result.Offers, offer => offer.OfferId == controlOffer!.OfferId);
    }

    [Fact]
    public async Task Search_ExcludingUnavailableOffersDropsDownvotedOffersOnly()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client);

        var downvote = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/off-101/availability",
            new OfferAvailabilityVoteRequest(OfferAvailabilityVoteType.ThumbsDown),
            session.AccessToken), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, downvote.StatusCode);

        var response = await client.SendAsync(
            Json(HttpMethod.Post, "/api/offers/search", Search(includeUnavailable: false)),
            TestContext.Current.CancellationToken);
        var result = await response.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.DoesNotContain(result!.Offers, offer => offer.OfferId == "off-101");
        Assert.DoesNotContain(result.Businesses, business => business.BusinessId == "biz-101");
        Assert.Contains(result.Offers, offer => offer.OfferId == "off-100");
    }

    [Fact]
    public async Task CreateUpdateAndDeleteOwnedOffer()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "owner@example.com");

        var created = await client.SendAsync(Json(HttpMethod.Post, "/api/offers", NewOffer(), session.AccessToken), TestContext.Current.CancellationToken);
        var offer = await created.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.NotNull(offer);

        var owned = await (await client.SendAsync(Get("/api/account/offers", session.AccessToken), TestContext.Current.CancellationToken))
            .Content.ReadFromJsonAsync<List<OfferItemDto>>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Contains(owned!, item => item.OfferId == offer!.OfferId);

        var draft = await client.SendAsync(Get($"/api/account/offers/{offer!.OfferId}", session.AccessToken), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, draft.StatusCode);

        var updated = await client.SendAsync(Json(
            HttpMethod.Put,
            $"/api/offers/{offer.OfferId}",
            NewOffer("Updated offer text"),
            session.AccessToken), TestContext.Current.CancellationToken);
        var updatedOffer = await updated.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        Assert.Equal("Updated offer text", updatedOffer!.Description);

        var deleted = await client.SendAsync(Json(
            HttpMethod.Delete,
            $"/api/offers/{offer.OfferId}",
            new { },
            session.AccessToken), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, deleted.StatusCode);

        var afterDelete = await client.SendAsync(Get($"/api/account/offers/{offer.OfferId}", session.AccessToken), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);
    }

    [Fact]
    public async Task AnotherUserCannotUpdateOrDeleteOffer()
    {
        using var client = CreateClient();
        var owner = await RegisterAndLoginAsync(client, "owner2@example.com");
        var created = await client.SendAsync(Json(HttpMethod.Post, "/api/offers", NewOffer(), owner.AccessToken), TestContext.Current.CancellationToken);
        var offer = (await created.Content.ReadFromJsonAsync<OfferItemDto>(cancellationToken: TestContext.Current.CancellationToken))!;
        var other = await RegisterAndLoginAsync(client, "other@example.com");

        var update = await client.SendAsync(Json(
            HttpMethod.Put,
            $"/api/offers/{offer.OfferId}",
            NewOffer("hijack"),
            other.AccessToken), TestContext.Current.CancellationToken);
        var delete = await client.SendAsync(Json(
            HttpMethod.Delete,
            $"/api/offers/{offer.OfferId}",
            new { },
            other.AccessToken), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, update.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, delete.StatusCode);
    }

    [Fact]
    public async Task FavoriteAndAvailabilityVoteAreReflectedInSearch()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "votes@example.com");

        var favorite = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/off-100/favorite",
            new SetFavoriteRequest(true),
            session.AccessToken), TestContext.Current.CancellationToken);
        var vote = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/off-100/availability",
            new OfferAvailabilityVoteRequest(OfferAvailabilityVoteType.ThumbsUp),
            session.AccessToken), TestContext.Current.CancellationToken);
        var favoritesOnly = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/search",
            Search(favoritesOnly: true),
            session.AccessToken), TestContext.Current.CancellationToken);
        var result = await favoritesOnly.Content.ReadFromJsonAsync<SearchOffersResponse>(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, favorite.StatusCode);
        Assert.Equal(HttpStatusCode.OK, vote.StatusCode);
        Assert.Contains(result!.Offers, offer => offer.OfferId == "off-100" && offer.IsFavorite);
    }

    [Fact]
    public async Task FavoriteOnMissingOffer_ReturnsNotFound()
    {
        using var client = CreateClient();
        var session = await RegisterAndLoginAsync(client, "missing@example.com");

        var response = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/off-missing/favorite",
            new SetFavoriteRequest(true),
            session.AccessToken), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task ReportOffer_ReturnsOkAndUnknownOfferReturnsNotFound()
    {
        using var client = CreateClient();

        var ok = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/off-100/report",
            new ReportOfferRequest("spam")), TestContext.Current.CancellationToken);
        var missing = await client.SendAsync(Json(
            HttpMethod.Post,
            "/api/offers/off-missing/report",
            new ReportOfferRequest("spam")), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }
}
