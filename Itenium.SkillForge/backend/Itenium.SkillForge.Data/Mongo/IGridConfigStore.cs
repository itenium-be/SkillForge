namespace Itenium.SkillForge.Data.Mongo;

public interface IGridConfigStore
{
    Task<GridConfigDocument?> GetAsync(string userId, string gridKey);

    Task UpsertAsync(GridConfigDocument document);
}
