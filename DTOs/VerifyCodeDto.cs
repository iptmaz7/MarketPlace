using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class VerifyCodeDto
{
    [Required]
    [EmailAddress]
    [StringLength(320)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [RegularExpression(@"^[0-9]{6}$")]
    public string Code { get; set; } = string.Empty;
}