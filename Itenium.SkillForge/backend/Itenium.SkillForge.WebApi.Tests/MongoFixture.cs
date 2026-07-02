using Testcontainers.MongoDb;

namespace Itenium.SkillForge.WebApi.Tests;

[SetUpFixture]
public class MongoFixture
{
    private static MongoDbContainer _container = null!;

    public static string ConnectionString { get; private set; } = null!;

    [OneTimeSetUp]
    public async Task OneTimeSetUp()
    {
        _container = new MongoDbBuilder("mongo:7")
            .Build();

        await _container.StartAsync();
        ConnectionString = _container.GetConnectionString();
    }

    [OneTimeTearDown]
    public async Task OneTimeTearDown()
    {
        await _container.DisposeAsync();
    }
}
