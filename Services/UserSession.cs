using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace Marketplace.Services;

public static class UserSession
{
    public static bool TryGetUserId(this ClaimsPrincipal user, out Guid id) =>
        Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out id) && id != Guid.Empty;

    public static async Task<UserResponse> StartSessionAsync(this HttpContext context, User user)
    {
        const string scheme = CookieAuthenticationDefaults.AuthenticationScheme;
        var identity = new ClaimsIdentity(
        [
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.UserName),
            new Claim(ClaimTypes.Role, user.Role.ToString())
        ], scheme);

        await context.SignInAsync(scheme, new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = true });

        return new UserResponse(user.Id, user.UserName, user.Email, user.Role);
    }
}

public sealed record UserResponse(Guid Id, string UserName, string Email, UserRole Role);
