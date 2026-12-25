using Marketplace.Data;
using Marketplace.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Marketplace;

[ApiController]
[Route("api/login")]
public class LoginController(AppDbContext db) : ControllerBase
{
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> CurrentUser(CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        var user = await db.Users.Where(u => u.Id == userId)
            .Select(u => new UserResponse(u.Id, u.UserName, u.Email, u.Role))
            .SingleOrDefaultAsync(ct);
        return user is null ? Unauthorized() : user;
    }

    [HttpPost]
    public async Task<IActionResult> Login(LoginRequest model, CancellationToken ct)
    {
        var email = model.Email.Trim().ToLowerInvariant();
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email.ToLower() == email, ct);
        if (user is null || !BCrypt.Net.BCrypt.Verify(model.Password, user.PasswordHash))
            return Unauthorized("Неверный email или пароль.");

        return Ok(await HttpContext.StartSessionAsync(user));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync();
        return Ok(new { message = "Вы вышли из аккаунта." });
    }
}
