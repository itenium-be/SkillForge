using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Itenium.SkillForge.Data.Mongo;

public class GridConfigDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = ObjectId.GenerateNewId().ToString();

    public string UserId { get; set; } = "";

    public string GridKey { get; set; } = "";

    public IList<string> ColumnOrder { get; set; } = [];

    public IDictionary<string, bool> ColumnVisibility { get; set; } = new Dictionary<string, bool>(StringComparer.Ordinal);

    public int PageSize { get; set; }

    public IList<GridSortDescriptor> Sort { get; set; } = [];

    public IList<GridFilterDescriptor> Filters { get; set; } = [];

    public DateTime UpdatedAt { get; set; }
}

public class GridSortDescriptor
{
    public string Id { get; set; } = "";

    public bool Desc { get; set; }
}

public class GridFilterDescriptor
{
    public string Id { get; set; } = "";

    public string Value { get; set; } = "";
}
