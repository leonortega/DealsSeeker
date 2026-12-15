namespace DealsSeeker.Api.Options;

public sealed class DatabaseOptions
{
    public const string SectionName = "Database";

    /// <summary>
    /// PostgreSQL connection string. Override per environment with
    /// <c>Database__ConnectionString</c>; never commit credentials for non-local environments.
    /// </summary>
    public string ConnectionString { get; init; } =
        "Host=localhost;Port=5432;Database=dealseeker;Username=dealseeker;Password=dealseeker";
}
