using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class ProductRequest : IValidatableObject
{
    [Required(ErrorMessage = "Укажи название.")]
    [StringLength(150, MinimumLength = 1)]
    public string Name { get; set; } = string.Empty;

    [StringLength(3000)]
    public string Description { get; set; } = string.Empty;

    [Range(typeof(decimal), "0.01", "10000000")]
    public decimal Price { get; set; }

    [EnumDataType(typeof(ProductCategory), ErrorMessage = "Неизвестный тип товара.")]
    public ProductCategory Category { get; set; } = ProductCategory.Other;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (decimal.Round(Price, 2) != Price)
            yield return new ValidationResult("Укажи не более двух знаков после запятой.", [nameof(Price)]);
    }
}
