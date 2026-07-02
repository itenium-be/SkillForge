using System.Globalization;
using System.Security.Claims;
using Itenium.Forge.Security.OpenIddict;
using Itenium.SkillForge.Data;
using Itenium.SkillForge.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Itenium.SkillForge.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ISkillForgeUser _user;
    private readonly UserManager<ForgeUser> _userManager;

    public UserController(AppDbContext db, ISkillForgeUser user, UserManager<ForgeUser> userManager)
    {
        _db = db;
        _user = user;
        _userManager = userManager;
    }

    /// <summary>
    /// Get a paged, sorted and filtered list of users.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<UserDto>>> GetUsers(
        int page = 1, int pageSize = 20, string? sortBy = null, string? sortDir = "asc", string? search = null, string? role = null)
    {
        if (!_user.IsBackOffice)
        {
            return Forbid();
        }

        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Users.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(u =>
                EF.Functions.ILike(u.UserName ?? "", $"%{term}%") ||
                EF.Functions.ILike(u.Email ?? "", $"%{term}%") ||
                EF.Functions.ILike(u.FirstName ?? "", $"%{term}%") ||
                EF.Functions.ILike(u.LastName ?? "", $"%{term}%"));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            query = query.Where(u => _db.UserRoles
                .Join(_db.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => new { ur.UserId, r.Name })
                .Any(x => x.UserId == u.Id && x.Name == role));
        }

        var descending = string.Equals(sortDir, "desc", StringComparison.OrdinalIgnoreCase);
        query = sortBy?.Trim().ToLowerInvariant() switch
        {
            "email" => descending ? query.OrderByDescending(u => u.Email) : query.OrderBy(u => u.Email),
            "firstname" => descending ? query.OrderByDescending(u => u.FirstName) : query.OrderBy(u => u.FirstName),
            "lastname" => descending ? query.OrderByDescending(u => u.LastName) : query.OrderBy(u => u.LastName),
            _ => descending ? query.OrderByDescending(u => u.UserName) : query.OrderBy(u => u.UserName),
        };

        var totalCount = await query.CountAsync();
        var users = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        var items = await BuildUserDtosAsync(users);

        return new PagedResult<UserDto> { Items = items, TotalCount = totalCount, Page = page, PageSize = pageSize };
    }

    /// <summary>
    /// Get a user by ID.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<UserDto>> GetUser(string id)
    {
        if (!_user.IsBackOffice)
        {
            return Forbid();
        }

        var user = await _db.Users.FindAsync(id);
        if (user == null)
        {
            return NotFound();
        }

        var dto = (await BuildUserDtosAsync([user]))[0];
        return dto;
    }

    /// <summary>
    /// Create a new user.
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<UserDto>> CreateUser([FromBody] CreateUserRequest request)
    {
        if (!_user.IsBackOffice)
        {
            return Forbid();
        }

        var user = new ForgeUser
        {
            UserName = request.UserName,
            Email = request.Email,
            EmailConfirmed = true,
            FirstName = request.FirstName,
            LastName = request.LastName,
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            var message = string.Join(" ", result.Errors.Select(e => e.Description));
            return BadRequest(new CreateUserErrorResponse { Message = message });
        }

        if (request.Roles.Count > 0)
        {
            await _userManager.AddToRolesAsync(user, request.Roles);
        }

        foreach (var teamId in request.TeamIds)
        {
            await _userManager.AddClaimAsync(user, new Claim("team", teamId.ToString(CultureInfo.InvariantCulture)));
        }

        var dto = (await BuildUserDtosAsync([user]))[0];
        return CreatedAtAction(nameof(GetUser), new { id = user.Id }, dto);
    }

    /// <summary>
    /// Update an existing user.
    /// </summary>
    [HttpPut("{id}")]
    public async Task<ActionResult<UserDto>> UpdateUser(string id, [FromBody] UpdateUserRequest request)
    {
        if (!_user.IsBackOffice)
        {
            return Forbid();
        }

        var user = await _db.Users.FindAsync(id);
        if (user == null)
        {
            return NotFound();
        }

        user.Email = request.Email;
        user.FirstName = request.FirstName;
        user.LastName = request.LastName;
        await _userManager.UpdateAsync(user);

        var currentRoles = await _userManager.GetRolesAsync(user);
        var rolesToAdd = request.Roles.Except(currentRoles, StringComparer.Ordinal).ToList();
        var rolesToRemove = currentRoles.Except(request.Roles, StringComparer.Ordinal).ToList();
        if (rolesToAdd.Count > 0)
        {
            await _userManager.AddToRolesAsync(user, rolesToAdd);
        }

        if (rolesToRemove.Count > 0)
        {
            await _userManager.RemoveFromRolesAsync(user, rolesToRemove);
        }

        var currentClaims = await _userManager.GetClaimsAsync(user);
        var currentTeamIds = currentClaims
            .Where(c => c.Type == "team")
            .Select(c => int.Parse(c.Value, CultureInfo.InvariantCulture))
            .ToList();
        var teamsToAdd = request.TeamIds.Except(currentTeamIds).ToList();
        var teamsToRemove = currentTeamIds.Except(request.TeamIds).ToList();
        foreach (var teamId in teamsToAdd)
        {
            await _userManager.AddClaimAsync(user, new Claim("team", teamId.ToString(CultureInfo.InvariantCulture)));
        }

        foreach (var teamId in teamsToRemove)
        {
            var teamIdString = teamId.ToString(CultureInfo.InvariantCulture);
            var claim = currentClaims.First(c => c.Type == "team" && c.Value == teamIdString);
            await _userManager.RemoveClaimAsync(user, claim);
        }

        var dto = (await BuildUserDtosAsync([user]))[0];
        return dto;
    }

    private async Task<List<UserDto>> BuildUserDtosAsync(List<ForgeUser> users)
    {
        var userIds = users.Select(u => u.Id).ToList();

        var rolesByUser = await _db.UserRoles
            .Where(ur => userIds.Contains(ur.UserId))
            .Join(_db.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => new { ur.UserId, r.Name })
            .ToListAsync();

        var teamsByUser = await _db.UserClaims
            .Where(c => userIds.Contains(c.UserId) && c.ClaimType == "team")
            .ToListAsync();

        return users.Select(u => new UserDto
        {
            Id = u.Id,
            UserName = u.UserName ?? "",
            Email = u.Email ?? "",
            FirstName = u.FirstName ?? "",
            LastName = u.LastName ?? "",
            Roles = rolesByUser.Where(r => r.UserId == u.Id).Select(r => r.Name!).ToList(),
            TeamIds = teamsByUser.Where(c => c.UserId == u.Id).Select(c => int.Parse(c.ClaimValue!, CultureInfo.InvariantCulture)).ToList(),
        }).ToList();
    }
}
