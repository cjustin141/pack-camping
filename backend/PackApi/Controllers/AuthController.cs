using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace PackApi.Controllers;

public record Credentials([Required, EmailAddress] string Email, [Required] string Password);
public record AccountResponse(int Id, string Email);

[ApiController]
[Route("api/auth")]
[AutoValidateAntiforgeryToken]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class AuthController(UserManager<IdentityUser<int>> users,
    SignInManager<IdentityUser<int>> sessions, IAntiforgery antiforgery) : ControllerBase
{
    [HttpGet("csrf")]
    public IActionResult Csrf() =>
        Ok(new { token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken });

    [HttpPost("register")]
    public async Task<IActionResult> Register(Credentials request)
    {
        var user = new IdentityUser<int> { UserName = request.Email, Email = request.Email };
        IdentityResult result;
        try
        {
            result = await users.CreateAsync(user, request.Password);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "EmailIndex" or "UserNameIndex" })
        {
            // Another request registered the same address after Identity's lookup.
            ModelState.AddModelError("email", "This email is already registered.");
            return ValidationProblem(ModelState);
        }

        if (result.Succeeded) return StatusCode(StatusCodes.Status201Created);
        foreach (var error in result.Errors)
        {
            if (error.Code == nameof(IdentityErrorDescriber.DuplicateUserName)) continue;
            var field = error.Code.StartsWith("Password", StringComparison.Ordinal) ? "password" : "email";
            ModelState.AddModelError(field, error.Description);
        }
        return ValidationProblem(ModelState);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AccountResponse>> Login(Credentials request)
    {
        var user = await users.FindByEmailAsync(request.Email);
        if (user is null || !(await sessions.PasswordSignInAsync(user, request.Password,
                isPersistent: false, lockoutOnFailure: true)).Succeeded)
            return Unauthorized(new { message = "Invalid email or password." });

        return new AccountResponse(user.Id, user.Email!);
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<AccountResponse>> Me()
    {
        var user = await users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        return new AccountResponse(user.Id, user.Email!);
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await sessions.SignOutAsync();
        return NoContent();
    }
}
