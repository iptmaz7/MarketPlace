using Microsoft.EntityFrameworkCore;

namespace Marketplace.Data;

public sealed record ProductResponse(Guid Id, string Name, string Description, decimal Price,
    ProductCategory Category, Guid AuthorId, string? ImageUrl, int ReviewCount, double AverageRating);

public sealed record ReviewResponse(Guid Id, Guid AuthorId, Guid ProductId, int Rating,
    string Text, DateTime CreatedAtUtc, DateTime? UpdatedAtUtc)
{
    public static ReviewResponse From(Review review) =>
        new(review.Id, review.AuthorId, review.ProductId, review.Rating,
            review.Text, review.CreatedAtUtc, review.UpdatedAtUtc);
}

public static class CatalogQueries
{
    public static async Task<PageResponse<T>> ToPageAsync<T>(
        this IQueryable<T> query, PageRequest request, CancellationToken ct)
    {
        var count = await query.CountAsync(ct);
        var items = await query.Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize).ToListAsync(ct);
        return new(items, request.Page, request.PageSize, count);
    }

    public static IQueryable<ProductResponse> WithRating(this IQueryable<Products> products) =>
        products.Select(p => new ProductResponse(p.Id, p.Name, p.Description, p.Price, p.Category,
            p.AuthorId, p.ImageUrl, p.Reviews.Count, p.Reviews.Average(r => (double?)r.Rating) ?? 0));

    public static IQueryable<Products> Filter(this IQueryable<Products> query, ProductSearchRequest filter)
    {
        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().Replace("!", "!!").Replace("%", "!%").Replace("_", "!_");
            var pattern = $"%{search}%";
            query = query.Where(p => EF.Functions.ILike(p.Name, pattern, "!")
                || EF.Functions.ILike(p.Description, pattern, "!"));
        }
        if (filter.Category.HasValue) query = query.Where(p => p.Category == filter.Category.Value);
        if (filter.MinPrice.HasValue) query = query.Where(p => p.Price >= filter.MinPrice.Value);
        if (filter.MaxPrice.HasValue) query = query.Where(p => p.Price <= filter.MaxPrice.Value);
        if (filter.AuthorId.HasValue) query = query.Where(p => p.AuthorId == filter.AuthorId.Value);
        if (filter.Ids is { Length: > 0 }) query = query.Where(p => filter.Ids.Contains(p.Id));
        return query;
    }
}
