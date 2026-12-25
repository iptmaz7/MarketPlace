namespace Marketplace;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string UserName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string GoogleSubject { get; set; } = string.Empty;

    public UserRole Role { get; set; }

    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public List<Products> Products { get; set; } = new();
    public List<Review> Reviews { get; set; } = new();
    public Cart Cart { get; set; } = null!;
    public List<Entities.OrderEntity> Orders { get; set; } = new();
}

public enum UserRole
{
    Buyer,
    Seller
}