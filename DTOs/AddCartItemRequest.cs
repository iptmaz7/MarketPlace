using System.ComponentModel.DataAnnotations;

namespace Marketplace;

public class AddCartItemRequest
{
    public Guid ProductId { get; set; }

    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }
}