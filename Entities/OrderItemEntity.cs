namespace Marketplace.Entities;

public class OrderItemEntity
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public OrderEntity Order { get; set; } = null!;

    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}