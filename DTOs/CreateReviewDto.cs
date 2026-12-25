using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class CreateReviewRequest : UpdateReviewRequest
{
    public Guid ProductId { get; set; }
}

public class UpdateReviewRequest
{
    [Range(1, 5)]
    public int Rating { get; set; }

    [Required]
    [StringLength(2000)]
    public string Comment { get; set; } = string.Empty;
}

public class ReviewSearchRequest : PageRequest
{
    public Guid? ProductId { get; set; }

    [Range(1, 5)]
    public int? Rating { get; set; }
}
