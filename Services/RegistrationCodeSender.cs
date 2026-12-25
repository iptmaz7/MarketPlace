using System.Net;
using System.Net.Mail;

namespace Marketplace.Services;

public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string Provider { get; set; } = "Smtp";
    public string FromAddress { get; set; } = string.Empty;
    public string FromName { get; set; } = "Mini Marketplace";
    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public bool EnableSsl { get; set; } = true;
}

public interface IRegistrationCodeSender
{
    Task SendCodeAsync(
        string email,
        string code,
        CancellationToken cancellationToken);
}

public sealed class RegistrationCodeSender : IRegistrationCodeSender
{
    private readonly EmailOptions _options;
    private readonly IWebHostEnvironment _environment;
    private readonly ILogger<RegistrationCodeSender> _logger;

    public RegistrationCodeSender(
        Microsoft.Extensions.Options.IOptions<EmailOptions> options,
        IWebHostEnvironment environment,
        ILogger<RegistrationCodeSender> logger)
    {
        _options = options.Value;
        _environment = environment;
        _logger = logger;
    }

    public async Task SendCodeAsync(
        string email,
        string code,
        CancellationToken cancellationToken)
    {
        if (_options.Provider.Equals(
                "Console",
                StringComparison.OrdinalIgnoreCase))
        {
            if (!_environment.IsDevelopment())
            {
                throw new EmailDeliveryException(
                    "Console-доставка писем доступна только в Development.");
            }

            _logger.LogInformation(
                "Verification code for {Email}: {Code}",
                email,
                code);
            return;
        }

        if (!_options.Provider.Equals(
                "Smtp",
                StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(_options.SmtpHost)
            || _options.SmtpPort is < 1 or > 65535
            || !MailAddress.TryCreate(_options.FromAddress, _options.FromName, out var from))
        {
            throw new EmailDeliveryException(
                "Доставка писем не настроена.");
        }

        using var message = new MailMessage
        {
            From = from,
            Subject = "Код подтверждения Mini Marketplace",
            Body = $"Ваш код подтверждения: {code}\nКод действует 5 минут.",
            IsBodyHtml = false
        };
        message.To.Add(new MailAddress(email));

        using var smtp = new SmtpClient(
            _options.SmtpHost,
            _options.SmtpPort)
        {
            EnableSsl = _options.EnableSsl
        };

        if (!string.IsNullOrWhiteSpace(_options.SmtpUser))
        {
            smtp.Credentials = new NetworkCredential(
                _options.SmtpUser,
                _options.SmtpPassword);
        }

        try
        {
            await smtp.SendMailAsync(message, cancellationToken);
        }
        catch (SmtpException exception)
        {
            _logger.LogError(
                exception,
                "Unable to send registration code to {Email}",
                email);
            throw new EmailDeliveryException(
                "Не удалось отправить код подтверждения.",
                exception);
        }
    }
}

public sealed class EmailDeliveryException : Exception
{
    public EmailDeliveryException(string message)
        : base(message)
    {
    }

    public EmailDeliveryException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
