namespace Marketplace;

public class Products
{
    public Guid AuthorId { get; set; }
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Name { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public ProductCategory Category { get; set; } = ProductCategory.Other;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public string? ImageUrl { get; set; }

    public User Author { get; set; } = null!;
    public List<Review> Reviews { get; set; } = new();
}