using System.Net.Mail;
using Marketplace.Data;
using Marketplace.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Marketplace;

[ApiController]
[Route("api/registration")]
public class RegistrationController(AppDbContext db, RegistrationCodes codes) : ControllerBase
{
    [HttpPost("send-code")]
    public async Task<IActionResult> SendCode(SendCodeDto model, CancellationToken ct)
    {
        var email = model.Email.Trim().ToLowerInvariant();
        if (!MailAddress.TryCreate(email, out var address) || address.Address != email)
            return BadRequest("Укажи один корректный email.");

        if (await db.Users.AnyAsync(u => u.Email.ToLower() == email, ct))
            return Conflict("Email уже зарегистрирован.");

        var seconds = await codes.SendAsync(email, ct);
        if (seconds == 0) return Accepted(new { message = "Код подтверждения отправлен." });

        Response.Headers.RetryAfter = seconds.ToString();
        return StatusCode(StatusCodes.Status429TooManyRequests, new
        {
            message = $"Повторить отправку можно через {seconds} сек.",
            retryAfterSeconds = seconds
        });
    }

    [HttpPost("verify-code")]
    public async Task<IActionResult> VerifyCode(VerifyCodeDto model)
    {
        var result = await codes.VerifyAsync(model.Email.Trim().ToLowerInvariant(), model.Code);
        return result.Status switch
        {
            CodeStatus.Verified => Ok(new { registrationToken = result.Token }),
            CodeStatus.Invalid => BadRequest(new
            {
                message = "Неверный код подтверждения.",
                result.AttemptsLeft
            }),
            CodeStatus.Expired => BadRequest("Код недействителен. Запроси новый."),
            CodeStatus.Exhausted => BadRequest("Попытки закончились. Запроси новый код."),
            _ => Conflict("Запись изменилась. Повтори проверку кода.")
        };
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(UserModel model, CancellationToken ct)
    {
        var name = model.UserName.Trim();
        if (name.Length < 2) return BadRequest("Имя должно содержать минимум 2 символа.");

        var email = await codes.GetEmailAsync(model.RegistrationToken);
        if (email is null)
            return BadRequest("Токен истёк или уже использован. Подтверди email заново.");

        if (await db.Users.AnyAsync(u => u.Email.ToLower() == email, ct))
            return Conflict("Email уже зарегистрирован.");
        if (await db.Users.AnyAsync(u => u.UserName.ToLower() == name.ToLower(), ct))
            return Conflict("Имя пользователя уже занято.");

        var user = new User
        {
            UserName = name,
            Email = email,
            Role = model.Role,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(model.Password)
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        await codes.CompleteAsync(model.RegistrationToken);
        return StatusCode(StatusCodes.Status201Created, await HttpContext.StartSessionAsync(user));
    }
}
