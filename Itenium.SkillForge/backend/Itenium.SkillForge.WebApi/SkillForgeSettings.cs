using Itenium.Forge.Core;
using Itenium.Forge.Settings;
using Itenium.SkillForge.Data.Mongo;

namespace Itenium.SkillForge.WebApi;

public class SkillForgeSettings : IForgeSettings
{
    public ForgeSettings Forge { get; set; } = new();

    public MongoSettings MongoDb { get; set; } = new();
}
