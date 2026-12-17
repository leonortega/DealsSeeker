using Xunit;

// Every test class boots its own WebApplicationFactory host in this process. Serilog's
// host integration publishes each host's logger as the static Log.Logger, so hosts built
// concurrently overwrite one another's routing: OwaspLoggingAndMonitoringTests, which
// asserts on the database log sink of its own host, loses events to whichever host was
// built last. Running classes serially keeps each class the only live host builder for
// its duration, which is the single-host shape the production process has anyway.
[assembly: Xunit.v3.Parallelization(Mode = Xunit.Sdk.ParallelMode.None)]
