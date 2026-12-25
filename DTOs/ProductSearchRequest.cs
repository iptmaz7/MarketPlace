using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class ProductSearchRequest : PageRequest, IValidatableObject
{
    [StringLength(150)]
    public string? Search { get; set; }
    [EnumDataType(typeof(ProductCategory), ErrorMessage = "Неизвестный тип товара.")]
    public ProductCategory? Category { get; set; }
    [Range(typeof(decimal), "0", "100000000")]
    public decimal? MinPrice { get; set; }
    [Range(typeof(decimal), "0", "100000000")]
    public decimal? MaxPrice { get; set; }
    public Guid? AuthorId { get; set; }

    [MaxLength(100)]
    public Guid[]? Ids { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (MinPrice.HasValue &&
            MaxPrice.HasValue &&
            MinPrice.Value > MaxPrice.Value)
        {
            yield return new ValidationResult(
                "Минимальная цена не может быть больше максимальной.",
                new[] { nameof(MinPrice), nameof(MaxPrice) });
        }
    }
}
