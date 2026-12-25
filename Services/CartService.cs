using Marketplace.Data;
using Marketplace.Entities;
using Microsoft.EntityFrameworkCore;

namespace Marketplace.Services;

public enum CartChangeResult { Saved, ProductMissing, ItemMissing, QuantityExceeded }
public enum CheckoutResult { Placed, Empty, TotalExceeded }

public sealed record CartLine(Guid ProductId, int Quantity, string Name, decimal Price,
    ProductCategory Category, string? ImageUrl);
public sealed record CartResponse(List<CartLine> Items);
public sealed record OrderConfirmation(int Id, decimal TotalAmount);

public sealed class CartService(AppDbContext db)
{
    public async Task<CartResponse> GetAsync(Guid userId, CancellationToken ct) =>
        new(await db.CartItems.AsNoTracking()
            .Where(item => item.Cart.UserId == userId)
            .OrderBy(item => item.Id)
            .Select(item => new CartLine(item.ProductId, item.Quantity, item.Product.Name,
                item.Product.Price, item.Product.Category, item.Product.ImageUrl))
            .ToListAsync(ct));

    // The user row exists even before the first cart. All writers lock it in the
    // same transaction, including checkout, across all instances of the API.
    private Task LockCartAsync(Guid userId, CancellationToken ct) =>
        db.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM "Users" WHERE "Id" = {userId} FOR NO KEY UPDATE""", ct);

    public Task<CartChangeResult> AddAsync(Guid userId, Guid productId, int quantity, CancellationToken ct) =>
        ChangeAsync(userId, productId, quantity, ct);

    public Task<CartChangeResult> DecrementAsync(Guid userId, Guid productId, CancellationToken ct) =>
        ChangeAsync(userId, productId, -1, ct);

    public Task<CartChangeResult> RemoveAsync(Guid userId, Guid productId, CancellationToken ct) =>
        ChangeAsync(userId, productId, null, ct);

    private async Task<CartChangeResult> ChangeAsync(
        Guid userId, Guid productId, int? delta, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await LockCartAsync(userId, ct);

        var cart = await db.Carts
            .Include(c => c.Items.Where(i => i.ProductId == productId))
            .SingleOrDefaultAsync(c => c.UserId == userId, ct);
        var item = cart?.Items.SingleOrDefault();
        if (item is null)
        {
            if (delta is null or <= 0) return CartChangeResult.ItemMissing;
            if (!await db.Products.AnyAsync(p => p.Id == productId, ct))
                return CartChangeResult.ProductMissing;

            cart ??= new Cart { UserId = userId };
            db.CartItems.Add(new CartItem { Cart = cart, ProductId = productId, Quantity = delta.Value });
        }
        else if (delta is null || (delta < 0 && item.Quantity == 1))
        {
            db.CartItems.Remove(item);
        }
        else
        {
            if (delta > int.MaxValue - item.Quantity) return CartChangeResult.QuantityExceeded;
            item.Quantity += delta.Value;
        }

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return CartChangeResult.Saved;
    }

    public async Task<(CheckoutResult Result, OrderConfirmation? Order)> CheckoutAsync(
        Guid userId, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await LockCartAsync(userId, ct);

        var lines = await db.CartItems
            .Where(item => item.Cart.UserId == userId)
            .Select(item => new { Item = item, item.Product.Name, item.Product.Price })
            .ToListAsync(ct);
        if (lines.Count == 0) return (CheckoutResult.Empty, null);

        var order = new OrderEntity { UserId = userId };
        foreach (var line in lines)
        {
            order.TotalAmount += line.Price * line.Item.Quantity;
            // Orders.TotalAmount is numeric(18,2).
            if (order.TotalAmount > 9_999_999_999_999_999.99m)
                return (CheckoutResult.TotalExceeded, null);

            order.Items.Add(new OrderItemEntity
            {
                ProductId = line.Item.ProductId,
                ProductName = line.Name,
                Quantity = line.Item.Quantity,
                UnitPrice = line.Price
            });
        }

        db.Orders.Add(order);
        db.CartItems.RemoveRange(lines.Select(line => line.Item));
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return (CheckoutResult.Placed, new OrderConfirmation(order.Id, order.TotalAmount));
    }
}
