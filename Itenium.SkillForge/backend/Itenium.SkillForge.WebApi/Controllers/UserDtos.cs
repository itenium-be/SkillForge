namespace Itenium.SkillForge.WebApi.Controllers;

public class UserDto
{
    public string Id { get; set; } = "";

    public string UserName { get; set; } = "";

    public string Email { get; set; } = "";

    public string FirstName { get; set; } = "";

    public string LastName { get; set; } = "";

    public IList<string> Roles { get; set; } = [];

    public IList<int> TeamIds { get; set; } = [];
}

public class CreateUserRequest
{
    public string UserName { get; set; } = "";

    public string Email { get; set; } = "";

    public string FirstName { get; set; } = "";

    public string LastName { get; set; } = "";

    public string Password { get; set; } = "";

    public IList<string> Roles { get; set; } = [];

    public IList<int> TeamIds { get; set; } = [];
}

public class UpdateUserRequest
{
    public string Email { get; set; } = "";

    public string FirstName { get; set; } = "";

    public string LastName { get; set; } = "";

    public IList<string> Roles { get; set; } = [];

    public IList<int> TeamIds { get; set; } = [];
}

public class CreateUserErrorResponse
{
    public string Message { get; set; } = "";
}
