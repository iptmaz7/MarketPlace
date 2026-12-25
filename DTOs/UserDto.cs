using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class UserModel
{
    [Required]
    [StringLength(50, MinimumLength = 2)]
    public string UserName { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    [PasswordByteLength]
    public string Password { get; set; } = string.Empty;

    [Required]
    [StringLength(64, MinimumLength = 64)]
    public string RegistrationToken { get; set; } = string.Empty;

    [EnumDataType(typeof(UserRole))]
    public UserRole Role { get; set; } = UserRole.Buyer;
}