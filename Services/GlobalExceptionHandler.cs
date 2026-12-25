using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using StackExchange.Redis;

namespace Marketplace.Services;

public sealed class GlobalExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, title) = exception switch
        {
            EmailDeliveryException => (503, exception.Message),
            RedisConnectionException or RedisTimeoutException => (503, "Сервис регистрации временно недоступен."),
            DbUpdateConcurrencyException => (409, "Данные изменились. Обнови страницу и попробуй снова."),
            DbUpdateException { InnerException: PostgresException postgres } => DatabaseError(postgres),
            _ => InternalError
        };

        await Results.Problem(statusCode: status, title: title).ExecuteAsync(context);
        return true;
    }

    private static readonly (int, string) InternalError = (500, "Внутренняя ошибка сервера.");

    private static (int, string) DatabaseError(PostgresException error) =>
        (error.SqlState, error.ConstraintName) switch
        {
            (PostgresErrorCodes.UniqueViolation, "IX_Users_Email" or "UX_Users_Email_Lower")
                => (409, "Email уже зарегистрирован."),
            (PostgresErrorCodes.UniqueViolation, "IX_Users_UserName" or "UX_Users_UserName_Lower")
                => (409, "Имя пользователя уже занято."),
            (PostgresErrorCodes.UniqueViolation, "IX_Reviews_ProductId_AuthorId")
                => (409, "Вы уже оставили отзыв на этот товар."),
            (PostgresErrorCodes.ForeignKeyViolation, "FK_Reviews_Products_ProductId" or "FK_CartItems_Products_ProductId")
                => (409, "Товар больше недоступен."),
            _ => InternalError
        };
}
