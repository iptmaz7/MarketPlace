using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class UploadProductImageRequest
{
    [Required]
    public IFormFile Image { get; set; } = null!;
}
