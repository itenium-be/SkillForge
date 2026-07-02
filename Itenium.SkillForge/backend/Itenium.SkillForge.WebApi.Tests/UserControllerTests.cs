using System.Globalization;
using System.Security.Claims;
using Itenium.Forge.Security.OpenIddict;
using Itenium.SkillForge.Data;
using Itenium.SkillForge.Services;
using Itenium.SkillForge.WebApi.Controllers;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;

namespace Itenium.SkillForge.WebApi.Tests;

[TestFixture]
public class UserControllerTests : DatabaseTestBase
{
    private static readonly string[] SeedRoles = ["backoffice", "manager", "learner"];

    private ISkillForgeUser _user = null!;
    private UserManager<ForgeUser> _userManager = null!;
    private RoleManager<IdentityRole> _roleManager = null!;
    private UserController _sut = null!;

    [SetUp]
    public async Task Setup()
    {
        _user = Substitute.For<ISkillForgeUser>();
        _user.IsBackOffice.Returns(true);

        _userManager = CreateUserManager(Db);
        _roleManager = CreateRoleManager(Db);
        foreach (var role in SeedRoles)
        {
            if (await _roleManager.FindByNameAsync(role) == null)
            {
                await _roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        _sut = new UserController(Db, _user, _userManager);
    }

    [TearDown]
    public void UserManagerTearDown()
    {
        _userManager.Dispose();
        _roleManager.Dispose();
    }

    private async Task<ForgeUser> CreateTestUser(string userName, string firstName, string lastName, string? role = null, int? teamId = null)
    {
        var user = new ForgeUser
        {
            UserName = userName,
            Email = $"{userName}@test.local",
            EmailConfirmed = true,
            FirstName = firstName,
            LastName = lastName,
        };
        var result = await _userManager.CreateAsync(user, "TestPassword123!");
        Assert.That(result.Succeeded, Is.True, string.Join(", ", result.Errors.Select(e => e.Description)));

        if (role != null)
        {
            await _userManager.AddToRoleAsync(user, role);
        }

        if (teamId != null)
        {
            var teamIdString = teamId.Value.ToString(CultureInfo.InvariantCulture);
            await _userManager.AddClaimAsync(user, new Claim("team", teamIdString));
        }

        return user;
    }

    [Test]
    public async Task GetUsers_WhenNotBackOffice_ReturnsForbidden()
    {
        _user.IsBackOffice.Returns(false);

        var result = await _sut.GetUsers();

        Assert.That(result.Result, Is.InstanceOf<ForbidResult>());
    }

    [Test]
    public async Task GetUsers_ReturnsPagedResults()
    {
        await CreateTestUser("alice", "Alice", "A");
        await CreateTestUser("bob", "Bob", "B");
        await CreateTestUser("carol", "Carol", "C");

        var result = await _sut.GetUsers(page: 1, pageSize: 2);

        var page = result.Value!;
        Assert.That(page.TotalCount, Is.EqualTo(3));
        Assert.That(page.Items, Has.Count.EqualTo(2));
        Assert.That(page.Page, Is.EqualTo(1));
        Assert.That(page.PageSize, Is.EqualTo(2));
    }

    [Test]
    public async Task GetUsers_SortsByUserNameDescending()
    {
        await CreateTestUser("alice", "Alice", "A");
        await CreateTestUser("bob", "Bob", "B");

        var result = await _sut.GetUsers(sortBy: "userName", sortDir: "desc");

        var names = result.Value!.Items.Select(u => u.UserName).ToList();
        string[] expected = ["bob", "alice"];
        Assert.That(names, Is.EqualTo(expected));
    }

    [Test]
    public async Task GetUsers_FiltersBySearchTerm()
    {
        await CreateTestUser("alice", "Alice", "Anderson");
        await CreateTestUser("bob", "Bob", "Brown");

        var result = await _sut.GetUsers(search: "ali");

        var names = result.Value!.Items.Select(u => u.UserName).ToList();
        string[] expected = ["alice"];
        Assert.That(names, Is.EqualTo(expected));
    }

    [Test]
    public async Task GetUsers_FiltersByRole()
    {
        await CreateTestUser("alice", "Alice", "A", role: "manager");
        await CreateTestUser("bob", "Bob", "B", role: "learner");

        var result = await _sut.GetUsers(role: "manager");

        var names = result.Value!.Items.Select(u => u.UserName).ToList();
        string[] expected = ["alice"];
        Assert.That(names, Is.EqualTo(expected));
    }

    [Test]
    public async Task CreateUser_WithValidData_PersistsUserRolesAndTeams()
    {
        var request = new CreateUserRequest
        {
            UserName = "newuser",
            Email = "newuser@test.local",
            FirstName = "New",
            LastName = "User",
            Password = "TestPassword123!",
            Roles = ["manager"],
            TeamIds = [1, 2],
        };

        var result = await _sut.CreateUser(request);

        var createdResult = (CreatedAtActionResult)result.Result!;
        var dto = (UserDto)createdResult.Value!;
        Assert.That(dto.UserName, Is.EqualTo("newuser"));
        string[] expectedRoles = ["manager"];
        int[] expectedTeamIds = [1, 2];
        Assert.That(dto.Roles, Is.EquivalentTo(expectedRoles));
        Assert.That(dto.TeamIds, Is.EquivalentTo(expectedTeamIds));

        var persisted = await _userManager.FindByNameAsync("newuser");
        Assert.That(persisted, Is.Not.Null);
    }

    [Test]
    public async Task CreateUser_WithDuplicateUserName_ReturnsValidationProblem()
    {
        await CreateTestUser("dupe", "Dupe", "One");
        var request = new CreateUserRequest
        {
            UserName = "dupe",
            Email = "dupe2@test.local",
            FirstName = "Dupe",
            LastName = "Two",
            Password = "TestPassword123!",
        };

        var result = await _sut.CreateUser(request);

        Assert.That(result.Result, Is.InstanceOf<ObjectResult>());
        var objectResult = (ObjectResult)result.Result!;
        Assert.That(objectResult.StatusCode, Is.EqualTo(400));
        var body = (CreateUserErrorResponse)objectResult.Value!;
        Assert.That(body.Message, Does.Contain("already taken").IgnoreCase);
    }

    [Test]
    public async Task UpdateUser_AddsAndRemovesRolesAndTeamClaims()
    {
        var user = await CreateTestUser("editme", "Edit", "Me", role: "learner", teamId: 1);
        var request = new UpdateUserRequest
        {
            Email = "editme@test.local",
            FirstName = "Edited",
            LastName = "Me",
            Roles = ["manager"],
            TeamIds = [2],
        };

        var result = await _sut.UpdateUser(user.Id, request);

        var dto = result.Value!;
        Assert.That(dto.FirstName, Is.EqualTo("Edited"));
        string[] expectedRoles = ["manager"];
        int[] expectedTeamIds = [2];
        Assert.That(dto.Roles, Is.EquivalentTo(expectedRoles));
        Assert.That(dto.TeamIds, Is.EquivalentTo(expectedTeamIds));
    }

    private static UserManager<ForgeUser> CreateUserManager(AppDbContext db)
    {
        var store = new UserStore<ForgeUser, IdentityRole, AppDbContext>(db);
        return new UserManager<ForgeUser>(
            store,
            Options.Create(new IdentityOptions()),
            new PasswordHasher<ForgeUser>(),
            [new UserValidator<ForgeUser>()],
            [new PasswordValidator<ForgeUser>()],
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            null!,
            NullLogger<UserManager<ForgeUser>>.Instance);
    }

    private static RoleManager<IdentityRole> CreateRoleManager(AppDbContext db)
    {
        var store = new RoleStore<IdentityRole, AppDbContext>(db);
        return new RoleManager<IdentityRole>(
            store,
            [],
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            NullLogger<RoleManager<IdentityRole>>.Instance);
    }
}
