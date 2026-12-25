using Marketplace.Data;
using Marketplace.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Marketplace;

[ApiController]
[Route("api/products")]
public class ProductsController(AppDbContext db, ImageStorageService images) : ControllerBase
{
    [HttpGet]
    public Task<PageResponse<ProductResponse>> GetProducts([FromQuery] ProductSearchRequest filter, CancellationToken ct) =>
        db.Products.AsNoTracking().Filter(filter)
            .OrderByDescending(p => p.CreatedAtUtc).ThenBy(p => p.Id)
            .WithRating().ToPageAsync(filter, ct);

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductResponse>> GetProductById(Guid id, CancellationToken ct)
    {
        var product = await db.Products.AsNoTracking().Where(p => p.Id == id)
            .WithRating().SingleOrDefaultAsync(ct);
        return product is null ? NotFound("Товар не найден.") : product;
    }

    [Authorize(Roles = nameof(UserRole.Seller))]
    [HttpPost]
    public async Task<IActionResult> CreateProduct(ProductRequest model, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var authorId)) return Unauthorized();

        var product = new Products { AuthorId = authorId };
        Apply(product, model);
        db.Products.Add(product);
        await db.SaveChangesAsync(ct);
        var response = new ProductResponse(product.Id, product.Name, product.Description, product.Price,
            product.Category, authorId, null, 0, 0);
        return CreatedAtAction(nameof(GetProductById), new { id = product.Id }, response);
    }

    [Authorize(Roles = nameof(UserRole.Seller))]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateProduct(Guid id, ProductRequest model, CancellationToken ct)
    {
        var (product, error) = await FindOwnedAsync(id, ct);
        if (product is null) return error!;

        Apply(product, model);
        await db.SaveChangesAsync(ct);
        var updated = await db.Products.Where(p => p.Id == id).WithRating().SingleOrDefaultAsync(ct);
        return updated is null ? NotFound("Товар не найден.") : Ok(updated);
    }

    private static void Apply(Products product, ProductRequest model)
    {
        product.Name = model.Name.Trim();
        product.Description = model.Description.Trim();
        product.Price = model.Price;
        product.Category = model.Category;
    }

    [Authorize(Roles = nameof(UserRole.Seller))]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteProduct(Guid id, CancellationToken ct)
    {
        var (product, error) = await FindOwnedAsync(id, ct);
        if (product is null) return error!;

        db.Products.Remove(product);
        await db.SaveChangesAsync(ct);
        images.TryDelete(product.ImageUrl);
        return NoContent();
    }

    [Authorize(Roles = nameof(UserRole.Seller))]
    [HttpPost("{id:guid}/image")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(Guid id, [FromForm] UploadProductImageRequest model, CancellationToken ct)
    {
        var (product, error) = await FindOwnedAsync(id, ct);
        if (product is null) return error!;

        var previous = product.ImageUrl;
        try
        {
            product.ImageUrl = await images.SaveAsync(model.Image, ct);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(exception.Message);
        }

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            images.TryDelete(product.ImageUrl);
            throw;
        }

        images.TryDelete(previous);
        return Ok(new { product.Id, product.ImageUrl });
    }

    private async Task<(Products? Product, IActionResult? Error)> FindOwnedAsync(Guid id, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var authorId)) return (null, Unauthorized());
        var product = await db.Products.SingleOrDefaultAsync(p => p.Id == id, ct);
        if (product is null) return (null, NotFound("Товар не найден."));
        return product.AuthorId == authorId ? (product, null) : (null, Forbid());
    }
}
