using Marketplace.Services;
using Marketplace.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Marketplace;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(CartService cart, AppDbContext db) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> CreateOrder(CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();

        var (result, order) = await cart.CheckoutAsync(userId, ct);
        return result switch
        {
            CheckoutResult.Empty => BadRequest("Корзина пуста."),
            CheckoutResult.TotalExceeded => BadRequest("Сумма заказа слишком велика."),
            CheckoutResult.Placed => StatusCode(StatusCodes.Status201Created, order),
            _ => throw new ArgumentOutOfRangeException(nameof(result))
        };
    }

    [HttpGet]
    public async Task<IActionResult> GetOrders(CancellationToken cancellationToken)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();

        var orders = await db.Orders
            .AsNoTracking()
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAtUtc)
            .ThenByDescending(o => o.Id)
            .Select(o => new
            {
                o.Id,
                o.CreatedAtUtc,
                o.TotalAmount,
                Items = o.Items.Select(i => new
                {
                    i.ProductId,
                    i.ProductName,
                    i.Quantity,
                    i.UnitPrice
                }).ToList()
            })
            .ToListAsync(cancellationToken);

        return Ok(orders);
    }
}
