using MongoDB.Driver;

namespace Itenium.SkillForge.Data.Mongo;

public class GridConfigStore : IGridConfigStore
{
    private readonly IMongoCollection<GridConfigDocument> _collection;

    public GridConfigStore(IMongoClient client, MongoSettings settings)
    {
        var database = client.GetDatabase(settings.Database);
        _collection = database.GetCollection<GridConfigDocument>("gridConfigs");
    }

    public async Task<GridConfigDocument?> GetAsync(string userId, string gridKey)
    {
        return await _collection
            .Find(d => d.UserId == userId && d.GridKey == gridKey)
            .FirstOrDefaultAsync();
    }

    public async Task UpsertAsync(GridConfigDocument document)
    {
        var filter = Builders<GridConfigDocument>.Filter.Where(d => d.UserId == document.UserId && d.GridKey == document.GridKey);

        var existingId = await _collection.Find(filter).Project(d => d.Id).FirstOrDefaultAsync();
        if (existingId != null)
        {
            document.Id = existingId;
        }

        await _collection.ReplaceOneAsync(filter, document, new ReplaceOptions { IsUpsert = true });
    }
}
