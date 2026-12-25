using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class SendCodeDto
{
    [Required]
    [EmailAddress]
    [StringLength(320)]
    public string Email { get; set; } = string.Empty;
}