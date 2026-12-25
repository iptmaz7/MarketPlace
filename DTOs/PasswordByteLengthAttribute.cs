using System.ComponentModel.DataAnnotations;
using System.Text;

namespace Marketplace;

public sealed class PasswordByteLengthAttribute() : ValidationAttribute("Максимальная длина пароля — 72 байта.")
{
    public override bool IsValid(object? value) =>
        value is not string password || Encoding.UTF8.GetByteCount(password) <= 72;
}
