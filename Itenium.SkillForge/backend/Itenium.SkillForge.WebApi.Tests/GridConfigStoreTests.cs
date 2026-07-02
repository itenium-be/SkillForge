using Itenium.SkillForge.Data.Mongo;
using MongoDB.Driver;

namespace Itenium.SkillForge.WebApi.Tests;

[TestFixture]
public class GridConfigStoreTests
{
    private MongoClient _client = null!;
    private string _databaseName = null!;
    private GridConfigStore _sut = null!;

    [SetUp]
    public void Setup()
    {
        _databaseName = $"test_{Guid.NewGuid():N}";
        _client = new MongoClient(MongoFixture.ConnectionString);
        _sut = new GridConfigStore(_client, new MongoSettings { ConnectionString = MongoFixture.ConnectionString, Database = _databaseName });
    }

    [TearDown]
    public void TearDown()
    {
        _client.DropDatabase(_databaseName);
        _client.Dispose();
    }

    [Test]
    public async Task UpsertAsync_ThenGetAsync_RoundtripsAllFields()
    {
        var document = new GridConfigDocument
        {
            UserId = "user-1",
            GridKey = "users-grid",
            ColumnOrder = ["userName", "email"],
            ColumnVisibility = new Dictionary<string, bool>(StringComparer.Ordinal) { ["email"] = false },
            PageSize = 25,
            Sort = [new GridSortDescriptor { Id = "userName", Desc = true }],
            Filters = [new GridFilterDescriptor { Id = "role", Value = "manager" }],
            UpdatedAt = DateTime.UtcNow,
        };

        await _sut.UpsertAsync(document);
        var result = await _sut.GetAsync("user-1", "users-grid");

        Assert.That(result, Is.Not.Null);
        Assert.That(result!.ColumnOrder, Is.EqualTo(document.ColumnOrder));
        Assert.That(result.ColumnVisibility["email"], Is.False);
        Assert.That(result.PageSize, Is.EqualTo(25));
        Assert.That(result.Sort[0].Id, Is.EqualTo("userName"));
        Assert.That(result.Sort[0].Desc, Is.True);
        Assert.That(result.Filters[0].Value, Is.EqualTo("manager"));
    }

    [Test]
    public async Task GetAsync_ForUnknownKey_ReturnsNull()
    {
        var result = await _sut.GetAsync("nobody", "no-grid");

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task UpsertAsync_OverwritesPreviousConfigForSameKey()
    {
        await _sut.UpsertAsync(new GridConfigDocument { UserId = "user-1", GridKey = "users-grid", PageSize = 10 });
        await _sut.UpsertAsync(new GridConfigDocument { UserId = "user-1", GridKey = "users-grid", PageSize = 50 });

        var result = await _sut.GetAsync("user-1", "users-grid");

        Assert.That(result!.PageSize, Is.EqualTo(50));
    }

    [Test]
    public async Task GetAsync_DoesNotReturnAnotherUsersConfig()
    {
        await _sut.UpsertAsync(new GridConfigDocument { UserId = "user-1", GridKey = "users-grid", PageSize = 10 });

        var result = await _sut.GetAsync("user-2", "users-grid");

        Assert.That(result, Is.Null);
    }
}
