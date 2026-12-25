namespace Marketplace.Entities;

public class OrderEntity
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Placed";

    public List<OrderItemEntity> Items { get; set; } = new();
    public User User { get; set; } = null!;
}