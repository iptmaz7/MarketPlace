using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class LoginRequest
{
    [Required]
    [EmailAddress]
    [StringLength(320)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [PasswordByteLength]
    public string Password { get; set; } = string.Empty;
}