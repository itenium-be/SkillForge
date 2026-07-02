using Itenium.SkillForge.Data.Mongo;
using Itenium.SkillForge.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Itenium.SkillForge.WebApi.Controllers;

[ApiController]
[Route("api/grid-config")]
[Authorize]
public class GridConfigController : ControllerBase
{
    private readonly IGridConfigStore _store;
    private readonly ISkillForgeUser _user;

    public GridConfigController(IGridConfigStore store, ISkillForgeUser user)
    {
        _store = store;
        _user = user;
    }

    /// <summary>
    /// Get the current user's saved configuration for a grid.
    /// </summary>
    [HttpGet("{gridKey}")]
    public async Task<ActionResult<GridConfigDocument>> GetGridConfig(string gridKey)
    {
        var document = await _store.GetAsync(_user.UserId ?? "", gridKey);
        if (document == null)
        {
            return NoContent();
        }

        return document;
    }

    /// <summary>
    /// Save the current user's configuration for a grid.
    /// </summary>
    [HttpPut("{gridKey}")]
    public async Task<IActionResult> SaveGridConfig(string gridKey, [FromBody] GridConfigDocument document)
    {
        document.UserId = _user.UserId ?? "";
        document.GridKey = gridKey;
        document.UpdatedAt = DateTime.UtcNow;

        await _store.UpsertAsync(document);
        return NoContent();
    }
}
