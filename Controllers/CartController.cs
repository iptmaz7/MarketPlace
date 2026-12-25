using Marketplace.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Marketplace;

[ApiController]
[Authorize]
[Route("api/cart")]
public class CartController(CartService cart) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CartResponse>> GetCart(CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        return await cart.GetAsync(userId, ct);
    }

    [HttpPost("items")]
    public async Task<ActionResult<CartResponse>> AddItemToCart(AddCartItemRequest model, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        if (model.ProductId == Guid.Empty) return BadRequest("Укажи товар.");

        var result = await cart.AddAsync(userId, model.ProductId, model.Quantity, ct);
        return await RespondAsync(userId, result, ct);
    }

    [HttpPost("items/{productId:guid}/decrement")]
    public async Task<ActionResult<CartResponse>> DecrementItem(Guid productId, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        return await RespondAsync(userId, await cart.DecrementAsync(userId, productId, ct), ct);
    }

    [HttpDelete("items/{productId}")]
    public async Task<ActionResult<CartResponse>> RemoveItem(Guid productId, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        return await RespondAsync(userId, await cart.RemoveAsync(userId, productId, ct), ct);
    }

    private async Task<ActionResult<CartResponse>> RespondAsync(
        Guid userId, CartChangeResult result, CancellationToken ct) => result switch
    {
        CartChangeResult.Saved => await cart.GetAsync(userId, ct),
        CartChangeResult.ProductMissing => NotFound("Товар не найден."),
        CartChangeResult.ItemMissing => NotFound("Товар в корзине не найден."),
        CartChangeResult.QuantityExceeded => BadRequest("Слишком большое количество товара."),
        _ => throw new ArgumentOutOfRangeException(nameof(result))
    };
}
