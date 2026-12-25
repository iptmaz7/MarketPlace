using System.Security.Cryptography;
using System.Text.Json;
using StackExchange.Redis;

namespace Marketplace.Services;

public enum CodeStatus { Verified, Expired, Invalid, Exhausted, Changed }

public sealed record CodeCheck(CodeStatus Status, string? Token = null, int AttemptsLeft = 0);

public sealed class RegistrationCodes(
    IConnectionMultiplexer connection,
    IRegistrationCodeSender sender,
    ILogger<RegistrationCodes> logger)
{
    private readonly IDatabase redis = connection.GetDatabase();
    private const int MaxAttempts = 5;
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(5);

    public async Task<int> SendAsync(string email, CancellationToken ct)
    {
        var key = $"registration:cooldown:{email}";
        var owner = Guid.NewGuid().ToString("N");
        if (!await redis.LockTakeAsync(key, owner, TimeSpan.FromSeconds(30)))
        {
            var ttl = await redis.KeyTimeToLiveAsync(key);
            return Math.Max(1, (int)Math.Ceiling(ttl?.TotalSeconds ?? 0));
        }

        var codeKey = $"registration:code:{email}";
        string? payload = null;
        try
        {
            var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6");
            var verification = new EmailVerification
            {
                CodeHash = BCrypt.Net.BCrypt.HashPassword(code),
                ExpiresAtUtc = DateTime.UtcNow.Add(Lifetime)
            };
            // An older, slow delivery must never overwrite a newer code.
            var transaction = redis.CreateTransaction();
            transaction.AddCondition(Condition.StringEqual(key, owner));
            payload = JsonSerializer.Serialize(verification);
            var stored = transaction.StringSetAsync(codeKey, payload, Lifetime);
            if (!await transaction.ExecuteAsync() || !await stored)
                throw new EmailDeliveryException("Не удалось сохранить код. Повтори отправку.");

            await sender.SendCodeAsync(email, code, ct);
            return 0;
        }
        catch
        {
            // Remove only this delivery's value. A later request may already own the key.
            try
            {
                if (payload is not null) await redis.LockReleaseAsync(codeKey, payload);
                await redis.LockReleaseAsync(key, owner);
            }
            catch (RedisException exception)
            {
                logger.LogWarning(exception, "Failed to clear registration state after delivery error");
            }
            throw;
        }
    }

    public async Task<CodeCheck> VerifyAsync(string email, string code)
    {
        var key = $"registration:code:{email}";
        for (int retry = 0; retry < 3; retry++)
        {
            var stored = await redis.StringGetAsync(key);
            if (stored.IsNull) return new(CodeStatus.Expired);

            var verification = JsonSerializer.Deserialize<EmailVerification>(stored.ToString());
            if (verification is null || verification.ExpiresAtUtc <= DateTime.UtcNow)
                return new(CodeStatus.Expired);
            if (verification.Attempts >= MaxAttempts) return new(CodeStatus.Exhausted);

            var valid = BCrypt.Net.BCrypt.Verify(code, verification.CodeHash);
            var remaining = verification.ExpiresAtUtc - DateTime.UtcNow;
            if (remaining <= TimeSpan.Zero) return new(CodeStatus.Expired);

            var transaction = redis.CreateTransaction();
            transaction.AddCondition(Condition.StringEqual(key, stored));
            if (!valid)
            {
                verification.Attempts++;
                var update = transaction.StringSetAsync(key, JsonSerializer.Serialize(verification), remaining);
                if (!await transaction.ExecuteAsync()) continue;
                await update;
                return new(CodeStatus.Invalid, AttemptsLeft: MaxAttempts - verification.Attempts);
            }

            var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
            var delete = transaction.KeyDeleteAsync(key);
            var ticket = transaction.StringSetAsync(TicketKey(token), email, TimeSpan.FromMinutes(10));
            if (!await transaction.ExecuteAsync()) continue;
            await Task.WhenAll(delete, ticket);
            return new(CodeStatus.Verified, token);
        }

        return new(CodeStatus.Changed);
    }

    private static string TicketKey(string token) => $"registration:ticket:{token}";

    public async Task<string?> GetEmailAsync(string token) =>
        (string?)await redis.StringGetAsync(TicketKey(token));

    public async Task CompleteAsync(string token)
    {
        try
        {
            await redis.KeyDeleteAsync(TicketKey(token));
        }
        catch (RedisException exception)
        {
            // The account is already committed. Its unique email prevents a second signup.
            logger.LogWarning(exception, "Registration ticket will expire by TTL");
        }
    }
}
